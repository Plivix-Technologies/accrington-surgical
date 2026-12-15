-- =============================================================================
-- Migration 0001: Initial Relational Schema for Accrington Surgical Ecommerce
-- Target: Supabase PostgreSQL 15+
-- Money rule: All monetary values stored as BIGINT minor units + CHAR(3) ISO currency.
--             Floating-point numeric types are prohibited for monetary amounts.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Domain Enums
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('customer', 'staff', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.customer_type AS ENUM (
    'nhs_trust',
    'private_hospital',
    'clinic_practice',
    'dental_surgery',
    'podiatry_clinic',
    'veterinary',
    'distributor',
    'other_unconfirmed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.pricing_mode AS ENUM ('quote_required', 'fixed_price');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.image_approval_status AS ENUM ('needed', 'pending_review', 'approved', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM (
    'draft',
    'awaiting_payment',
    'paid',
    'processing',
    'dispatched',
    'delivered',
    'cancelled',
    'refunded',
    'partially_refunded',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'pending',
    'requires_action',
    'succeeded',
    'failed',
    'cancelled',
    'refunded',
    'partially_refunded',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_provider AS ENUM ('stripe', 'paypal', 'bank_transfer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- 2. Customers & Profiles (linked to Supabase auth.users)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  organization_name TEXT,
  customer_type public.customer_type NOT NULL DEFAULT 'other_unconfirmed',
  phone TEXT,
  role public.user_role NOT NULL DEFAULT 'customer',
  account_verified BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_enrolled_at TIMESTAMPTZ,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  data_retention_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(lower(email));

CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Primary',
  recipient_name TEXT NOT NULL,
  organization_name TEXT,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  county_state TEXT,
  postal_code TEXT NOT NULL,
  country_code CHAR(2) NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  is_default_shipping BOOLEAN NOT NULL DEFAULT FALSE,
  is_default_billing BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_addresses_user ON public.addresses(user_id);

-- ---------------------------------------------------------------------------
-- 3. Product Catalogue, Variants, Images, Documents & Inventory
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  verified_source_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL DEFAULT '',
  instrument_usage_type TEXT NOT NULL DEFAULT 'unconfirmed'
    CHECK (instrument_usage_type IN ('single_use', 'reusable', 'pack', 'equipment', 'unconfirmed')),
  pricing_mode public.pricing_mode NOT NULL DEFAULT 'quote_required',
  online_sale_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  allowed_customer_types TEXT[] NOT NULL DEFAULT ARRAY['nhs_trust','private_hospital','clinic_practice','dental_surgery','podiatry_clinic','veterinary'],
  allowed_countries CHAR(2)[] NOT NULL DEFAULT ARRAY['GB'],
  restricted_countries CHAR(2)[] NOT NULL DEFAULT ARRAY[]::CHAR(2)[],
  requires_account_approval BOOLEAN NOT NULL DEFAULT FALSE,
  nhs_framework_ref TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_business_confirmation'
    CHECK (verification_status IN ('pending_business_confirmation', 'verified_by_business')),
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  dimensions TEXT,
  pack_size TEXT,
  -- Integer minor units (e.g., 1450 = £14.50 GBP). NULL when price is pending confirmation.
  price_minor BIGINT CHECK (price_minor IS NULL OR price_minor >= 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'GBP' CHECK (currency_code ~ '^[A-Z]{3}$'),
  tax_code TEXT NOT NULL DEFAULT 'uk_standard_tbc',
  weight_grams INTEGER CHECK (weight_grams IS NULL OR weight_grams >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);

CREATE TABLE IF NOT EXISTS public.inventory (
  variant_id UUID PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity_available INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  quantity_reserved INTEGER NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  reorder_threshold INTEGER NOT NULL DEFAULT 0 CHECK (reorder_threshold >= 0),
  track_inventory BOOLEAN NOT NULL DEFAULT TRUE,
  availability_status TEXT NOT NULL DEFAULT 'confirm_on_enquiry'
    CHECK (availability_status IN ('in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'confirm_on_enquiry')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  asset_code TEXT NOT NULL UNIQUE,
  storage_bucket TEXT NOT NULL DEFAULT 'product-images',
  storage_path TEXT,
  alt_text TEXT NOT NULL,
  caption TEXT,
  approval_status public.image_approval_status NOT NULL DEFAULT 'needed',
  attribution_record TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id);

CREATE TABLE IF NOT EXISTS public.product_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('ifu', 'specification_sheet', 'declaration', 'sterilisation_guide', 'other')),
  storage_bucket TEXT NOT NULL DEFAULT 'product-documents',
  storage_path TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  approval_status TEXT NOT NULL DEFAULT 'pending_business_upload'
    CHECK (approval_status IN ('pending_business_upload', 'approved', 'superseded')),
  version TEXT,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 4. Shipping Destinations & Checkout Rules
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code CHAR(2) NOT NULL UNIQUE CHECK (country_code ~ '^[A-Z]{2}$'),
  country_name TEXT NOT NULL,
  region TEXT NOT NULL,
  online_checkout_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  quote_enquiry_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  currency_code CHAR(3) NOT NULL DEFAULT 'GBP' CHECK (currency_code ~ '^[A-Z]{3}$'),
  base_shipping_minor BIGINT NOT NULL DEFAULT 0 CHECK (base_shipping_minor >= 0),
  free_shipping_threshold_minor BIGINT CHECK (free_shipping_threshold_minor IS NULL OR free_shipping_threshold_minor >= 0),
  vat_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (vat_rate_bps >= 0 AND vat_rate_bps <= 5000),
  estimated_delivery_text TEXT NOT NULL DEFAULT 'To be confirmed prior to dispatch',
  tax_and_duties_notice TEXT NOT NULL DEFAULT 'Applicable VAT, import duties, and customs handling confirmed prior to dispatch.',
  restrictions_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 5. Carts, Orders, Order Items & Payment References
--    CRITICAL: No raw card numbers, PANs, CVVs, or payment secrets stored here.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  currency_code CHAR(3) NOT NULL DEFAULT 'GBP' CHECK (currency_code ~ '^[A-Z]{3}$'),
  destination_country CHAR(2) NOT NULL DEFAULT 'GB' CHECK (destination_country ~ '^[A-Z]{2}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_carts_user ON public.carts(user_id);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 10000),
  item_mode TEXT NOT NULL DEFAULT 'quote' CHECK (item_mode IN ('order', 'quote')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(cart_id, variant_id)
);

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  organization_name TEXT,
  customer_type public.customer_type NOT NULL DEFAULT 'other_unconfirmed',
  destination_country CHAR(2) NOT NULL CHECK (destination_country ~ '^[A-Z]{2}$'),
  shipping_address JSONB NOT NULL,
  billing_address JSONB NOT NULL,
  currency_code CHAR(3) NOT NULL DEFAULT 'GBP' CHECK (currency_code ~ '^[A-Z]{3}$'),
  subtotal_minor BIGINT NOT NULL CHECK (subtotal_minor >= 0),
  shipping_minor BIGINT NOT NULL CHECK (shipping_minor >= 0),
  tax_minor BIGINT NOT NULL CHECK (tax_minor >= 0),
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  status public.order_status NOT NULL DEFAULT 'awaiting_payment',
  payment_provider public.payment_provider,
  purchase_order_number TEXT,
  idempotency_key TEXT UNIQUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at DESC);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  sku_snapshot TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  variant_label_snapshot TEXT NOT NULL,
  unit_price_minor BIGINT NOT NULL CHECK (unit_price_minor >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_minor BIGINT NOT NULL CHECK (line_total_minor >= 0),
  currency_code CHAR(3) NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$')
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

CREATE TABLE IF NOT EXISTS public.payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider public.payment_provider NOT NULL,
  provider_reference TEXT NOT NULL,
  provider_checkout_id TEXT,
  status public.payment_status NOT NULL DEFAULT 'pending',
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  currency_code CHAR(3) NOT NULL CHECK (currency_code ~ '^[A-Z]{3}$'),
  refunded_minor BIGINT NOT NULL DEFAULT 0 CHECK (refunded_minor >= 0),
  failure_reason TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider, provider_reference)
);

CREATE INDEX IF NOT EXISTS idx_payment_records_order ON public.payment_records(order_id);

CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider public.payment_provider NOT NULL,
  provider_event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processed' CHECK (status IN ('processed', 'ignored', 'failed')),
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider, provider_event_id)
);

-- ---------------------------------------------------------------------------
-- 6. Enquiries / Quote Requests, Editable Policy Pages & Audit Trail
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  enquiry_type TEXT NOT NULL DEFAULT 'quote'
    CHECK (enquiry_type IN ('quote', 'general', 'b2b_account', 'international_shipping', 'regulatory_docs')),
  contact_name TEXT NOT NULL,
  organization_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  country_code CHAR(2) CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
  customer_type public.customer_type NOT NULL DEFAULT 'other_unconfirmed',
  message TEXT NOT NULL,
  requested_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'quoted', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_user ON public.enquiries(user_id);

CREATE TABLE IF NOT EXISTS public.cms_pages (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'draft_pending_legal_review'
    CHECK (approval_status IN ('draft_pending_legal_review', 'approved_by_business')),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role public.user_role,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_events_created ON public.audit_events(created_at DESC);

-- ---------------------------------------------------------------------------
-- 7. Triggers & Transactional Stock Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- Prevent customers from self-escalating their own role on profile updates
CREATE OR REPLACE FUNCTION public.guard_profile_role_escalation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'
    ) THEN
      RAISE EXCEPTION 'Only administrators may modify user roles';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_escalation();

-- Automatically provision profile row when a Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Atomic stock reservation (service-role / server-side only)
CREATE OR REPLACE FUNCTION public.reserve_variant_stock(p_variant_id UUID, p_qty INTEGER)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row public.inventory%ROWTYPE;
BEGIN
  IF p_qty <= 0 THEN
    RAISE EXCEPTION 'Quantity must be positive';
  END IF;

  SELECT * INTO v_row FROM public.inventory WHERE variant_id = p_variant_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF NOT v_row.track_inventory THEN
    RETURN TRUE;
  END IF;

  IF v_row.quantity_available < p_qty THEN
    RETURN FALSE;
  END IF;

  UPDATE public.inventory
  SET
    quantity_available = quantity_available - p_qty,
    quantity_reserved = quantity_reserved + p_qty,
    updated_at = NOW()
  WHERE variant_id = p_variant_id;

  RETURN TRUE;
END;
$$;

-- Atomic stock release (service-role / server-side only)
CREATE OR REPLACE FUNCTION public.release_variant_stock(p_variant_id UUID, p_qty INTEGER)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.inventory
  SET
    quantity_available = quantity_available + GREATEST(p_qty, 0),
    quantity_reserved = GREATEST(quantity_reserved - GREATEST(p_qty, 0), 0),
    updated_at = NOW()
  WHERE variant_id = p_variant_id AND track_inventory = TRUE;
END;
$$;

-- Restrict direct public execution of stock functions to service_role only
REVOKE ALL ON FUNCTION public.reserve_variant_stock(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_variant_stock(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_variant_stock(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_variant_stock(UUID, INTEGER) TO service_role;
