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
import type pg from 'pg';
import { StoreUnavailableError, getPool, hasDatabase, inTransaction } from './database.ts';

/**
 * Authoritative server-side store service.
 * - Works on a copy in memory. With DATABASE_URL set, every change is written to PostgreSQL in one
 *   transaction before it is confirmed, and the copy is refreshed whenever another running copy of
 *   the site (during a deploy, for example) has changed something.
 * - Products come from the code; what staff change (price, stock, delivery, policies) is stored as
 *   changes on top, so new products and photos in the code still appear.
 * - Without DATABASE_URL it keeps to memory and a local file, for development only.
 * - All pricing, shipping, VAT, destination eligibility, stock checks, and idempotency are enforced
 *   exclusively on the server.
 */

const LOCAL_STATE_PATH = path.resolve(process.cwd(), '.accrington-preview-state.json');

function isDiskPersistenceEnabled(): boolean {
  if (hasDatabase()) return false;
  if (process.env.ACCRINGTON_DISABLE_DISK_STATE === 'true') return false;
  if (process.argv.some((arg) => arg.includes('security_and_rls'))) return false;
  return true;
}

interface PaymentUpdate {
  orderId: string;
  provider: PaymentProvider;
  providerReference: string;
  providerCheckoutId?: string | null;
  status: PaymentStatus;
  failureReason?: string | null;
}

type ChangeKind = 'product' | 'variant' | 'image' | 'shipping_zone' | 'cms_page';
type Fields = Record<string, unknown>;

/** The fields staff or orders can change. Everything else always comes from the code. */
const CHANGEABLE: Record<ChangeKind, string[]> = {
  product: ['onlineSaleEnabled', 'pricingMode', 'allowedCountries', 'restrictedCountries', 'verificationStatus'],
  variant: ['priceMinor', 'quantityAvailable', 'availabilityStatus'],
  image: ['url', 'altText', 'approvalStatus', 'attributionRecord'],
  shipping_zone: [
    'onlineCheckoutEnabled',
    'quoteEnquiryEnabled',
    'baseShippingMinor',
    'freeShippingThresholdMinor',
    'vatRateBps',
    'estimatedDeliveryText',
    'taxAndDutiesNotice',
    'restrictionsNote',
  ],
  cms_page: ['title', 'contentMarkdown', 'approvalStatus', 'updatedAt'],
};

interface CatalogueParts {
  products: Product[];
  shippingZones: ShippingZone[];
  cmsPages: CmsPage[];
}

/** Every row that can carry changes, keyed the way catalogue_changes stores it. */
function changeableRows(parts: CatalogueParts): Map<string, { kind: ChangeKind; id: string; row: Fields }> {
  const rows = new Map<string, { kind: ChangeKind; id: string; row: Fields }>();
  const add = (kind: ChangeKind, id: string, row: object) => rows.set(`${kind}:${id}`, { kind, id, row: row as Fields });
  for (const product of parts.products) {
    add('product', product.id, product);
    product.variants.forEach((v) => add('variant', v.id, v));
    product.images.forEach((i) => add('image', i.id, i));
  }
  parts.shippingZones.forEach((z) => add('shipping_zone', z.countryCode, z));
  parts.cmsPages.forEach((p) => add('cms_page', p.slug, p));
  return rows;
}

const ORIGINAL_ROWS = changeableRows({
  products: INITIAL_PRODUCTS,
  shippingZones: INITIAL_SHIPPING_ZONES,
  cmsPages: INITIAL_CMS_PAGES,
});

const nextNumber = (codes: string[], first: number) =>
  String(codes.reduce((top, code) => Math.max(top, Number(code.split('-').pop()) + 1 || 0), first)).padStart(4, '0');

