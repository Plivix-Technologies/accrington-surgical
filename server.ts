import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  SERVER_ENV,
  getEnvDiagnostics,
  isPayPalConfigured,
  isStripeConfigured,
  isSupabaseClientConfigured,
} from './server/env.ts';
import {
  attachAuthOptional,
  claimFirstRunAdmin,
  isAdminSetupRequired,
  loginPreviewAdmin,
  loginPreviewCustomer,
  registerPreviewCustomer,
  requireAdmin,
  requireAuth,
  requireStaffOrAdmin,
  type AuthenticatedRequest,
} from './server/authSession.ts';
import { storeService } from './server/storeService.ts';
import {
  capturePayPalOrder,
  createPayPalOrder,
  createStripeCheckoutSession,
  issueStripeRefund,
  verifyPayPalWebhookSignature,
  verifyStripeWebhookSignature,
} from './server/payments.ts';

// ---------------------------------------------------------------------------
// Input Validation Schemas (Zod)
// ---------------------------------------------------------------------------
const customerTypeSchema = z.enum([
  'nhs_trust',
  'private_hospital',
  'clinic_practice',
  'dental_surgery',
  'podiatry_clinic',
  'veterinary',
  'distributor',
  'other_unconfirmed',
]);

const addressSchema = z.object({
  recipientName: z.string().trim().min(2).max(120),
  organizationName: z.string().trim().max(150).optional(),
  line1: z.string().trim().min(2).max(180),
  line2: z.string().trim().max(180).optional(),
  city: z.string().trim().min(2).max(100),
  countyState: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(2).max(30),
  countryCode: z.string().trim().length(2).toUpperCase(),
});

const checkoutQuoteSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1).max(120),
        quantity: z.number().int().min(1).max(5000),
      })
    )
    .min(1)
    .max(50),
  destinationCountry: z.string().trim().length(2).toUpperCase(),
  customerType: customerTypeSchema,
});

