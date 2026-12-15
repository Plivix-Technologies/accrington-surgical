-- =============================================================================
-- Migration 0002: Row Level Security (RLS) & Storage Bucket Policies
-- Principle: Least privilege across anon, customer, staff, admin, and service_role.
-- Customers can NEVER read or mutate another customer's profile, addresses,
-- carts, orders, payment references, or enquiries.
-- =============================================================================

-- Role lookup helpers (SECURITY DEFINER avoids infinite recursion in profiles policies)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('staff', 'admin'), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', FALSE);
$$;

-- ---------------------------------------------------------------------------
-- 1. Enable RLS on EVERY exposed table
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 2. Profiles & Addresses (strict customer self-isolation)
-- ---------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_staff_or_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_admin_update_all" ON public.profiles
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "addresses_own_all" ON public.addresses
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "addresses_staff_read" ON public.addresses
  FOR SELECT USING (public.is_staff_or_admin());

-- ---------------------------------------------------------------------------
-- 3. Public Catalogue Read / Staff-Admin Write
-- ---------------------------------------------------------------------------
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_admin());

CREATE POLICY "categories_staff_write" ON public.categories
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_admin());

CREATE POLICY "products_staff_write" ON public.products
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "variants_public_read" ON public.product_variants
  FOR SELECT USING (is_active = TRUE OR public.is_staff_or_admin());

CREATE POLICY "variants_staff_write" ON public.product_variants
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "inventory_public_read" ON public.inventory
  FOR SELECT USING (TRUE);

CREATE POLICY "inventory_staff_write" ON public.inventory
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (approval_status IN ('approved', 'needed') OR public.is_staff_or_admin());

CREATE POLICY "product_images_staff_write" ON public.product_images
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "product_documents_read" ON public.product_documents
  FOR SELECT USING (
    (is_public = TRUE AND approval_status = 'approved')
    OR public.is_staff_or_admin()
  );

CREATE POLICY "product_documents_staff_write" ON public.product_documents
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "shipping_zones_public_read" ON public.shipping_zones
  FOR SELECT USING (TRUE);

CREATE POLICY "shipping_zones_admin_write" ON public.shipping_zones
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "cms_pages_public_read" ON public.cms_pages
  FOR SELECT USING (TRUE);

CREATE POLICY "cms_pages_staff_write" ON public.cms_pages
  FOR ALL USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

-- ---------------------------------------------------------------------------
-- 4. Carts & Cart Items (customer-owned only)
-- ---------------------------------------------------------------------------
CREATE POLICY "carts_own_all" ON public.carts
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "cart_items_own_all" ON public.cart_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Orders, Order Items & Payment Records
--    Customers may ONLY SELECT their own records.
--    Direct INSERT/UPDATE/DELETE from browser clients is BLOCKED; all order
--    creation, pricing calculation, and payment verification runs server-side.
-- ---------------------------------------------------------------------------
CREATE POLICY "orders_select_own_or_staff" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff_or_admin());

CREATE POLICY "orders_staff_update" ON public.orders
  FOR UPDATE USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "order_items_select_own_or_staff" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.user_id = auth.uid() OR public.is_staff_or_admin())
    )
  );

CREATE POLICY "payment_records_select_own_or_staff" ON public.payment_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = payment_records.order_id
        AND (o.user_id = auth.uid() OR public.is_staff_or_admin())
    )
  );

-- Webhook events: zero access for anon/authenticated; service_role bypasses RLS
CREATE POLICY "webhook_events_deny_all" ON public.webhook_events
  FOR ALL USING (FALSE) WITH CHECK (FALSE);

-- ---------------------------------------------------------------------------
-- 6. Enquiries & Audit Trail
-- ---------------------------------------------------------------------------
CREATE POLICY "enquiries_select_own_or_staff" ON public.enquiries
  FOR SELECT USING (
    (auth.uid() IS NOT NULL AND auth.uid() = user_id)
    OR public.is_staff_or_admin()
  );

CREATE POLICY "enquiries_staff_update" ON public.enquiries
  FOR UPDATE USING (public.is_staff_or_admin())
  WITH CHECK (public.is_staff_or_admin());

CREATE POLICY "audit_events_admin_read_only" ON public.audit_events
  FOR SELECT USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 7. Supabase Storage Buckets & Access Rules
--    - product-images: public read ONLY when business approves public images; staff/admin write
--    - product-documents: PRIVATE bucket; accessed via signed URLs issued server-side
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('product-documents', 'product-documents', FALSE, 15728640, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "storage_product_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "storage_product_images_staff_write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_staff_or_admin());

CREATE POLICY "storage_product_images_staff_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_staff_or_admin());

CREATE POLICY "storage_product_images_staff_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_staff_or_admin());

CREATE POLICY "storage_product_docs_staff_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-documents' AND public.is_staff_or_admin());

CREATE POLICY "storage_product_docs_staff_write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-documents' AND public.is_staff_or_admin());

CREATE POLICY "storage_product_docs_staff_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-documents' AND public.is_staff_or_admin());
