import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  INITIAL_CATEGORIES,
  INITIAL_CMS_PAGES,
  INITIAL_PRODUCTS,
  INITIAL_SHIPPING_ZONES,
} from '../src/shared/verifiedCatalogue.ts';
import { getAppliedBulkTier } from '../src/shared/bulkPricing.ts';
import { calculateTaxMinor, multiplyMinor } from '../src/shared/money.ts';
import type {
  AddressInput,
  AuditEvent,
  AuthUser,
  Category,
  CmsPage,
  CustomerType,
  Enquiry,
  Order,
  OrderItem,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Product,
  ShippingZone,
} from '../src/shared/types.ts';
import { getSupabaseAdmin } from './supabaseAdmin.ts';

/**
 * Authoritative server-side store service.
 * - Uses live Supabase PostgreSQL when SUPABASE_SECRET_KEY + NEXT_PUBLIC_SUPABASE_URL are configured
 *   and schema tables exist.
 * - Falls back transparently to in-memory authoritative server state in preview environments where
 *   Supabase secrets have not been injected yet, while NEVER falsely claiming Supabase is connected.
 * - All pricing, shipping, VAT, destination eligibility, stock checks, and idempotency are enforced
 *   exclusively on the server.
 */

const LOCAL_STATE_PATH = path.resolve(process.cwd(), '.accrington-preview-state.json');

function isDiskPersistenceEnabled(): boolean {
  if (process.env.ACCRINGTON_DISABLE_DISK_STATE === 'true') return false;
  if (process.argv.some((arg) => arg.includes('security_and_rls'))) return false;
  return true;
}

class StoreService {
  private categories: Category[] = structuredClone(INITIAL_CATEGORIES);
  private products: Product[] = structuredClone(INITIAL_PRODUCTS);
  private shippingZones: ShippingZone[] = structuredClone(INITIAL_SHIPPING_ZONES);
  private cmsPages: CmsPage[] = structuredClone(INITIAL_CMS_PAGES);
  private orders: Order[] = [];
  private enquiries: Enquiry[] = [];
  private auditEvents: AuditEvent[] = [];
  private processedWebhooks = new Map<string, { eventType: string; processedAt: string }>();
  private idempotencyOrderIndex = new Map<string, string>();
  private sandboxPricingActive = false;

  constructor() {
    this.loadLocalSnapshot();
  }

