import Stripe from 'stripe';
import { SERVER_ENV, isPayPalConfigured, isStripeConfigured } from './env.ts';
import type { Order } from '../src/shared/types.ts';

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!isStripeConfigured()) {
    throw new Error('Stripe is not configured on the server (missing STRIPE_SECRET_KEY).');
  }
  if (!stripeClient) {
    stripeClient = new Stripe(SERVER_ENV.stripeSecretKey!);
  }
  return stripeClient;
}

/**
 * Creates a hosted Stripe Checkout Session from authoritative server-side order totals.
 * Supports Cards, Apple Pay / Google Pay (automatic via Stripe hosted checkout when enabled),
 * and local European payment methods enabled on the UK merchant account.
 * Never accepts card numbers on our servers.
 */
export async function createStripeCheckoutSession(order: Order): Promise<{
  sessionId: string;
  checkoutUrl: string;
}> {
  const stripe = getStripe();
  const currency = order.currencyCode.toLowerCase();

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = order.items.map((item) => ({
    quantity: item.quantity,
    price_data: {
      currency,
      unit_amount: item.unitPriceMinor,
      product_data: {
        name: `${item.productNameSnapshot} — ${item.variantLabelSnapshot}`,
        metadata: { sku: item.skuSnapshot },
      },
    },
  }));

  if (order.shippingMinor > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency,
        unit_amount: order.shippingMinor,
        product_data: {
          name: `Delivery to ${order.destinationCountry}`,
        },
      },
    });
  }

  if (order.taxMinor > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency,
        unit_amount: order.taxMinor,
        product_data: {
          name: 'Estimated VAT / Tax',
        },
      },
    });
  }

  const session = await stripe.checkout.sessions.create(
    {
      mode: 'payment',
      client_reference_id: order.id,
      customer_email: order.customerEmail,
      line_items: lineItems,
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        destinationCountry: order.destinationCountry,
      },
      success_url: `${SERVER_ENV.appUrl}/?view=checkout-result&status=success&order=${encodeURIComponent(order.orderNumber)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SERVER_ENV.appUrl}/?view=checkout-result&status=cancelled&order=${encodeURIComponent(order.orderNumber)}`,
    },
    {
      idempotencyKey: `stripe-checkout-${order.id}`,
    }
  );

  if (!session.url) {
    throw new Error('Stripe did not return a hosted checkout URL.');
  }

  return {
    sessionId: session.id,
    checkoutUrl: session.url,
  };
}

export function verifyStripeWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string
): Stripe.Event {
  if (!SERVER_ENV.stripeWebhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not configured.');
  }
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(rawBody, signatureHeader, SERVER_ENV.stripeWebhookSecret);
}

export async function issueStripeRefund(paymentIntentOrChargeId: string, amountMinor: number) {
  const stripe = getStripe();
  return stripe.refunds.create({
    payment_intent: paymentIntentOrChargeId,
    amount: amountMinor,
  });
}

// ---------------------------------------------------------------------------
// PayPal Orders v2 Server-Side Integration (Sandbox / Live)
// ---------------------------------------------------------------------------
function getPayPalBaseUrl(): string {
  return SERVER_ENV.paypalEnv === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getPayPalAccessToken(): Promise<string> {
  if (!isPayPalConfigured()) {
    throw new Error('PayPal is not configured on the server (missing PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET).');
  }

  const auth = Buffer.from(`${SERVER_ENV.paypalClientId}:${SERVER_ENV.paypalClientSecret}`).toString('base64');
  const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    throw new Error('Unable to authenticate with PayPal API.');
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('PayPal token response missing access_token.');
  }
  return data.access_token;
}

export async function createPayPalOrder(order: Order): Promise<{
  paypalOrderId: string;
  approvalUrl: string | null;
}> {
  const accessToken = await getPayPalAccessToken();
  const totalMajor = (order.totalMinor / 100).toFixed(2);

  const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'PayPal-Request-Id': `paypal-order-${order.id}`,
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: order.orderNumber,
          custom_id: order.id,
          description: `Accrington Surgical Order ${order.orderNumber}`,
          amount: {
            currency_code: order.currencyCode,
            value: totalMajor,
          },
        },
      ],
      application_context: {
        brand_name: 'Accrington Surgical',
        user_action: 'PAY_NOW',
        return_url: `${SERVER_ENV.appUrl}/?view=checkout-result&status=paypal-return&order=${encodeURIComponent(order.orderNumber)}`,
        cancel_url: `${SERVER_ENV.appUrl}/?view=checkout-result&status=cancelled&order=${encodeURIComponent(order.orderNumber)}`,
      },
    }),
  });

  if (!res.ok) {
    throw new Error('PayPal order creation failed.');
  }

  const data = (await res.json()) as {
    id: string;
    links?: Array<{ rel: string; href: string }>;
  };

  const approveLink = data.links?.find((l) => l.rel === 'approve')?.href || null;
  return { paypalOrderId: data.id, approvalUrl: approveLink };
}

export async function capturePayPalOrder(paypalOrderId: string): Promise<{
  status: string;
  captureId: string | null;
  customOrderId: string | null;
}> {
  const accessToken = await getPayPalAccessToken();
  const res = await fetch(
    `${getPayPalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!res.ok) {
    throw new Error('PayPal order capture verification failed.');
  }

  const data = (await res.json()) as {
    status: string;
    purchase_units?: Array<{
      custom_id?: string;
      payments?: { captures?: Array<{ id: string; status: string }> };
    }>;
  };

  const unit = data.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  return {
    status: capture?.status || data.status,
    captureId: capture?.id || null,
    customOrderId: unit?.custom_id || null,
  };
}

export async function verifyPayPalWebhookSignature(
  headers: Record<string, string | string[] | undefined>,
  rawEventBody: unknown
): Promise<boolean> {
  if (!isPayPalConfigured() || !SERVER_ENV.paypalWebhookId) {
    return false;
  }
  const accessToken = await getPayPalAccessToken();

  const res = await fetch(`${getPayPalBaseUrl()}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      transmission_id: headers['paypal-transmission-id'],
      transmission_time: headers['paypal-transmission-time'],
      cert_url: headers['paypal-cert-url'],
      auth_algo: headers['paypal-auth-algo'],
      transmission_sig: headers['paypal-transmission-sig'],
      webhook_id: SERVER_ENV.paypalWebhookId,
      webhook_event: rawEventBody,
    }),
  });

  if (!res.ok) return false;
  const data = (await res.json()) as { verification_status?: string };
  return data.verification_status === 'SUCCESS';
}
