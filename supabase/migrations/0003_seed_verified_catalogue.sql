-- =============================================================================
-- Migration 0003: Verified Accrington Surgical Structure Seed
-- IMPORTANT: Contains ONLY publicly verified categories/product references from
-- accringtonsurgical.co.uk. Zero fabricated prices, zero fake claims, and all
-- unconfirmed product images marked approval_status = 'needed'.
-- =============================================================================

-- Verified Categories
INSERT INTO public.categories (slug, name, description, sort_order, verified_source_note) VALUES
  ('procedure-packs', 'Procedure Packs', 'Pre-assembled single-use clinical procedure packs supplied by Accrington Surgical.', 1, 'Verified on accringtonsurgical.co.uk'),
  ('trays-sterilisation', 'Trays & Sterilisation Equipment', 'Stainless steel instrument trays, mesh lids, perforated sterilisation trays, scope trays, and DIN baskets.', 2, 'Verified on accringtonsurgical.co.uk'),
  ('cardiovascular', 'Cardiovascular Instruments', 'Cardiovascular surgical instruments including clamps, forceps, dilators, retractors, rib spreaders, and scissors.', 3, 'Verified on accringtonsurgical.co.uk'),
  ('dental', 'Dental Instruments', 'Dental instruments including forceps, elevators, scalers, curettes, mirrors, probes, and needle holders.', 4, 'Verified on accringtonsurgical.co.uk'),
  ('ent', 'ENT Instruments', 'Ear, nose, and throat instruments including forceps, speculums, curettes, dissectors, elevators, and snares.', 5, 'Verified on accringtonsurgical.co.uk'),
  ('general-surgical', 'General & Specialty Instruments', 'Single-use and reusable surgical instruments including dissecting, hemostatic, and vasectomy forceps, scissors, and clamps.', 6, 'Verified on accringtonsurgical.co.uk')
ON CONFLICT (slug) DO NOTHING;

-- Shipping Zones (online checkout disabled by default until business confirms fulfilment & duties)
INSERT INTO public.shipping_zones (
  country_code, country_name, region, online_checkout_enabled, quote_enquiry_enabled,
  currency_code, base_shipping_minor, vat_rate_bps, estimated_delivery_text, tax_and_duties_notice, restrictions_note
) VALUES
  ('GB', 'United Kingdom', 'UK Domestic', FALSE, TRUE, 'GBP', 0, 2000, 'Delivery lead times to be confirmed by Accrington Surgical prior to online launch.', 'UK VAT treatment to be confirmed per product category by Accrington Surgical.', 'Online checkout awaits final business confirmation of pricing, stock, and courier rates.'),
  ('IE', 'Ireland', 'Europe', FALSE, TRUE, 'EUR', 0, 0, 'International transit estimate confirmed on quotation.', 'Export customs clearance, local VAT, and import duties are the buyer''s responsibility unless otherwise agreed in writing.', 'International sale subject to destination regulatory confirmation.'),
  ('DE', 'Germany', 'Europe', FALSE, TRUE, 'EUR', 0, 0, 'International transit estimate confirmed on quotation.', 'Export customs clearance, local VAT, and import duties confirmed prior to dispatch.', 'Destination eligibility must be approved before enabling online checkout.'),
  ('FR', 'France', 'Europe', FALSE, TRUE, 'EUR', 0, 0, 'International transit estimate confirmed on quotation.', 'Export customs clearance, local VAT, and import duties confirmed prior to dispatch.', 'Destination eligibility must be approved before enabling online checkout.'),
  ('US', 'United States', 'North America', FALSE, TRUE, 'USD', 0, 0, 'International shipping by prior arrangement only.', 'Export compliance and destination market registration must be confirmed before fulfilment.', 'Restricted pending business confirmation of US market eligibility.'),
  ('AE', 'United Arab Emirates', 'Middle East', FALSE, TRUE, 'GBP', 0, 0, 'International shipping by prior arrangement only.', 'Import permits and local customs clearance confirmed prior to dispatch.', 'Restricted pending business confirmation of destination eligibility.'),
  ('AU', 'Australia', 'Asia-Pacific', FALSE, TRUE, 'AUD', 0, 0, 'International shipping by prior arrangement only.', 'Destination regulatory clearance must be confirmed prior to fulfilment.', 'Restricted pending business confirmation of Australian market eligibility.')
ON CONFLICT (country_code) DO NOTHING;

-- Editable Policy Templates (marked draft_pending_legal_review)
INSERT INTO public.cms_pages (slug, title, content_markdown, approval_status) VALUES
  ('privacy', 'Privacy Policy', 'Draft template — pending Accrington Surgical legal review and approval prior to launch. Accrington Surgical Instrument Suppliers Ltd processes customer enquiry, account, and order fulfilment data strictly in accordance with UK GDPR and the Data Protection Act 2018. Payment card credentials are never stored on Accrington Surgical servers.', 'draft_pending_legal_review'),
  ('cookies', 'Cookie Policy', 'Draft template — pending Accrington Surgical legal review and approval prior to launch. Essential cookies are used for basket state, authentication security, and destination preferences. Optional analytics cookies are disabled until explicit consent is configured and approved.', 'draft_pending_legal_review'),
  ('shipping', 'Shipping & Delivery', 'Draft template — pending Accrington Surgical confirmation prior to launch. Orders are dispatched from Unit 6a Petre Court, Clayton Business Park, Accrington, Lancashire, BB5 5JB, United Kingdom. Domestic UK and international shipping destinations, courier services, lead times, and customs/duties terms will be confirmed here before live online sales begin.', 'draft_pending_legal_review'),
  ('returns', 'Returns & Refunds', 'Draft template — pending Accrington Surgical confirmation prior to launch. Because surgical instruments and sterile procedure packs are subject to strict clinical handling and hygiene controls, return eligibility, unopened-seal requirements, and inspection procedures must be approved by Accrington Surgical before online checkout is enabled.', 'draft_pending_legal_review'),
  ('terms', 'Terms of Sale', 'Draft template — pending Accrington Surgical legal review and approval prior to launch. Online orders, formal quotations, NHS Supply Chain ordering, payment terms, title/risk transfer, and international export terms will be populated with business-approved legal text prior to accepting real orders.', 'draft_pending_legal_review')
ON CONFLICT (slug) DO NOTHING;
