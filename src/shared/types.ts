export type UserRole = 'customer' | 'staff' | 'admin';

export type CustomerType =
  | 'nhs_trust'
  | 'private_hospital'
  | 'clinic_practice'
  | 'dental_surgery'
  | 'podiatry_clinic'
  | 'veterinary'
  | 'distributor'
  | 'other_unconfirmed';

export type PricingMode = 'quote_required' | 'fixed_price';
export type ImageApprovalStatus = 'needed' | 'pending_review' | 'approved' | 'archived';
export type InstrumentUsageType = 'single_use' | 'reusable' | 'pack' | 'equipment' | 'unconfirmed';

export type OrderStatus =
  | 'draft'
  | 'awaiting_payment'
  | 'paid'
  | 'processing'
  | 'dispatched'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded'
  | 'disputed';

export type PaymentStatus =
  | 'pending'
  | 'requires_action'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded'
  | 'disputed';

export type PaymentProvider = 'stripe' | 'paypal' | 'bank_transfer';

export type AvailabilityStatus =
  | 'in_stock'
  | 'low_stock'
  | 'made_to_order'
  | 'out_of_stock'
  | 'confirm_on_enquiry';

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  verifiedSourceNote: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  variantId: string | null;
  assetCode: string;
  url: string | null;
  altText: string;
  caption: string | null;
  approvalStatus: ImageApprovalStatus;
  attributionRecord: string | null;
  requiredShotNotes: string;
  isPrimary: boolean;
}

export interface ProductDocument {
  id: string;
  productId: string;
  title: string;
  documentType: 'ifu' | 'specification_sheet' | 'declaration' | 'sterilisation_guide' | 'other';
  isPublic: boolean;
  approvalStatus: 'pending_business_upload' | 'approved' | 'superseded';
  version: string | null;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  label: string;
  dimensions: string | null;
  packSize: string | null;
  /** Integer minor units (e.g., 1450 = £14.50). Null when business has not yet confirmed online price. */
  priceMinor: number | null;
  currencyCode: string;
  taxCode: string;
  weightGrams: number | null;
  quantityAvailable: number;
  availabilityStatus: AvailabilityStatus;
  isActive: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  instrumentUsageType: InstrumentUsageType;
  pricingMode: PricingMode;
  onlineSaleEnabled: boolean;
  allowedCustomerTypes: CustomerType[];
  allowedCountries: string[];
  restrictedCountries: string[];
  requiresAccountApproval: boolean;
  nhsFrameworkRef: string | null;
  verificationStatus: 'pending_business_confirmation' | 'verified_by_business';
  specs: Record<string, string>;
  variants: ProductVariant[];
  images: ProductImage[];
  documents: ProductDocument[];
  isActive: boolean;
}

export interface ShippingZone {
  countryCode: string;
  countryName: string;
  region: string;
  onlineCheckoutEnabled: boolean;
  quoteEnquiryEnabled: boolean;
  currencyCode: string;
  baseShippingMinor: number;
  freeShippingThresholdMinor: number | null;
  vatRateBps: number;
  estimatedDeliveryText: string;
  taxAndDutiesNotice: string;
  restrictionsNote: string | null;
}

export interface BasketItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  mode: 'order' | 'quote';
  unitPriceMinor: number | null;
  currencyCode: string;
  assetCode: string;
  imageUrl: string | null;
}

export interface AddressInput {
  recipientName: string;
  organizationName?: string;
  line1: string;
  line2?: string;
  city: string;
  countyState?: string;
  postalCode: string;
  countryCode: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  skuSnapshot: string;
  productNameSnapshot: string;
  variantLabelSnapshot: string;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
  currencyCode: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: PaymentProvider;
  providerReference: string;
  providerCheckoutId: string | null;
  status: PaymentStatus;
  amountMinor: number;
  currencyCode: string;
  refundedMinor: number;
  failureReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerEmail: string;
  customerName: string;
  organizationName: string | null;
  customerType: CustomerType;
  destinationCountry: string;
  shippingAddress: AddressInput;
  billingAddress: AddressInput;
  currencyCode: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  status: OrderStatus;
  paymentProvider: PaymentProvider | null;
  purchaseOrderNumber: string | null;
  notes: string | null;
  items: OrderItem[];
  payment: PaymentRecord | null;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id: string;
  referenceCode: string;
  userId: string | null;
  enquiryType: 'quote' | 'general' | 'b2b_account' | 'international_shipping' | 'regulatory_docs';
  contactName: string;
  organizationName: string | null;
  email: string;
  phone: string | null;
  countryCode: string | null;
  customerType: CustomerType;
  message: string;
  requestedItems: Array<{
    sku: string;
    productName: string;
    variantLabel: string;
    quantity: number;
  }>;
  status: 'new' | 'in_review' | 'quoted' | 'closed';
  createdAt: string;
}

export interface CmsPage {
  slug: string;
  title: string;
  contentMarkdown: string;
  approvalStatus: 'draft_pending_legal_review' | 'approved_by_business';
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: UserRole | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface PublicRuntimeConfig {
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  supabaseConfigured: boolean;
  stripeConfigured: boolean;
  paypalConfigured: boolean;
  paypalClientId: string | null;
  paypalEnv: 'sandbox' | 'live';
  bankTransferEnabled: boolean;
  adminSetupRequired: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  organizationName: string;
  customerType: CustomerType;
  role: UserRole;
  authMode: 'supabase' | 'preview_session';
}

export interface PublicOrderTracking {
  orderNumber: string;
  status: OrderStatus;
  destinationCountry: string;
  destinationCity: string;
  organizationName: string | null;
  currencyCode: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  paymentProvider: PaymentProvider | null;
  paymentStatus: PaymentStatus | null;
  purchaseOrderNumber: string | null;
  items: Array<{
    skuSnapshot: string;
    productNameSnapshot: string;
    variantLabelSnapshot: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