const checkoutSessionSchema = checkoutQuoteSchema.extend({
  customerEmail: z.string().trim().email().max(160),
  customerName: z.string().trim().min(2).max(120),
  organizationName: z.string().trim().max(160).optional(),
  shippingAddress: addressSchema,
  billingAddress: addressSchema,
  paymentProvider: z.enum(['stripe', 'paypal', 'bank_transfer']),
  purchaseOrderNumber: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

const enquirySchema = z.object({
  enquiryType: z.enum(['quote', 'general', 'b2b_account', 'international_shipping', 'regulatory_docs']),
  contactName: z.string().trim().min(2).max(120),
  organizationName: z.string().trim().max(160).optional(),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional(),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
  customerType: customerTypeSchema,
  message: z.string().trim().min(10).max(4000),
  requestedItems: z
    .array(
      z.object({
        sku: z.string().trim().max(80),
        productName: z.string().trim().max(200),
        variantLabel: z.string().trim().max(200),
        quantity: z.number().int().min(1).max(10000),
      })
    )
    .max(50)
    .optional(),
});

function isSafeImageUrl(url: string | null): boolean {
  if (url === null || url === '') return true;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview
  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // Rate limiters for sensitive flows
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait before trying again.' },
  });

  const checkoutLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Checkout rate limit reached. Please try again shortly.' },
  });

  const enquiryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many enquiries submitted. Please try again shortly.' },
  });

  // -------------------------------------------------------------------------
  // Signed Stripe Webhook Route (MUST be registered before express.json())
  // -------------------------------------------------------------------------
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json', limit: '256kb' }),
    async (req, res) => {
      const signature = req.headers['stripe-signature'];
      if (!signature || typeof signature !== 'string') {
        res.status(400).json({ error: 'Missing stripe-signature header.' });
        return;
      }
      if (!Buffer.isBuffer(req.body)) {
        res.status(400).json({ error: 'Raw webhook body required.' });
        return;
      }

      try {
        const event = verifyStripeWebhookSignature(req.body, signature);
        const claimed = await storeService.claimWebhookEvent(
          'stripe',
          event.id,
          event.type,
          req.body.toString('utf8')
        );
        if (!claimed) {
          res.status(200).json({ received: true, deduplicated: true });
          return;
        }

        if (event.type === 'checkout.session.completed') {
          const session = event.data.object;
          const orderId = session.client_reference_id || session.metadata?.orderId;
          if (orderId) {
            storeService.attachPaymentReference({
              orderId,
              provider: 'stripe',
              providerReference:
                typeof session.payment_intent === 'string' ? session.payment_intent : session.id,
              providerCheckoutId: session.id,
              status: session.payment_status === 'paid' ? 'succeeded' : 'pending',
            });
          }
        } else if (event.type === 'checkout.session.expired' || event.type === 'payment_intent.payment_failed') {
          const obj = event.data.object as { client_reference_id?: string; metadata?: Record<string, string> };
          const orderId = obj.client_reference_id || obj.metadata?.orderId;
          if (orderId) {
            storeService.attachPaymentReference({
              orderId,
              provider: 'stripe',
              providerReference: event.id,
              status: event.type === 'checkout.session.expired' ? 'cancelled' : 'failed',
              failureReason: event.type,
            });
          }
        } else if (event.type === 'charge.dispute.created') {
          const dispute = event.data.object as { metadata?: Record<string, string> };
          const orderId = dispute.metadata?.orderId;
          if (orderId) {
            storeService.attachPaymentReference({
              orderId,
              provider: 'stripe',
              providerReference: event.id,
              status: 'disputed',
            });
          }
        }

        res.status(200).json({ received: true });
      } catch {
        res.status(400).json({ error: 'Invalid Stripe webhook signature.' });
      }
    }
  );

  app.use(express.json({ limit: '512kb' }));

  // -------------------------------------------------------------------------
  // PayPal Webhook Route (Signature-verified + Idempotent)
  // -------------------------------------------------------------------------
  app.post('/api/webhooks/paypal', async (req, res) => {
    const valid = await verifyPayPalWebhookSignature(req.headers, req.body);
    if (!valid) {
      res.status(400).json({ error: 'PayPal webhook signature verification failed.' });
      return;
    }

    const eventId = typeof req.body?.id === 'string' ? req.body.id : '';
    const eventType = typeof req.body?.event_type === 'string' ? req.body.event_type : '';
    if (!eventId || !eventType) {
      res.status(400).json({ error: 'Malformed PayPal event payload.' });
      return;
    }

    const claimed = await storeService.claimWebhookEvent(
      'paypal',
      eventId,
      eventType,
      JSON.stringify(req.body)
    );
    if (!claimed) {
      res.status(200).json({ received: true, deduplicated: true });
      return;
    }

    const customId = req.body?.resource?.custom_id;
    const captureId = req.body?.resource?.id;
    if (typeof customId === 'string' && captureId) {
      if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
        storeService.attachPaymentReference({
          orderId: customId,
          provider: 'paypal',
          providerReference: String(captureId),
          status: 'succeeded',
        });
      } else if (eventType === 'PAYMENT.CAPTURE.DENIED') {
        storeService.attachPaymentReference({
          orderId: customId,
          provider: 'paypal',
          providerReference: String(captureId),
          status: 'failed',
          failureReason: eventType,
        });
      } else if (eventType === 'PAYMENT.CAPTURE.REFUNDED') {
        storeService.attachPaymentReference({
          orderId: customId,
          provider: 'paypal',
          providerReference: String(captureId),
          status: 'refunded',
        });
      }
    }

    res.status(200).json({ received: true });
  });

  // -------------------------------------------------------------------------
  // Public Config (ONLY public keys — NEVER secret keys!)
  // -------------------------------------------------------------------------
  app.get('/api/public-config', (_req, res) => {
    res.json({
      supabaseUrl: SERVER_ENV.supabaseUrl,
      supabasePublishableKey: SERVER_ENV.supabasePublishableKey,
      supabaseConfigured: isSupabaseClientConfigured(),
      stripeConfigured: isStripeConfigured(),
      paypalConfigured: isPayPalConfigured(),
      paypalClientId: SERVER_ENV.paypalClientId,
      paypalEnv: SERVER_ENV.paypalEnv,
      bankTransferEnabled: true,
      adminSetupRequired: isAdminSetupRequired(),
    });
  });

  // -------------------------------------------------------------------------
  // Public Catalogue, Product Detail & CMS Policy Pages
  // -------------------------------------------------------------------------
  app.get('/api/catalogue', async (req, res) => {
    const categorySlug = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.q === 'string' ? req.query.q : undefined;
    const usageType = typeof req.query.usage === 'string' ? req.query.usage : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const onlineOnly = req.query.onlineOnly === 'true';

    const [categories, products, shippingZones, cmsPages] = await Promise.all([
      storeService.getCategories(),
      storeService.getProducts({ categorySlug, search, usageType, onlineOnly, sort }),
      storeService.getShippingZones(),
      storeService.getCmsPages(),
    ]);

    res.json({
      categories,
      products,
      shippingZones,
      cmsPages,
      sandboxPricingActive: storeService.isSandboxPricingActive(),
    });
  });

  app.get('/api/products/:slug', async (req, res) => {
    const product = await storeService.getProductBySlug(req.params.slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  });

  // -------------------------------------------------------------------------
  // Customer & Admin Authentication Routes
  // -------------------------------------------------------------------------
  app.get('/api/auth/me', attachAuthOptional, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser || null });
  });

  app.post('/api/auth/register', authLimiter, async (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(10, 'Password must be at least 10 characters.').max(128),
        fullName: z.string().trim().min(2).max(120),
        organizationName: z.string().trim().max(160).optional(),
        customerType: customerTypeSchema.optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' });
      return;
    }

    try {
      const result = await registerPreviewCustomer(parsed.data);
      res.status(201).json(result);
    } catch (err) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(1).max(128),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const result = await loginPreviewCustomer(parsed.data.email, parsed.data.password);
    if (!result) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    res.json(result);
  });

  app.post('/api/auth/admin/claim', authLimiter, async (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email().default('admin@accringtonsurgical.co.uk'),
        password: z.string().min(10, 'Admin password must be at least 10 characters.').max(128),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin setup input.' });
      return;
    }

    try {
      const result = await claimFirstRunAdmin(parsed.data.email, parsed.data.password);
      res.status(201).json(result);
    } catch (err) {
      res.status(403).json({ error: err instanceof Error ? err.message : 'Admin setup unavailable.' });
    }
  });

  app.post('/api/auth/admin/login', authLimiter, async (req, res) => {
    const parsed = z.object({ password: z.string().min(1).max(128) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const result = await loginPreviewAdmin(parsed.data.password);
    if (!result) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    res.json(result);
  });

  // -------------------------------------------------------------------------
  // Enquiries & Quote Requests
  // -------------------------------------------------------------------------
  app.post('/api/enquiries', enquiryLimiter, attachAuthOptional, async (req: AuthenticatedRequest, res) => {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please check the enquiry form fields.' });
      return;
    }

    const enquiry = await storeService.createEnquiry({
      user: req.authUser || null,
      ...parsed.data,
    });
    res.status(201).json({ enquiry });
  });

  // -------------------------------------------------------------------------
  // Authoritative Server-Side Checkout & Payment Initiation
  // -------------------------------------------------------------------------
  app.post('/api/checkout/quote', checkoutLimiter, async (req, res) => {
    const parsed = checkoutQuoteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid checkout quote request.' });
      return;
    }

    const quote = await storeService.validateAndQuoteCheckout(parsed.data);
    const availablePaymentMethods: Array<{
      id: 'stripe' | 'paypal' | 'bank_transfer';
      label: string;
      description: string;
      ready: boolean;
      statusNote: string;
    }> = [
      {
        id: 'stripe',
        label: 'Card, Apple Pay & Google Pay',
        description: 'Pay securely via Stripe hosted checkout. No card details touch our servers.',
        ready: isStripeConfigured(),
        statusNote: isStripeConfigured()
          ? 'Instant confirmation via encrypted card checkout.'
          : 'Online card payments are currently unavailable. Please choose Bank Transfer / Proforma Invoice.',
      },
      {
        id: 'paypal',
        label: 'PayPal',
        description: 'Pay quickly with your PayPal balance or linked card.',
        ready: isPayPalConfigured(),
        statusNote: isPayPalConfigured()
          ? 'Instant confirmation via PayPal.'
          : 'PayPal checkout is currently unavailable. Please choose Bank Transfer / Proforma Invoice.',
      },
      {
        id: 'bank_transfer',
        label: 'Bank Transfer / Proforma Invoice',
        description: 'Receive an order reference immediately with bank transfer details and VAT invoice.',
        ready: true,
        statusNote: 'Available immediately for all UK and trade orders.',
      },
    ];

    res.json({ quote, availablePaymentMethods });
  });

  app.post(
    '/api/checkout/session',
    checkoutLimiter,
    attachAuthOptional,
    async (req: AuthenticatedRequest, res) => {
      const parsed = checkoutSessionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout submission.' });
        return;
      }

      const idempotencyKey =
        (typeof req.headers['idempotency-key'] === 'string' && req.headers['idempotency-key'].trim()) ||
        parsed.data.idempotencyKey ||
        crypto.randomUUID();

      try {
        const { order, deduplicated } = await storeService.createAuthoritativeOrder({
          user: req.authUser || null,
          ...parsed.data,
          idempotencyKey,
        });

        if (parsed.data.paymentProvider === 'stripe') {
          if (!isStripeConfigured()) {
            res.status(503).json({
              error:
                'Online card checkout is temporarily unavailable. Please choose Bank Transfer / Proforma Invoice or contact our sales desk.',
              orderNumber: order.orderNumber,
            });
            return;
          }
          const stripeSession = await createStripeCheckoutSession(order);
          storeService.attachPaymentReference({
            orderId: order.id,
            provider: 'stripe',
            providerReference: stripeSession.sessionId,
            providerCheckoutId: stripeSession.sessionId,
            status: 'pending',
          });
          res.status(201).json({
            order,
            deduplicated,
            provider: 'stripe',
            redirectUrl: stripeSession.checkoutUrl,
          });
          return;
        }

        if (parsed.data.paymentProvider === 'paypal') {
          if (!isPayPalConfigured()) {
            res.status(503).json({
              error:
                'PayPal checkout is temporarily unavailable. Please choose Bank Transfer / Proforma Invoice or contact our sales desk.',
              orderNumber: order.orderNumber,
            });
            return;
          }
          const paypalOrder = await createPayPalOrder(order);
          storeService.attachPaymentReference({
            orderId: order.id,
            provider: 'paypal',
            providerReference: paypalOrder.paypalOrderId,
            providerCheckoutId: paypalOrder.paypalOrderId,
            status: 'pending',
          });
          res.status(201).json({
            order,
            deduplicated,
            provider: 'paypal',
            paypalOrderId: paypalOrder.paypalOrderId,
            redirectUrl: paypalOrder.approvalUrl,
          });
          return;
        }

        // B2B Bank Transfer / Proforma Invoice
        storeService.attachPaymentReference({
          orderId: order.id,
          provider: 'bank_transfer',
          providerReference: `PROFORMA-${order.orderNumber}`,
          status: 'pending',
        });

        res.status(201).json({
          order,
          deduplicated,
          provider: 'bank_transfer',
          proformaInstructions:
            'Proforma order registered. Accrington Surgical will confirm official bank remittance details, delivery schedule, and formal VAT invoice directly to your verified organisational email.',
        });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Checkout validation failed.' });
      }
    }
  );

  app.post('/api/checkout/paypal/capture', checkoutLimiter, async (req, res) => {
    const parsed = z.object({ paypalOrderId: z.string().trim().min(4).max(120) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid paypalOrderId required.' });
      return;
    }

    try {
      const result = await capturePayPalOrder(parsed.data.paypalOrderId);
      if (result.customOrderId && result.captureId) {
        storeService.attachPaymentReference({
          orderId: result.customOrderId,
          provider: 'paypal',
          providerReference: result.captureId,
          providerCheckoutId: parsed.data.paypalOrderId,
          status: result.status === 'COMPLETED' ? 'succeeded' : 'pending',
        });
      }
      res.json({ capture: result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'PayPal capture failed.' });
    }
  });

  // -------------------------------------------------------------------------
  // Customer Account Orders & Enquiries (Strictly Scoped to Signed-In Owner)
  // -------------------------------------------------------------------------
  app.get('/api/account/history', requireAuth, async (req: AuthenticatedRequest, res) => {
    const [orders, enquiries] = await Promise.all([
      storeService.getOrdersForUser(req.authUser!),
      storeService.getEnquiriesForUser(req.authUser!),
    ]);
    res.json({ orders, enquiries });
  });

  app.get('/api/orders/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const order = await storeService.getOrderByIdAuthorized(req.params.id, req.authUser!);
    if (!order) {
      res.status(404).json({ error: 'Order not found or access denied.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/orders/lookup', authLimiter, async (req, res) => {
    const parsed = z
      .object({
        orderNumber: z.string().trim().min(4).max(40),
        customerEmail: z.string().trim().email().max(160),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid order number (e.g. AS-2026-1001) and email address.' });
      return;
    }

    const tracking = await storeService.lookupOrderPublic(
      parsed.data.orderNumber,
      parsed.data.customerEmail
    );
    if (!tracking) {
      res.status(404).json({
        error: 'No matching order was found for that order number and email address.',
      });
      return;
    }
    res.json({ tracking });
  });

  // -------------------------------------------------------------------------
  // Admin & Operations API (RBAC Protected + Audited)
  // -------------------------------------------------------------------------
  app.get('/api/admin/overview', requireStaffOrAdmin, async (req: AuthenticatedRequest, res) => {
    const [products, shippingZones, cmsPages, orders, enquiries] = await Promise.all([
      storeService.getProducts({ includeInactive: true }),
      storeService.getShippingZones(),
      storeService.getCmsPages(),
      storeService.getOrdersForUser(req.authUser!),
      storeService.getEnquiriesForUser(req.authUser!),
    ]);

    res.json({
      persistenceMode: storeService.getPersistenceMode(),
      sandboxPricingActive: storeService.isSandboxPricingActive(),
      envDiagnostics: getEnvDiagnostics(),
      products,
      shippingZones,
      cmsPages,
      orders,
      enquiries,
      imageInventory: storeService.getImageInventory(),
      auditEvents: req.authUser!.role === 'admin' ? storeService.getAuditEvents() : [],
    });
  });

  app.patch('/api/admin/products/:id', requireStaffOrAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        onlineSaleEnabled: z.boolean().optional(),
        pricingMode: z.enum(['quote_required', 'fixed_price']).optional(),
        allowedCountries: z.array(z.string().length(2).toUpperCase()).optional(),
        restrictedCountries: z.array(z.string().length(2).toUpperCase()).optional(),
        verificationStatus: z.enum(['pending_business_confirmation', 'verified_by_business']).optional(),
        variantUpdates: z
          .array(
            z.object({
              variantId: z.string().min(1),
              priceMinor: z.number().int().min(0).nullable().optional(),
              quantityAvailable: z.number().int().min(0).max(100000).optional(),
              availabilityStatus: z
                .enum(['in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'confirm_on_enquiry'])
                .optional(),
            })
          )
          .optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product update.' });
      return;
    }

    const updated = await storeService.adminUpdateProduct(req.params.id, parsed.data, req.authUser!);
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.post('/api/admin/products/:id/images', requireStaffOrAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        imageId: z.string().optional(),
        url: z.string().trim().max(500).nullable(),
        altText: z.string().trim().min(5).max(300),
        approvalStatus: z.enum(['needed', 'pending_review', 'approved', 'archived']),
        attributionRecord: z.string().trim().max(300).nullable().optional(),
      })
      .safeParse(req.body);

    if (!parsed.success || !isSafeImageUrl(parsed.data.url)) {
      res.status(400).json({ error: 'Provide a valid HTTPS or relative approved image URL and descriptive alt text.' });
      return;
    }

    const updated = await storeService.adminUpdateProductImage(req.params.id, parsed.data, req.authUser!);
    if (!updated) {
      res.status(404).json({ error: 'Product or image slot not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.patch('/api/admin/shipping-zones/:countryCode', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        onlineCheckoutEnabled: z.boolean().optional(),
        quoteEnquiryEnabled: z.boolean().optional(),
        baseShippingMinor: z.number().int().min(0).optional(),
        freeShippingThresholdMinor: z.number().int().min(0).nullable().optional(),
        vatRateBps: z.number().int().min(0).max(5000).optional(),
        estimatedDeliveryText: z.string().trim().max(400).optional(),
        taxAndDutiesNotice: z.string().trim().max(600).optional(),
        restrictionsNote: z.string().trim().max(600).nullable().optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid shipping zone update.' });
      return;
    }

    const updated = await storeService.adminUpdateShippingZone(
      req.params.countryCode,
      parsed.data,
      req.authUser!
    );
    if (!updated) {
      res.status(404).json({ error: 'Shipping zone not found.' });
      return;
    }
    res.json({ shippingZone: updated });
  });

  app.patch('/api/admin/cms/:slug', requireStaffOrAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(160).optional(),
        contentMarkdown: z.string().trim().min(10).max(20000),
        approvalStatus: z.enum(['draft_pending_legal_review', 'approved_by_business']),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid policy page update.' });
      return;
    }

    const updated = await storeService.adminUpdateCmsPage(req.params.slug, parsed.data, req.authUser!);
    if (!updated) {
      res.status(404).json({ error: 'Policy page not found.' });
      return;
    }
    res.json({ cmsPage: updated });
  });

  app.patch('/api/admin/orders/:id/status', requireStaffOrAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        status: z.enum([
          'awaiting_payment',
          'paid',
          'processing',
          'dispatched',
          'delivered',
          'cancelled',
          'disputed',
        ]),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const order = await storeService.adminUpdateOrderStatus(req.params.id, parsed.data.status, req.authUser!);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/admin/orders/:id/refund', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({
        amountMinor: z.number().int().positive(),
        reason: z.string().trim().min(3).max(400),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Valid positive refund minor amount and reason required.' });
      return;
    }

    try {
      const existing = await storeService.getOrderByIdInternal(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      if (
        existing.payment?.provider === 'stripe' &&
        isStripeConfigured() &&
        existing.payment.providerReference.startsWith('pi_')
      ) {
        await issueStripeRefund(existing.payment.providerReference, parsed.data.amountMinor);
      }

      const refunded = await storeService.adminRecordRefund(
        req.params.id,
        parsed.data.amountMinor,
        parsed.data.reason,
        req.authUser!
      );
      res.json({ order: refunded });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Refund failed.' });
    }
  });

  app.patch('/api/admin/enquiries/:id', requireStaffOrAdmin, async (req: AuthenticatedRequest, res) => {
    const parsed = z
      .object({ status: z.enum(['new', 'in_review', 'quoted', 'closed']) })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid enquiry status.' });
      return;
    }

    const updated = await storeService.adminUpdateEnquiryStatus(
      req.params.id,
      parsed.data.status,
      req.authUser!
    );
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    res.json({ enquiry: updated });
  });

  app.post('/api/admin/sandbox/enable-test-checkout', requireAdmin, async (req: AuthenticatedRequest, res) => {
    await storeService.enableSandboxCheckoutTest(req.authUser!);
    res.json({
      enabled: true,
      note: 'Temporary sandbox pricing enabled on 4 variants for GB/IE verification. Replace with business-approved prices before launch.',
    });
  });

  // -------------------------------------------------------------------------
  // SEO: robots.txt & dynamic sitemap.xml
  // -------------------------------------------------------------------------
  app.get('/robots.txt', (req, res) => {
    const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /checkout\n\nSitemap: ${origin}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    const [categories, products, cmsPages] = await Promise.all([
      storeService.getCategories(),
      storeService.getProducts({}),
      storeService.getCmsPages(),
    ]);
    const staticPaths = [
      '/',
      '/about',
      '/services',
      '/shop',
      '/news',
      '/quality',
      '/faq',
      '/contact',
      '/payment-options',
      '/credit-account',
      '/track-order',
    ];
    const dynamicPaths = [
      ...categories.map((c) => `/category/${encodeURIComponent(c.slug)}`),
      ...products.map((p) => `/product/${encodeURIComponent(p.slug)}`),
      ...cmsPages.map((p) => `/policy/${encodeURIComponent(p.slug)}`),
    ];
    const urls = [...staticPaths, ...dynamicPaths]
      .map((p) => `  <url><loc>${origin}${p}</loc></url>`)
      .join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  // -------------------------------------------------------------------------
  // Vite Dev Middleware / Production Static Serving
  // -------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res.status(404).send('Build output not found.');
        return;
      }
      const esc = (s: string) =>
        s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
      const canonical = `${origin}${req.path === '/' ? '/' : req.path.replace(/\/+$/, '')}`;

      const routeMeta: Record<string, { title: string; desc: string }> = {
        '/about': {
          title: 'About Us — Accrington Surgical',
          desc: 'Learn about Accrington Surgical Instrument Suppliers Ltd in Lancashire, UK.',
        },
        '/services': {
          title: 'Services — Accrington Surgical',
          desc: 'Surgical instrument supply, cleanroom packing, and dedicated ETO sterilisation.',
        },
        '/shop': {
          title: 'Online Shop — Accrington Surgical',
          desc: 'Buy reusable stainless steel, tungsten carbide, and sterile surgical instruments online.',
        },
        '/quality': {
          title: 'Quality & Sterilisation — Accrington Surgical',
          desc: 'Inspection, cleanroom assembly, batch traceability, and sterilisation quality standards.',
        },
        '/news': {
          title: 'News & Updates — Accrington Surgical',
          desc: 'Latest store updates, bulk discounts, and payment options from Accrington Surgical.',
        },
        '/faq': {
          title: "FAQ's — Accrington Surgical",
          desc: 'Answers on online ordering, delivery, bulk discounts, returns, and sterilisation.',
        },
        '/contact': {
          title: 'Contact Us — Accrington Surgical',
          desc: 'Request formal quotations, part code matching, or export shipping details.',
        },
        '/payment-options': {
          title: 'Payment Options — Accrington Surgical',
          desc: 'Pay with debit card, credit card, PayPal, Klarna, Clearpay, or trade transfer.',
        },
        '/credit-account': {
          title: 'Credit Account — Accrington Surgical',
          desc: 'Apply for trade credit terms for clinics, practices, hospitals, and distributors.',
        },
        '/track-order': {
          title: 'Track Your Order — Accrington Surgical',
          desc: 'Check dispatch and delivery status for your Accrington Surgical order.',
        },
      };

      const noIndexPaths = new Set([
        '/admin',
        '/checkout',
        '/order-confirmed',
        '/checkout-result',
        '/account',
        '/login',
        '/register',
      ]);

      let title = 'Accrington Surgical — UK Surgical Instruments & Procedure Packs';
      let desc =
        'Buy reusable stainless steel, tungsten carbide, and sterile single-use surgical instruments direct from Accrington Surgical Instrument Suppliers Ltd, Lancashire, UK.';
      let extraHeadTags = '';

      const normalizedPath = req.path.replace(/\/+$/, '') || '/';
      if (noIndexPaths.has(normalizedPath)) {
        extraHeadTags += '  <meta name="robots" content="noindex, nofollow" />\n';
      }

      if (routeMeta[normalizedPath]) {
        title = routeMeta[normalizedPath].title;
        desc = routeMeta[normalizedPath].desc;
      } else if (normalizedPath.startsWith('/category/')) {
        const slug = decodeURIComponent(normalizedPath.slice('/category/'.length));
        const cats = await storeService.getCategories();
        const cat = cats.find((c) => c.slug === slug);
        if (cat) {
          title = `${cat.name} — Accrington Surgical`;
          desc = cat.description;
        }
      } else if (normalizedPath.startsWith('/product/')) {
        const slug = decodeURIComponent(normalizedPath.slice('/product/'.length));
        const prod = await storeService.getProductBySlug(slug);
        if (prod) {
          title = `${prod.name} (${prod.sku}) — Accrington Surgical`;
          desc = prod.shortDescription;
          const primaryImg = prod.images.find((i) => i.isPrimary)?.url || prod.images[0]?.url;
          const absImg = primaryImg ? (primaryImg.startsWith('http') ? primaryImg : `${origin}${primaryImg}`) : undefined;
          if (absImg) {
            extraHeadTags += `  <meta property="og:image" content="${esc(absImg)}" />\n`;
          }
          const leadVariant = prod.variants[0];
          const priceGbp = leadVariant?.priceMinor != null ? (leadVariant.priceMinor / 100).toFixed(2) : undefined;
          const productLd = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: prod.name,
            sku: prod.sku,
            description: prod.shortDescription,
            category: prod.categoryName,
            ...(absImg ? { image: absImg } : {}),
            brand: { '@type': 'Brand', name: 'Accrington Surgical' },
            ...(priceGbp
              ? {
                  offers: {
                    '@type': 'Offer',
                    priceCurrency: 'GBP',
                    price: priceGbp,
                    availability:
                      (leadVariant?.quantityAvailable ?? 0) > 0
                        ? 'https://schema.org/InStock'
                        : 'https://schema.org/PreOrder',
                    url: canonical,
                  },
                }
              : {}),
          };
          extraHeadTags += `  <script type="application/ld+json">${JSON.stringify(productLd).replace(/</g, '\\u003c')}</script>\n`;
        }
      } else if (normalizedPath.startsWith('/policy/')) {
        const slug = decodeURIComponent(normalizedPath.slice('/policy/'.length));
        const pages = await storeService.getCmsPages();
        const cmsPage = pages.find((p) => p.slug === slug);
        if (cmsPage) {
          title = `${cmsPage.title} — Accrington Surgical`;
        }
      }

      let html = fs.readFileSync(indexFile, 'utf8');
      html = html
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
        .replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
          `<meta name="description" content="${esc(desc)}" />`
        )
        .replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
          `<meta property="og:title" content="${esc(title)}" />`
        )
        .replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
          `<meta property="og:description" content="${esc(desc)}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
          `<meta name="twitter:title" content="${esc(title)}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
          `<meta name="twitter:description" content="${esc(desc)}" />`
        )
        .replace(
          '</head>',
          `  <link rel="canonical" href="${esc(canonical)}" />\n    <meta property="og:url" content="${esc(canonical)}" />\n${extraHeadTags}  </head>`
        );
      res.status(200).type('html').send(html);
    });
  }

  return app;
}

// Start HTTP server only when executed directly (allows test harness to import createApp cleanly)
const isDirectRun =
  typeof process.argv[1] === 'string' &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isDirectRun) {
  createApp().then((app) => {
    app.listen(SERVER_ENV.port, '0.0.0.0', () => {
      console.log(`Accrington Surgical storefront server listening on http://0.0.0.0:${SERVER_ENV.port}`);
    });
  });
}