  private loadLocalSnapshot() {
    if (!isDiskPersistenceEnabled()) return;
    try {
      if (!fs.existsSync(LOCAL_STATE_PATH)) return;
      const raw = fs.readFileSync(LOCAL_STATE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<{
        categories: Category[];
        products: Product[];
        shippingZones: ShippingZone[];
        cmsPages: CmsPage[];
        orders: Order[];
        enquiries: Enquiry[];
        auditEvents: AuditEvent[];
        sandboxPricingActive: boolean;
      }>;
      if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        this.categories = parsed.categories;
      }
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        this.products = parsed.products;
      }
      if (Array.isArray(parsed.shippingZones) && parsed.shippingZones.length > 0) {
        this.shippingZones = parsed.shippingZones;
      }
      if (Array.isArray(parsed.cmsPages) && parsed.cmsPages.length > 0) {
        this.cmsPages = parsed.cmsPages;
      }
      if (Array.isArray(parsed.orders)) {
        this.orders = parsed.orders;
      }
      if (Array.isArray(parsed.enquiries)) {
        this.enquiries = parsed.enquiries;
      }
      if (Array.isArray(parsed.auditEvents)) {
        this.auditEvents = parsed.auditEvents;
      }
      if (typeof parsed.sandboxPricingActive === 'boolean') {
        this.sandboxPricingActive = parsed.sandboxPricingActive;
      }
    } catch {
      // Ignore corrupt snapshot and fall back cleanly to verified defaults
    }
  }

  private persistLocalSnapshot() {
    if (!isDiskPersistenceEnabled()) return;
    try {
      const payload = {
        categories: this.categories,
        products: this.products,
        shippingZones: this.shippingZones,
        cmsPages: this.cmsPages,
        orders: this.orders.slice(0, 500),
        enquiries: this.enquiries.slice(0, 500),
        auditEvents: this.auditEvents.slice(0, 500),
        sandboxPricingActive: this.sandboxPricingActive,
      };
      fs.writeFileSync(LOCAL_STATE_PATH, JSON.stringify(payload), 'utf8');
    } catch {
      // Ignore disk write issues in read-only environments
    }
  }

  getPersistenceMode(): 'supabase_configured' | 'preview_memory' {
    return getSupabaseAdmin() ? 'supabase_configured' : 'preview_memory';
  }

  isSandboxPricingActive(): boolean {
    return this.sandboxPricingActive;
  }

  async getCategories(): Promise<Category[]> {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: row.id,
          slug: row.slug,
          name: row.name,
          description: row.description || '',
          sortOrder: row.sort_order ?? 0,
          isActive: Boolean(row.is_active),
          verifiedSourceNote: row.verified_source_note || '',
        }));
      }
    }
    return this.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getProducts(filters?: {
    categorySlug?: string;
    search?: string;
    usageType?: string;
    onlineOnly?: boolean;
    sort?: string;
    includeInactive?: boolean;
  }): Promise<Product[]> {
    let list = this.products.filter((p) => (filters?.includeInactive ? true : p.isActive));

    if (filters?.categorySlug && filters.categorySlug !== 'all') {
      list = list.filter((p) => p.categorySlug === filters.categorySlug);
    }

    if (filters?.usageType && filters.usageType !== 'all') {
      list = list.filter((p) => p.instrumentUsageType === filters.usageType);
    }

    if (filters?.onlineOnly) {
      list = list.filter((p) => p.onlineSaleEnabled);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.label.toLowerCase().includes(q)) ||
          Object.values(p.specs).some((s) => s.toLowerCase().includes(q))
      );
    }

    if (filters?.sort === 'name_desc') {
      list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    } else if (filters?.sort === 'price_asc') {
      list = [...list].sort((a, b) => {
        const pa = a.variants[0]?.priceMinor ?? Number.MAX_SAFE_INTEGER;
        const pb = b.variants[0]?.priceMinor ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    return this.products.find((p) => p.slug === slug && p.isActive) || null;
  }

  async getShippingZones(): Promise<ShippingZone[]> {
    return [...this.shippingZones];
  }

  async getCmsPages(): Promise<CmsPage[]> {
    return [...this.cmsPages];
  }

  async getCmsPage(slug: string): Promise<CmsPage | null> {
    return this.cmsPages.find((p) => p.slug === slug) || null;
  }

  /**
   * Authoritative server-side checkout quote & eligibility engine.
   * Never trusts browser-supplied prices, shipping, VAT, or destination eligibility.
   */
  async validateAndQuoteCheckout(input: {
    items: Array<{ variantId: string; quantity: number }>;
    destinationCountry: string;
    customerType: CustomerType;
  }): Promise<{
    eligible: boolean;
    blockingReasons: string[];
    currencyCode: string;
    destinationZone: ShippingZone | null;
    lineItems: Array<{
      productId: string;
      variantId: string;
      sku: string;
      productName: string;
      variantLabel: string;
      unitPriceMinor: number;
      quantity: number;
      lineTotalMinor: number;
    }>;
    subtotalMinor: number;
    shippingMinor: number;
    taxMinor: number;
    totalMinor: number;
  }> {
    const blockingReasons: string[] = [];
    const country = input.destinationCountry.trim().toUpperCase();
    const zone = this.shippingZones.find((z) => z.countryCode === country) || null;

    if (!zone) {
      blockingReasons.push(
        `Destination "${country}" is not configured for shipping. Please submit an international enquiry.`
      );
    } else if (!zone.onlineCheckoutEnabled) {
      blockingReasons.push(
        `Online checkout is currently disabled for ${zone.countryName}. ${zone.restrictionsNote || 'Please submit a formal enquiry so Accrington Surgical can confirm export terms.'}`
      );
    }

    if (!input.items.length) {
      blockingReasons.push('No items were submitted for checkout.');
    }

    const lineItems: Array<{
      productId: string;
      variantId: string;
      sku: string;
      productName: string;
      variantLabel: string;
      unitPriceMinor: number;
      quantity: number;
      lineTotalMinor: number;
    }> = [];

    let subtotalMinor = 0;
    const currencyCode = zone?.currencyCode || 'GBP';

    for (const reqItem of input.items) {
      if (!Number.isInteger(reqItem.quantity) || reqItem.quantity <= 0 || reqItem.quantity > 5000) {
        blockingReasons.push('Invalid item quantity requested.');
        continue;
      }

      let matchedProduct: Product | null = null;
      let matchedVariant = null;

      for (const p of this.products) {
        const v = p.variants.find((vr) => vr.id === reqItem.variantId && vr.isActive);
        if (v) {
          matchedProduct = p;
          matchedVariant = v;
          break;
        }
      }

      if (!matchedProduct || !matchedVariant || !matchedProduct.isActive) {
        blockingReasons.push(`Requested variant "${reqItem.variantId}" was not found in the verified catalogue.`);
        continue;
      }

      if (!matchedProduct.onlineSaleEnabled || matchedProduct.pricingMode !== 'fixed_price') {
        blockingReasons.push(
          `"${matchedProduct.name}" is currently available by quotation only and cannot be purchased directly online.`
        );
        continue;
      }

      if (matchedVariant.priceMinor === null || !Number.isInteger(matchedVariant.priceMinor)) {
        blockingReasons.push(`Confirmed pricing is not yet set for "${matchedProduct.name}" (${matchedVariant.label}).`);
        continue;
      }

      if (matchedProduct.restrictedCountries.includes(country)) {
        blockingReasons.push(
          `"${matchedProduct.name}" is restricted for delivery to ${zone?.countryName || country}.`
        );
        continue;
      }

      if (matchedProduct.allowedCountries.length > 0 && !matchedProduct.allowedCountries.includes(country)) {
        blockingReasons.push(
          `"${matchedProduct.name}" is not approved for online shipping to ${zone?.countryName || country}.`
        );
        continue;
      }

      if (
        matchedProduct.allowedCustomerTypes.length > 0 &&
        !matchedProduct.allowedCustomerTypes.includes(input.customerType)
      ) {
        blockingReasons.push(
          `"${matchedProduct.name}" requires an eligible healthcare/trade customer classification.`
        );
        continue;
      }

      if (matchedVariant.quantityAvailable < reqItem.quantity) {
        blockingReasons.push(
          `Insufficient confirmed stock for "${matchedProduct.name}" (${matchedVariant.label}). Available: ${matchedVariant.quantityAvailable}.`
        );
        continue;
      }

      const appliedBulk = getAppliedBulkTier(reqItem.quantity, matchedVariant.priceMinor);
      const effectiveUnitPriceMinor = appliedBulk
        ? appliedBulk.unitPriceMinor
        : matchedVariant.priceMinor;
      const lineTotalMinor = multiplyMinor(effectiveUnitPriceMinor, reqItem.quantity);
      subtotalMinor += lineTotalMinor;
      lineItems.push({
        productId: matchedProduct.id,
        variantId: matchedVariant.id,
        sku: matchedVariant.sku,
        productName: matchedProduct.name,
        variantLabel: matchedVariant.label,
        unitPriceMinor: effectiveUnitPriceMinor,
        quantity: reqItem.quantity,
        lineTotalMinor,
      });
    }

    let shippingMinor = zone ? zone.baseShippingMinor : 0;
    if (
      zone &&
      zone.freeShippingThresholdMinor !== null &&
      subtotalMinor >= zone.freeShippingThresholdMinor
    ) {
      shippingMinor = 0;
    }

    const taxMinor = zone ? calculateTaxMinor(subtotalMinor + shippingMinor, zone.vatRateBps) : 0;
    const totalMinor = subtotalMinor + shippingMinor + taxMinor;

    return {
      eligible: blockingReasons.length === 0 && lineItems.length > 0,
      blockingReasons,
      currencyCode,
      destinationZone: zone,
      lineItems,
      subtotalMinor,
      shippingMinor,
      taxMinor,
      totalMinor,
    };
  }

  /**
   * Creates an authoritative, idempotent order and reserves inventory atomically.
   */
  async createAuthoritativeOrder(input: {
    user: AuthUser | null;
    customerEmail: string;
    customerName: string;
    organizationName?: string;
    customerType: CustomerType;
    destinationCountry: string;
    shippingAddress: AddressInput;
    billingAddress: AddressInput;
    items: Array<{ variantId: string; quantity: number }>;
    paymentProvider: PaymentProvider;
    purchaseOrderNumber?: string;
    notes?: string;
    idempotencyKey: string;
  }): Promise<{ order: Order; deduplicated: boolean }> {
    const existingOrderId = this.idempotencyOrderIndex.get(input.idempotencyKey);
    if (existingOrderId) {
      const existing = this.orders.find((o) => o.id === existingOrderId);
      if (existing) {
        return { order: existing, deduplicated: true };
      }
    }

    const quote = await this.validateAndQuoteCheckout({
      items: input.items,
      destinationCountry: input.destinationCountry,
      customerType: input.customerType,
    });

    if (!quote.eligible) {
      throw new Error(quote.blockingReasons.join(' '));
    }

    // Reserve stock atomically on server before order acceptance
    const reserved: Array<{ variantId: string; quantity: number }> = [];
    try {
      for (const line of quote.lineItems) {
        const product = this.products.find((p) => p.id === line.productId);
        const variant = product?.variants.find((v) => v.id === line.variantId);
        if (!variant || variant.quantityAvailable < line.quantity) {
          throw new Error(`Stock became unavailable for ${line.sku}`);
        }
        variant.quantityAvailable -= line.quantity;
        variant.availabilityStatus =
          variant.quantityAvailable === 0
            ? 'out_of_stock'
            : variant.quantityAvailable <= 5
              ? 'low_stock'
              : 'in_stock';
        reserved.push({ variantId: line.variantId, quantity: line.quantity });
      }
    } catch (err) {
      // Roll back partial stock reservations
      for (const r of reserved) {
        this.releaseStockMemory(r.variantId, r.quantity);
      }
      throw err;
    }

    const now = new Date().toISOString();
    const orderId = crypto.randomUUID();
    const orderNumber = `AS-${new Date().getUTCFullYear()}-${String(this.orders.length + 1001).padStart(4, '0')}`;

    const orderItems: OrderItem[] = quote.lineItems.map((line) => ({
      id: crypto.randomUUID(),
      productId: line.productId,
      variantId: line.variantId,
      skuSnapshot: line.sku,
      productNameSnapshot: line.productName,
      variantLabelSnapshot: line.variantLabel,
      unitPriceMinor: line.unitPriceMinor,
      quantity: line.quantity,
      lineTotalMinor: line.lineTotalMinor,
      currencyCode: quote.currencyCode,
    }));

    const order: Order = {
      id: orderId,
      orderNumber,
      userId: input.user?.id || null,
      customerEmail: input.customerEmail.trim().toLowerCase(),
      customerName: input.customerName.trim(),
      organizationName: input.organizationName?.trim() || null,
      customerType: input.customerType,
      destinationCountry: input.destinationCountry.trim().toUpperCase(),
      shippingAddress: input.shippingAddress,
      billingAddress: input.billingAddress,
      currencyCode: quote.currencyCode,
      subtotalMinor: quote.subtotalMinor,
      shippingMinor: quote.shippingMinor,
      taxMinor: quote.taxMinor,
      totalMinor: quote.totalMinor,
      status: 'awaiting_payment',
      paymentProvider: input.paymentProvider,
      purchaseOrderNumber: input.purchaseOrderNumber?.trim() || null,
      notes: input.notes?.trim() || null,
      items: orderItems,
      payment: null,
      createdAt: now,
      updatedAt: now,
    };

    this.orders.unshift(order);
    this.idempotencyOrderIndex.set(input.idempotencyKey, orderId);

    await this.recordAudit({
      actor: input.user,
      action: 'order.created',
      entityType: 'order',
      entityId: order.id,
      metadata: {
        orderNumber: order.orderNumber,
        provider: input.paymentProvider,
        totalMinor: order.totalMinor,
        currencyCode: order.currencyCode,
        destinationCountry: order.destinationCountry,
      },
    });

    // Mirror to Supabase PostgreSQL when admin key is configured
    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from('orders').insert({
        id: order.id,
        order_number: order.orderNumber,
        user_id: order.userId,
        customer_email: order.customerEmail,
        customer_name: order.customerName,
        organization_name: order.organizationName,
        customer_type: order.customerType,
        destination_country: order.destinationCountry,
        shipping_address: order.shippingAddress,
        billing_address: order.billingAddress,
        currency_code: order.currencyCode,
        subtotal_minor: order.subtotalMinor,
        shipping_minor: order.shippingMinor,
        tax_minor: order.taxMinor,
        total_minor: order.totalMinor,
        status: order.status,
        payment_provider: order.paymentProvider,
        purchase_order_number: order.purchaseOrderNumber,
        idempotency_key: input.idempotencyKey,
        notes: order.notes,
      });
    }

    return { order, deduplicated: false };
  }

  private releaseStockMemory(variantId: string, quantity: number) {
    for (const p of this.products) {
      const v = p.variants.find((vr) => vr.id === variantId);
      if (v) {
        v.quantityAvailable += quantity;
        v.availabilityStatus = v.quantityAvailable > 5 ? 'in_stock' : 'low_stock';
        return;
      }
    }
  }

  attachPaymentReference(input: {
    orderId: string;
    provider: PaymentProvider;
    providerReference: string;
    providerCheckoutId?: string | null;
    status: PaymentStatus;
    failureReason?: string | null;
  }): Order | null {
    const order = this.orders.find((o) => o.id === input.orderId);
    if (!order) return null;

    const now = new Date().toISOString();
    order.payment = {
      id: order.payment?.id || crypto.randomUUID(),
      orderId: order.id,
      provider: input.provider,
      providerReference: input.providerReference,
      providerCheckoutId: input.providerCheckoutId ?? order.payment?.providerCheckoutId ?? null,
      status: input.status,
      amountMinor: order.totalMinor,
      currencyCode: order.currencyCode,
      refundedMinor: order.payment?.refundedMinor || 0,
      failureReason: input.failureReason ?? null,
      verifiedAt: input.status === 'succeeded' ? now : order.payment?.verifiedAt || null,
      createdAt: order.payment?.createdAt || now,
    };

    if (input.status === 'succeeded') {
      order.status = 'paid';
    } else if (input.status === 'failed' || input.status === 'cancelled') {
      if (order.status === 'awaiting_payment') {
        order.status = 'cancelled';
        for (const item of order.items) {
          this.releaseStockMemory(item.variantId, item.quantity);
        }
      }
    } else if (input.status === 'disputed') {
      order.status = 'disputed';
    } else if (input.status === 'refunded') {
      order.status = 'refunded';
      order.payment.refundedMinor = order.totalMinor;
    }

    order.updatedAt = now;
    this.persistLocalSnapshot();
    return order;
  }

  /**
   * Idempotent webhook event guard: returns false if this provider event was already processed.
   */
  async claimWebhookEvent(
    provider: PaymentProvider,
    providerEventId: string,
    eventType: string,
    rawPayload: string
  ): Promise<boolean> {
    const key = `${provider}:${providerEventId}`;
    if (this.processedWebhooks.has(key)) {
      return false;
    }

    const payloadHash = crypto.createHash('sha256').update(rawPayload).digest('hex');

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error } = await supabase.from('webhook_events').insert({
        provider,
        provider_event_id: providerEventId,
        event_type: eventType,
        payload_hash: payloadHash,
        status: 'processed',
      });
      if (error && error.code === '23505') {
        // Unique constraint violation -> already processed
        this.processedWebhooks.set(key, { eventType, processedAt: new Date().toISOString() });
        return false;
      }
    }

    this.processedWebhooks.set(key, { eventType, processedAt: new Date().toISOString() });
    return true;
  }

  async getOrdersForUser(user: AuthUser): Promise<Order[]> {
    if (user.role === 'admin' || user.role === 'staff') {
      return [...this.orders];
    }
    return this.orders.filter(
      (o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
    );
  }

  async getOrderByIdAuthorized(orderId: string, user: AuthUser): Promise<Order | null> {
    const order = this.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) return null;
    if (user.role === 'admin' || user.role === 'staff') return order;
    if (order.userId === user.id) return order;
    return null;
  }

  async getOrderByIdInternal(orderId: string): Promise<Order | null> {
    return this.orders.find((o) => o.id === orderId || o.orderNumber === orderId) || null;
  }

  /**
   * Public order status lookup: requires BOTH exact orderNumber and matching customerEmail
   * to prevent order enumeration and avoid leaking personal street addresses.
   */
  async lookupOrderPublic(orderNumber: string, customerEmail: string) {
    const normalizedNum = orderNumber.trim().toUpperCase();
    const normalizedEmail = customerEmail.trim().toLowerCase();
    const order = this.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === normalizedNum &&
        o.customerEmail.toLowerCase() === normalizedEmail
    );
    if (!order) return null;

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      destinationCountry: order.destinationCountry,
      destinationCity: order.shippingAddress.city,
      organizationName: order.organizationName,
      currencyCode: order.currencyCode,
      subtotalMinor: order.subtotalMinor,
      shippingMinor: order.shippingMinor,
      taxMinor: order.taxMinor,
      totalMinor: order.totalMinor,
      paymentProvider: order.paymentProvider,
      paymentStatus: order.payment?.status || null,
      purchaseOrderNumber: order.purchaseOrderNumber,
      items: order.items.map((item) => ({
        skuSnapshot: item.skuSnapshot,
        productNameSnapshot: item.productNameSnapshot,
        variantLabelSnapshot: item.variantLabelSnapshot,
        quantity: item.quantity,
        unitPriceMinor: item.unitPriceMinor,
        lineTotalMinor: item.lineTotalMinor,
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  async createEnquiry(input: {
    user: AuthUser | null;
    enquiryType: Enquiry['enquiryType'];
    contactName: string;
    organizationName?: string;
    email: string;
    phone?: string;
    countryCode?: string;
    customerType: CustomerType;
    message: string;
    requestedItems?: Enquiry['requestedItems'];
  }): Promise<Enquiry> {
    const enquiry: Enquiry = {
      id: crypto.randomUUID(),
      referenceCode: `ENQ-${new Date().getUTCFullYear()}-${String(this.enquiries.length + 101).padStart(4, '0')}`,
      userId: input.user?.id || null,
      enquiryType: input.enquiryType,
      contactName: input.contactName.trim(),
      organizationName: input.organizationName?.trim() || null,
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || null,
      countryCode: input.countryCode?.trim().toUpperCase() || null,
      customerType: input.customerType,
      message: input.message.trim(),
      requestedItems: input.requestedItems || [],
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    this.enquiries.unshift(enquiry);

    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from('enquiries').insert({
        id: enquiry.id,
        reference_code: enquiry.referenceCode,
        user_id: enquiry.userId,
        enquiry_type: enquiry.enquiryType,
        contact_name: enquiry.contactName,
        organization_name: enquiry.organizationName,
        email: enquiry.email,
        phone: enquiry.phone,
        country_code: enquiry.countryCode,
        customer_type: enquiry.customerType,
        message: enquiry.message,
        requested_items: enquiry.requestedItems,
        status: enquiry.status,
      });
    }

    this.persistLocalSnapshot();
    return enquiry;
  }

  async getEnquiriesForUser(user: AuthUser): Promise<Enquiry[]> {
    if (user.role === 'admin' || user.role === 'staff') {
      return [...this.enquiries];
    }
    return this.enquiries.filter((e) => e.userId === user.id);
  }

  async adminUpdateProduct(
    productId: string,
    patch: {
      onlineSaleEnabled?: boolean;
      pricingMode?: 'quote_required' | 'fixed_price';
      allowedCountries?: string[];
      restrictedCountries?: string[];
      verificationStatus?: 'pending_business_confirmation' | 'verified_by_business';
      variantUpdates?: Array<{
        variantId: string;
        priceMinor?: number | null;
        quantityAvailable?: number;
        availabilityStatus?: Product['variants'][number]['availabilityStatus'];
      }>;
    },
    actor: AuthUser
  ): Promise<Product | null> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return null;

    if (typeof patch.onlineSaleEnabled === 'boolean') product.onlineSaleEnabled = patch.onlineSaleEnabled;
    if (patch.pricingMode) product.pricingMode = patch.pricingMode;
    if (patch.allowedCountries) product.allowedCountries = patch.allowedCountries;
    if (patch.restrictedCountries) product.restrictedCountries = patch.restrictedCountries;
    if (patch.verificationStatus) product.verificationStatus = patch.verificationStatus;

    if (patch.variantUpdates) {
      for (const vu of patch.variantUpdates) {
        const variant = product.variants.find((v) => v.id === vu.variantId);
        if (!variant) continue;
        if (vu.priceMinor !== undefined) variant.priceMinor = vu.priceMinor;
        if (typeof vu.quantityAvailable === 'number' && vu.quantityAvailable >= 0) {
          variant.quantityAvailable = vu.quantityAvailable;
        }
        if (vu.availabilityStatus) {
          variant.availabilityStatus = vu.availabilityStatus;
        }
      }
    }

    await this.recordAudit({
      actor,
      action: 'product.updated',
      entityType: 'product',
      entityId: product.id,
      metadata: {
        sku: product.sku,
        onlineSaleEnabled: product.onlineSaleEnabled,
        pricingMode: product.pricingMode,
      },
    });

    return product;
  }

  async adminUpdateProductImage(
    productId: string,
    input: {
      imageId?: string;
      url: string | null;
      altText: string;
      approvalStatus: 'needed' | 'pending_review' | 'approved' | 'archived';
      attributionRecord?: string | null;
    },
    actor: AuthUser
  ): Promise<Product | null> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return null;

    const target = input.imageId
      ? product.images.find((img) => img.id === input.imageId)
      : product.images[0];

    if (!target) return null;
    target.url = input.url;
    target.altText = input.altText.trim();
    target.approvalStatus = input.approvalStatus;
    target.attributionRecord = input.attributionRecord?.trim() || null;

    await this.recordAudit({
      actor,
      action: 'product_image.updated',
      entityType: 'product_image',
      entityId: target.id,
      metadata: {
        assetCode: target.assetCode,
        approvalStatus: target.approvalStatus,
      },
    });

    return product;
  }

  async adminUpdateShippingZone(
    countryCode: string,
    patch: Partial<Omit<ShippingZone, 'countryCode' | 'countryName' | 'region'>>,
    actor: AuthUser
  ): Promise<ShippingZone | null> {
    const zone = this.shippingZones.find((z) => z.countryCode === countryCode.toUpperCase());
    if (!zone) return null;

    if (typeof patch.onlineCheckoutEnabled === 'boolean') {
      zone.onlineCheckoutEnabled = patch.onlineCheckoutEnabled;
    }
    if (typeof patch.quoteEnquiryEnabled === 'boolean') {
      zone.quoteEnquiryEnabled = patch.quoteEnquiryEnabled;
    }
    if (typeof patch.baseShippingMinor === 'number' && Number.isInteger(patch.baseShippingMinor) && patch.baseShippingMinor >= 0) {
      zone.baseShippingMinor = patch.baseShippingMinor;
    }
    if (patch.freeShippingThresholdMinor !== undefined) {
      zone.freeShippingThresholdMinor = patch.freeShippingThresholdMinor;
    }
    if (typeof patch.vatRateBps === 'number' && Number.isInteger(patch.vatRateBps) && patch.vatRateBps >= 0 && patch.vatRateBps <= 5000) {
      zone.vatRateBps = patch.vatRateBps;
    }
    if (typeof patch.estimatedDeliveryText === 'string') {
      zone.estimatedDeliveryText = patch.estimatedDeliveryText.trim();
    }
    if (typeof patch.taxAndDutiesNotice === 'string') {
      zone.taxAndDutiesNotice = patch.taxAndDutiesNotice.trim();
    }
    if (patch.restrictionsNote !== undefined) {
      zone.restrictionsNote = patch.restrictionsNote;
    }

    await this.recordAudit({
      actor,
      action: 'shipping_zone.updated',
      entityType: 'shipping_zone',
      entityId: zone.countryCode,
      metadata: {
        onlineCheckoutEnabled: zone.onlineCheckoutEnabled,
        baseShippingMinor: zone.baseShippingMinor,
        vatRateBps: zone.vatRateBps,
      },
    });

    return zone;
  }

  async adminUpdateCmsPage(
    slug: string,
    patch: { title?: string; contentMarkdown: string; approvalStatus: CmsPage['approvalStatus'] },
    actor: AuthUser
  ): Promise<CmsPage | null> {
    const page = this.cmsPages.find((p) => p.slug === slug);
    if (!page) return null;

    if (patch.title) page.title = patch.title.trim();
    page.contentMarkdown = patch.contentMarkdown;
    page.approvalStatus = patch.approvalStatus;
    page.updatedAt = new Date().toISOString();

    await this.recordAudit({
      actor,
      action: 'cms_page.updated',
      entityType: 'cms_page',
      entityId: slug,
      metadata: { approvalStatus: patch.approvalStatus },
    });

    return page;
  }

  async adminUpdateOrderStatus(
    orderId: string,
    status: OrderStatus,
    actor: AuthUser
  ): Promise<Order | null> {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const prev = order.status;
    order.status = status;
    order.updatedAt = new Date().toISOString();

    if (status === 'cancelled' && prev === 'awaiting_payment') {
      for (const item of order.items) {
        this.releaseStockMemory(item.variantId, item.quantity);
      }
    }

    await this.recordAudit({
      actor,
      action: 'order.status_changed',
      entityType: 'order',
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, from: prev, to: status },
    });

    return order;
  }

  async adminRecordRefund(
    orderId: string,
    amountMinor: number,
    reason: string,
    actor: AuthUser
  ): Promise<Order | null> {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) return null;
    if (!Number.isInteger(amountMinor) || amountMinor <= 0 || amountMinor > order.totalMinor) {
      throw new Error('Invalid refund amount.');
    }

    const now = new Date().toISOString();
    if (order.payment) {
      order.payment.refundedMinor = Math.min(order.totalMinor, order.payment.refundedMinor + amountMinor);
      order.payment.status =
        order.payment.refundedMinor >= order.totalMinor ? 'refunded' : 'partially_refunded';
    }
    order.status =
      order.payment && order.payment.refundedMinor < order.totalMinor
        ? 'partially_refunded'
        : 'refunded';
    order.updatedAt = now;

    await this.recordAudit({
      actor,
      action: 'order.refunded',
      entityType: 'order',
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, amountMinor, reason },
    });

    return order;
  }

  async adminUpdateEnquiryStatus(
    enquiryId: string,
    status: Enquiry['status'],
    actor: AuthUser
  ): Promise<Enquiry | null> {
    const enq = this.enquiries.find((e) => e.id === enquiryId);
    if (!enq) return null;
    enq.status = status;
    await this.recordAudit({
      actor,
      action: 'enquiry.status_changed',
      entityType: 'enquiry',
      entityId: enq.id,
      metadata: { referenceCode: enq.referenceCode, status },
    });
    return enq;
  }

  /**
   * Explicit Admin-only Sandbox Test Configuration.
   * Allows authorized staff to test end-to-end Cart, Destination Checks, Stripe, PayPal,
   * and Bank Transfer checkout flows using clearly flagged sandbox test pricing without
   * inventing real commercial prices by default.
   */
  async enableSandboxCheckoutTest(actor: AuthUser): Promise<void> {
    this.sandboxPricingActive = true;
    const uk = this.shippingZones.find((z) => z.countryCode === 'GB');
    if (uk) {
      uk.onlineCheckoutEnabled = true;
      uk.baseShippingMinor = 995; // £9.95 sandbox test courier rate
      uk.freeShippingThresholdMinor = 15000; // £150.00 sandbox threshold
      uk.estimatedDeliveryText = 'Sandbox test estimate: 2–3 UK working days (confirm real courier SLA before launch).';
      uk.restrictionsNote = 'SANDBOX TEST MODE ENABLED — replace with business-confirmed UK shipping terms before launch.';
    }

    const ie = this.shippingZones.find((z) => z.countryCode === 'IE');
    if (ie) {
      ie.onlineCheckoutEnabled = true;
      ie.baseShippingMinor = 2400; // €24.00 sandbox test export rate
      ie.estimatedDeliveryText = 'Sandbox test estimate: 4–6 working days (confirm real export SLA before launch).';
      ie.restrictionsNote = 'SANDBOX TEST MODE ENABLED — replace with business-confirmed Ireland export terms before launch.';
    }

    const testPrices: Record<string, { priceMinor: number; qty: number; countries: string[] }> = {
      'var-podiatry-pack-std': { priceMinor: 1250, qty: 40, countries: ['GB', 'IE'] },
      'var-dental-exam-std': { priceMinor: 980, qty: 65, countries: ['GB', 'IE'] },
      'var-tray-250x150x51': { priceMinor: 4200, qty: 18, countries: ['GB', 'IE'] },
      'var-tray-270x150x30': { priceMinor: 3850, qty: 24, countries: ['GB'] },
    };

    for (const p of this.products) {
      let enabledAny = false;
      for (const v of p.variants) {
        const cfg = testPrices[v.id];
        if (cfg) {
          v.priceMinor = cfg.priceMinor;
          v.quantityAvailable = cfg.qty;
          v.availabilityStatus = 'in_stock';
          p.allowedCountries = cfg.countries;
          enabledAny = true;
        }
      }
      if (enabledAny) {
        p.pricingMode = 'fixed_price';
        p.onlineSaleEnabled = true;
      }
    }

    await this.recordAudit({
      actor,
      action: 'sandbox.checkout_test_enabled',
      entityType: 'system',
      entityId: 'sandbox-pricing',
      metadata: { note: 'Enabled temporary sandbox test pricing on 4 variants for GB/IE verification.' },
    });
  }

  getImageInventory() {
    return this.products.flatMap((p) =>
      p.images.map((img) => ({
        ...img,
        productName: p.name,
        productSku: p.sku,
        categoryName: p.categoryName,
      }))
    );
  }

  getAuditEvents(): AuditEvent[] {
    return [...this.auditEvents];
  }

  async recordAudit(input: {
    actor: AuthUser | null;
    action: string;
    entityType: string;
    entityId: string | null;
    metadata?: Record<string, unknown>;
  }) {
    const event: AuditEvent = {
      id: crypto.randomUUID(),
      actorId: input.actor?.id || null,
      actorEmail: input.actor?.email || null,
      actorRole: input.actor?.role || null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata || {},
      createdAt: new Date().toISOString(),
    };
    this.auditEvents.unshift(event);
    this.persistLocalSnapshot();

    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from('audit_events').insert({
        actor_id: input.actor?.authMode === 'supabase' ? input.actor.id : null,
        actor_role: input.actor?.role || null,
        action: input.action,
        entity_type: input.entityType,
        entity_id: input.entityId,
        metadata: input.metadata || {},
      });
    }
  }
}

export const storeService = new StoreService();
