import Stripe from 'stripe';
import { SERVER_ENV, isStripeConfigured } from './env.ts';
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