/** How old the public pages' copy may be, in case another copy of the site changed something. */
const PUBLIC_MAX_AGE_MS = 5000;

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

  // --- Database copy -------------------------------------------------------
  /** Which version of the database this copy matches; -1 means it must be read again. */
  private version = -1;
  private checkedAt = 0;
  private loaded = false;
  private savedChanges = new Map<string, Fields>();
  private changedOrders = new Set<Order>();
  private changedEnquiries = new Set<Enquiry>();
  private newAuditEvents: AuditEvent[] = [];
  /** Reading and changing the copy happen one at a time. */
  private turn: Promise<unknown> = Promise.resolve();

  constructor() {
    this.loadLocalSnapshot();
  }

  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const result = this.turn.then(work);
    this.turn = result.catch(() => undefined);
    return result;
  }

  private async load(client: pg.Pool | pg.PoolClient, version: number) {
    const changes = await client.query('SELECT kind, id, data FROM catalogue_changes');
    const orders = await client.query('SELECT data, idempotency_key FROM orders ORDER BY created_at DESC');
    const enquiries = await client.query('SELECT data FROM enquiries ORDER BY created_at DESC');
    const audit = await client.query('SELECT data FROM audit_events ORDER BY created_at DESC LIMIT 500');
    const settings = await client.query("SELECT value FROM settings WHERE key = 'sandbox_pricing'");

    const parts: CatalogueParts = {
      products: structuredClone(INITIAL_PRODUCTS),
      shippingZones: structuredClone(INITIAL_SHIPPING_ZONES),
      cmsPages: structuredClone(INITIAL_CMS_PAGES),
    };
    const rows = changeableRows(parts);
    const saved = new Map<string, Fields>();
    for (const change of changes.rows) {
      const key = `${change.kind}:${change.id}`;
      saved.set(key, change.data);
      const target = rows.get(key);
      if (target) Object.assign(target.row, change.data);
    }

    this.products = parts.products;
    this.shippingZones = parts.shippingZones;
    this.cmsPages = parts.cmsPages;
    this.savedChanges = saved;
    this.orders = orders.rows.map((r) => r.data as Order);
    this.idempotencyOrderIndex = new Map(
      orders.rows.filter((r) => r.idempotency_key).map((r) => [r.idempotency_key as string, (r.data as Order).id])
    );
    this.enquiries = enquiries.rows.map((r) => r.data as Enquiry);
    this.auditEvents = audit.rows.map((r) => r.data as AuditEvent);
    this.sandboxPricingActive = settings.rows[0]?.value === true;
    this.version = version;
    this.checkedAt = Date.now();
    this.loaded = true;
  }

  /** Reads the database again if something changed there. `maxAgeMs` lets public pages check less often. */
  private async refresh(maxAgeMs = 0) {
    if (!hasDatabase()) return;
    if (this.loaded && Date.now() - this.checkedAt < maxAgeMs) return;
    try {
      await this.inTurn(() =>
        inTransaction(async (client) => {
          await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
          const { rows } = await client.query('SELECT version FROM store_state');
          const version = Number(rows[0].version);
          if (version !== this.version) await this.load(client, version);
          this.checkedAt = Date.now();
        })
      );
    } catch (err) {
      console.error('Could not read the database:', err instanceof Error ? err.message : err);
      // The shop window stays open on the last copy; orders and accounts do not guess
      if (maxAgeMs > 0 && this.loaded) {
        this.checkedAt = Date.now();
        return;
      }
      throw new StoreUnavailableError();
    }
  }

  /** Loads everything once, when the site starts. */
  async start() {
    await this.refresh();
  }

  /**
   * The only way data changes. The change and everything it touches are saved together;
   * if saving fails, nothing is kept and the visitor is told.
   */
  private async change<T>(work: (client: pg.PoolClient | null) => T | Promise<T>): Promise<T> {
    if (!hasDatabase()) {
      const result = await work(null);
      this.clearPending();
      this.persistLocalSnapshot();
      return result;
    }

    return this.inTurn(async () => {
      // Errors about the order itself (no stock, wrong amount) go back to the visitor as written
      let refused: unknown = null;
      // Put back if saving fails, so the shop never shows stock or prices that were not saved
      let before: CatalogueParts | null = null;
      try {
        let version = 0;
        const result = await inTransaction(async (client) => {
          // Holds the row until the end, so two copies of the site never change things at once
          const { rows } = await client.query('SELECT version FROM store_state FOR UPDATE');
          if (Number(rows[0].version) !== this.version) await this.load(client, Number(rows[0].version));
          before = structuredClone({
            products: this.products,
            shippingZones: this.shippingZones,
            cmsPages: this.cmsPages,
          });
          let value: T;
          try {
            value = await work(client);
          } catch (err) {
            if (!(err as { code?: string }).code) refused = err;
            throw err;
          }
          await this.save(client);
          version = Number(rows[0].version) + 1;
          await client.query('UPDATE store_state SET version = $1, updated_at = now()', [version]);
          return value;
        });
        this.version = version;
        return result;
      } catch (err) {
        if (before) Object.assign(this, before);
        this.version = -1;
        if (refused) throw refused;
        console.error('Could not save to the database:', err instanceof Error ? err.message : err);
        throw new StoreUnavailableError();
      } finally {
        this.clearPending();
      }
    });
  }

  private clearPending() {
    this.changedOrders.clear();
    this.changedEnquiries.clear();
    this.newAuditEvents = [];
  }

  private async save(client: pg.PoolClient) {
    const keyByOrder = new Map([...this.idempotencyOrderIndex].map(([key, id]) => [id, key]));
    for (const o of this.changedOrders) {
      await client.query(
        `INSERT INTO orders (id, order_number, idempotency_key, customer_id, customer_name, customer_email,
           status, payment_status, currency_code, total_minor, data, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, payment_status = EXCLUDED.payment_status,
           data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`,
        [o.id, o.orderNumber, keyByOrder.get(o.id) ?? null, o.userId, o.customerName, o.customerEmail, o.status,
          o.payment?.status ?? null, o.currencyCode, o.totalMinor, JSON.stringify(o), o.createdAt, o.updatedAt]
      );
    }
    for (const e of this.changedEnquiries) {
      await client.query(
        `INSERT INTO enquiries (id, reference_code, customer_id, contact_name, email, enquiry_type, status, data, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, data = EXCLUDED.data`,
        [e.id, e.referenceCode, e.userId, e.contactName, e.email, e.enquiryType, e.status, JSON.stringify(e), e.createdAt]
      );
    }
    for (const a of this.newAuditEvents) {
      await client.query('INSERT INTO audit_events (id, action, data, created_at) VALUES ($1,$2,$3,$4)', [
        a.id, a.action, JSON.stringify(a), a.createdAt,
      ]);
    }

    // A field is stored once it differs from the code, and from then on the stored value wins
    for (const [key, { kind, id, row }] of changeableRows({ products: this.products, shippingZones: this.shippingZones, cmsPages: this.cmsPages })) {
      const before = this.savedChanges.get(key);
      const original = ORIGINAL_ROWS.get(key)!.row;
      const now: Fields = { ...before };
      for (const field of CHANGEABLE[kind]) {
        const value = row[field] ?? null;
        const isChanged = JSON.stringify(value) !== JSON.stringify(original[field] ?? null);
        if (isChanged || (before && field in before)) now[field] = value;
      }
      if (Object.keys(now).length === 0 || JSON.stringify(now) === JSON.stringify(before)) continue;
      await client.query(
        `INSERT INTO catalogue_changes (kind, id, data) VALUES ($1,$2,$3)
         ON CONFLICT (kind, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [kind, id, JSON.stringify(now)]
      );
      this.savedChanges.set(key, now);
    }

    if (this.sandboxPricingActive) {
      await client.query(
        "INSERT INTO settings (key, value) VALUES ('sandbox_pricing', 'true') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value"
      );
    }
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

  getPersistenceMode(): 'database' | 'preview_memory' {
    return hasDatabase() ? 'database' : 'preview_memory';
  }

  isSandboxPricingActive(): boolean {
    return this.sandboxPricingActive;
  }

  async getCategories(): Promise<Category[]> {
    await this.refresh(PUBLIC_MAX_AGE_MS);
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
    await this.refresh(filters?.includeInactive ? 0 : PUBLIC_MAX_AGE_MS);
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
    await this.refresh(PUBLIC_MAX_AGE_MS);
    return this.products.find((p) => p.slug === slug && p.isActive) || null;
  }

  async getShippingZones(): Promise<ShippingZone[]> {
    await this.refresh(PUBLIC_MAX_AGE_MS);
    return [...this.shippingZones];
  }

  async getCmsPages(): Promise<CmsPage[]> {
    await this.refresh(PUBLIC_MAX_AGE_MS);
    return [...this.cmsPages];
  }

  async getCmsPage(slug: string): Promise<CmsPage | null> {
    return this.cmsPages.find((p) => p.slug === slug) || null;
  }

  /**
   * Authoritative server-side checkout quote & eligibility engine.
   * Never trusts browser-supplied prices, shipping, VAT, or destination eligibility.
   */
  /** The price shown at checkout, from up-to-date stock and delivery. */
  async quoteCheckout(input: Parameters<StoreService['validateAndQuoteCheckout']>[0]) {
    await this.refresh();
    return this.validateAndQuoteCheckout(input);
  }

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
    return this.change(async () => {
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
      const orderNumber = `AS-${new Date().getUTCFullYear()}-${nextNumber(this.orders.map((o) => o.orderNumber), 1001)}`;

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
      this.changedOrders.add(order);
      this.idempotencyOrderIndex.set(input.idempotencyKey, orderId);

      this.recordAudit({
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


      return { order, deduplicated: false };
    });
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

  async attachPaymentReference(input: PaymentUpdate): Promise<Order | null> {
    return this.change(() => this.applyPayment(input));
  }

  private applyPayment(input: PaymentUpdate): Order | null {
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
    this.changedOrders.add(order);
    return order;
  }

  /**
   * Handles a payment event once: returns false if it was already processed. The event and its
   * effect on the order are saved together, so a failed save lets the provider send it again.
   */
  async claimWebhookEvent(
    provider: PaymentProvider,
    providerEventId: string,
    eventType: string,
    rawPayload: string,
    payment?: PaymentUpdate
  ): Promise<boolean> {
    const key = `${provider}:${providerEventId}`;
    return this.change(async (client) => {
      if (client) {
        const { rowCount } = await client.query(
          `INSERT INTO webhook_events (provider, event_id, event_type, payload_hash)
           VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
          [provider, providerEventId, eventType, crypto.createHash('sha256').update(rawPayload).digest('hex')]
        );
        if (rowCount === 0) return false;
      } else {
        if (this.processedWebhooks.has(key)) return false;
        this.processedWebhooks.set(key, { eventType, processedAt: new Date().toISOString() });
      }
      if (payment) this.applyPayment(payment);
      return true;
    });
  }

  async getOrdersForUser(user: AuthUser): Promise<Order[]> {
    await this.refresh();
    if (user.role === 'admin' || user.role === 'staff') {
      return [...this.orders];
    }
    // Not by email: anyone can register with an address that is not theirs. Guests use order tracking.
    return this.orders.filter((o) => o.userId === user.id);
  }

  async getOrderByIdAuthorized(orderId: string, user: AuthUser): Promise<Order | null> {
    await this.refresh();
    const order = this.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) return null;
    if (user.role === 'admin' || user.role === 'staff') return order;
    if (order.userId === user.id) return order;
    return null;
  }

  async getOrderByIdInternal(orderId: string): Promise<Order | null> {
    await this.refresh();
    return this.orders.find((o) => o.id === orderId || o.orderNumber === orderId) || null;
  }

  /**
   * Public order status lookup: requires BOTH exact orderNumber and matching customerEmail
   * to prevent order enumeration and avoid leaking personal street addresses.
   */
  async lookupOrderPublic(orderNumber: string, customerEmail: string) {
    await this.refresh();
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
    return this.change(async () => {
      const enquiry: Enquiry = {
        id: crypto.randomUUID(),
        referenceCode: `ENQ-${new Date().getUTCFullYear()}-${nextNumber(this.enquiries.map((e) => e.referenceCode), 101)}`,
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
      this.changedEnquiries.add(enquiry);


      return enquiry;
    });
  }

  async getEnquiriesForUser(user: AuthUser): Promise<Enquiry[]> {
    await this.refresh();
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
    return this.change(async () => {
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

      this.recordAudit({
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
    });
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
    return this.change(async () => {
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

      this.recordAudit({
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
    });
  }

  async adminUpdateShippingZone(
    countryCode: string,
    patch: Partial<Omit<ShippingZone, 'countryCode' | 'countryName' | 'region'>>,
    actor: AuthUser
  ): Promise<ShippingZone | null> {
    return this.change(async () => {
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

      this.recordAudit({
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
    });
  }

  async adminUpdateCmsPage(
    slug: string,
    patch: { title?: string; contentMarkdown: string; approvalStatus: CmsPage['approvalStatus'] },
    actor: AuthUser
  ): Promise<CmsPage | null> {
    return this.change(async () => {
      const page = this.cmsPages.find((p) => p.slug === slug);
      if (!page) return null;

      if (patch.title) page.title = patch.title.trim();
      page.contentMarkdown = patch.contentMarkdown;
      page.approvalStatus = patch.approvalStatus;
      page.updatedAt = new Date().toISOString();

      this.recordAudit({
        actor,
        action: 'cms_page.updated',
        entityType: 'cms_page',
        entityId: slug,
        metadata: { approvalStatus: patch.approvalStatus },
      });

      return page;
    });
  }

  async adminUpdateOrderStatus(
    orderId: string,
    status: OrderStatus,
    actor: AuthUser
  ): Promise<Order | null> {
    return this.change(async () => {
      const order = this.orders.find((o) => o.id === orderId);
      if (!order) return null;
      const prev = order.status;
      order.status = status;
      this.changedOrders.add(order);
      order.updatedAt = new Date().toISOString();

      if (status === 'cancelled' && prev === 'awaiting_payment') {
        for (const item of order.items) {
          this.releaseStockMemory(item.variantId, item.quantity);
        }
      }

      this.recordAudit({
        actor,
        action: 'order.status_changed',
        entityType: 'order',
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber, from: prev, to: status },
      });

      return order;
    });
  }

  async adminRecordRefund(
    orderId: string,
    amountMinor: number,
    reason: string,
    actor: AuthUser
  ): Promise<Order | null> {
    return this.change(async () => {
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
      this.changedOrders.add(order);

      this.recordAudit({
        actor,
        action: 'order.refunded',
        entityType: 'order',
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber, amountMinor, reason },
      });

      return order;
    });
  }

  async adminUpdateEnquiryStatus(
    enquiryId: string,
    status: Enquiry['status'],
    actor: AuthUser
  ): Promise<Enquiry | null> {
    return this.change(async () => {
      const enq = this.enquiries.find((e) => e.id === enquiryId);
      if (!enq) return null;
      enq.status = status;
      this.changedEnquiries.add(enq);
      this.recordAudit({
        actor,
        action: 'enquiry.status_changed',
        entityType: 'enquiry',
        entityId: enq.id,
        metadata: { referenceCode: enq.referenceCode, status },
      });
      return enq;
    });
  }

  /**
   * Explicit Admin-only Sandbox Test Configuration.
   * Allows authorized staff to test end-to-end Cart, Destination Checks, Stripe,
   * and Bank Transfer checkout flows using clearly flagged sandbox test pricing without
   * inventing real commercial prices by default.
   */
  async enableSandboxCheckoutTest(actor: AuthUser): Promise<void> {
    return this.change(async () => {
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

      this.recordAudit({
        actor,
        action: 'sandbox.checkout_test_enabled',
        entityType: 'system',
        entityId: 'sandbox-pricing',
        metadata: { note: 'Enabled temporary sandbox test pricing on 4 variants for GB/IE verification.' },
      });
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

  private recordAudit(input: {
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
    this.newAuditEvents.push(event);

  }
}

export const storeService = new StoreService();
