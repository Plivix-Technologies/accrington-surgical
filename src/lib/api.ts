import type {
  AddressInput,
  AuditEvent,
  AuthUser,
  Category,
  CmsPage,
  CustomerType,
  Enquiry,
  Order,
  OrderStatus,
  PaymentProvider,
  Product,
  PublicRuntimeConfig,
  ShippingZone,
} from '../shared/types.ts';

async function apiFetch<T>(
  path: string,
  options?: {
    method?: string;
    token?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  }
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options?.token ? { Authorization: `Bearer ${options.token}` } : {}),
    ...(options?.headers || {}),
  };

  const res = await fetch(path, {
    method: options?.method || 'GET',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getPublicConfig: () => apiFetch<PublicRuntimeConfig>('/api/public-config'),

  getCatalogue: (params?: {
    category?: string;
    q?: string;
    usage?: string;
    sort?: string;
    onlineOnly?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.q) qs.set('q', params.q);
    if (params?.usage && params.usage !== 'all') qs.set('usage', params.usage);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.onlineOnly) qs.set('onlineOnly', 'true');
    const query = qs.toString();
    return apiFetch<{
      categories: Category[];
      products: Product[];
      shippingZones: ShippingZone[];
      cmsPages: CmsPage[];
      sandboxPricingActive: boolean;
    }>(`/api/catalogue${query ? `?${query}` : ''}`);
  },

  getProductBySlug: (slug: string) => apiFetch<{ product: Product }>(`/api/products/${encodeURIComponent(slug)}`),

  submitEnquiry: (
    payload: {
      enquiryType: Enquiry['enquiryType'];
      contactName: string;
      organizationName?: string;
      email: string;
      phone?: string;
      countryCode?: string;
      customerType: CustomerType;
      message: string;
      requestedItems?: Enquiry['requestedItems'];
    },
    token?: string | null
  ) => apiFetch<{ enquiry: Enquiry }>('/api/enquiries', { method: 'POST', body: payload, token }),

  registerCustomer: (payload: {
    email: string;
    password: string;
    fullName: string;
    organizationName?: string;
    customerType?: CustomerType;
  }) => apiFetch<{ user: AuthUser; token: string }>('/api/auth/register', { method: 'POST', body: payload }),

  loginCustomer: (payload: { email: string; password: string }) =>
    apiFetch<{ user: AuthUser; token: string }>('/api/auth/login', { method: 'POST', body: payload }),

  claimFirstRunAdmin: (payload: { email: string; password: string }) =>
    apiFetch<{ user: AuthUser; token: string }>('/api/auth/admin/claim', { method: 'POST', body: payload }),

  loginAdmin: (payload: { password: string }) =>
    apiFetch<{ user: AuthUser; token: string }>('/api/auth/admin/login', { method: 'POST', body: payload }),

  getAccountHistory: (token: string) =>
    apiFetch<{ orders: Order[]; enquiries: Enquiry[] }>('/api/account/history', { token }),

  lookupOrder: (payload: { orderNumber: string; customerEmail: string }) =>
    apiFetch<{ tracking: import('../shared/types.ts').PublicOrderTracking }>('/api/orders/lookup', {
      method: 'POST',
      body: payload,
    }),

  quoteCheckout: (payload: {
    items: Array<{ variantId: string; quantity: number }>;
    destinationCountry: string;
    customerType: CustomerType;
  }) =>
    apiFetch<{
      quote: {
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
      };
      availablePaymentMethods: Array<{
        id: PaymentProvider;
        label: string;
        description: string;
        ready: boolean;
        statusNote: string;
      }>;
    }>('/api/checkout/quote', { method: 'POST', body: payload }),

  createCheckoutSession: (
    payload: {
      items: Array<{ variantId: string; quantity: number }>;
      destinationCountry: string;
      customerType: CustomerType;
      customerEmail: string;
      customerName: string;
      organizationName?: string;
      shippingAddress: AddressInput;
      billingAddress: AddressInput;
      paymentProvider: PaymentProvider;
      purchaseOrderNumber?: string;
      notes?: string;
      idempotencyKey: string;
    },
    token?: string | null
  ) =>
    apiFetch<{
      order: Order;
      deduplicated: boolean;
      provider: PaymentProvider;
      redirectUrl?: string;
      paypalOrderId?: string;
      proformaInstructions?: string;
    }>('/api/checkout/session', {
      method: 'POST',
      body: payload,
      token,
      headers: { 'Idempotency-Key': payload.idempotencyKey },
    }),

  adminGetOverview: (token: string) =>
    apiFetch<{
      persistenceMode: 'supabase_configured' | 'preview_memory';
      sandboxPricingActive: boolean;
      envDiagnostics: Array<{ name: string; scope: string; configured: boolean; where: string }>;
      products: Product[];
      shippingZones: ShippingZone[];
      cmsPages: CmsPage[];
      orders: Order[];
      enquiries: Enquiry[];
      imageInventory: Array<{
        id: string;
        productId: string;
        assetCode: string;
        url: string | null;
        altText: string;
        approvalStatus: string;
        attributionRecord: string | null;
        requiredShotNotes: string;
        productName: string;
        productSku: string;
        categoryName: string;
      }>;
      auditEvents: AuditEvent[];
    }>('/api/admin/overview', { token }),

  adminUpdateProduct: (
    productId: string,
    payload: {
      onlineSaleEnabled?: boolean;
      pricingMode?: 'quote_required' | 'fixed_price';
      allowedCountries?: string[];
      verificationStatus?: 'pending_business_confirmation' | 'verified_by_business';
      variantUpdates?: Array<{
        variantId: string;
        priceMinor?: number | null;
        quantityAvailable?: number;
        availabilityStatus?: Product['variants'][number]['availabilityStatus'];
      }>;
    },
    token: string
  ) => apiFetch<{ product: Product }>(`/api/admin/products/${encodeURIComponent(productId)}`, { method: 'PATCH', body: payload, token }),

  adminUpdateProductImage: (
    productId: string,
    payload: {
      imageId?: string;
      url: string | null;
      altText: string;
      approvalStatus: 'needed' | 'pending_review' | 'approved' | 'archived';
      attributionRecord?: string | null;
    },
    token: string
  ) => apiFetch<{ product: Product }>(`/api/admin/products/${encodeURIComponent(productId)}/images`, { method: 'POST', body: payload, token }),

  adminUpdateShippingZone: (
    countryCode: string,
    payload: Partial<ShippingZone>,
    token: string
  ) =>
    apiFetch<{ shippingZone: ShippingZone }>(
      `/api/admin/shipping-zones/${encodeURIComponent(countryCode)}`,
      { method: 'PATCH', body: payload, token }
    ),

  adminUpdateCmsPage: (
    slug: string,
    payload: { title?: string; contentMarkdown: string; approvalStatus: CmsPage['approvalStatus'] },
    token: string
  ) => apiFetch<{ cmsPage: CmsPage }>(`/api/admin/cms/${encodeURIComponent(slug)}`, { method: 'PATCH', body: payload, token }),

  adminUpdateOrderStatus: (orderId: string, status: OrderStatus, token: string) =>
    apiFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    }),

  adminRefundOrder: (orderId: string, payload: { amountMinor: number; reason: string }, token: string) =>
    apiFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(orderId)}/refund`, {
      method: 'POST',
      body: payload,
      token,
    }),

  adminUpdateEnquiryStatus: (enquiryId: string, status: Enquiry['status'], token: string) =>
    apiFetch<{ enquiry: Enquiry }>(`/api/admin/enquiries/${encodeURIComponent(enquiryId)}`, {
      method: 'PATCH',
      body: { status },
      token,
    }),

  adminEnableSandboxCheckout: (token: string) =>
    apiFetch<{ enabled: boolean; note: string }>('/api/admin/sandbox/enable-test-checkout', {
      method: 'POST',
      token,
    }),
};
