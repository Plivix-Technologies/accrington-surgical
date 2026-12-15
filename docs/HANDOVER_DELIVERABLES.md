# Accrington Surgical — Architecture, Handover & Launch Documentation

## 1. Proposed Sitemap & Customer Journey

### Public Storefront Sitemap
- **Home (`/`)**: Concise clinical hero, verified categories, selected verified listings, company services overview, UK contact & NHS ordering info.
- **Verified Catalogue & Category Views**: Procedure Packs, Trays & Sterilisation Equipment, Cardiovascular Instruments, Dental Instruments, ENT Instruments, General & Specialty Instruments — with keyword/SKU search, usage-type filters, online-orderable filter, sorting, and live destination indicator.
- **Product Detail Pages (PDP)**: Contiguous specification, variant selector, dimensions/pack size, live destination eligibility check, approved documentation panel, and honest `"Add to Order Basket"` vs. `"Add to Quotation Basket"` CTA.
- **Basket Drawer & International Checkout**: Separates confirmed online-priced items from quotation-basket items; server-recalculated subtotal, delivery, VAT/tax, exact charge currency, customs/duties disclosure, and hosted payment selection (Stripe, PayPal, B2B Bank Transfer Proforma).
- **Direct Contact & Quotation Enquiry**: Verified Lancashire UK office details + structured quote/export/B2B enquiry form with attached basket items.
- **FAQ & Editable Legal/Policy Pages**: Shipping & International Delivery, Returns & Refunds, Privacy Policy, Cookie Policy, Terms of Sale (all editable in Admin and explicitly flagged until legal sign-off).
- **Optional Customer Account**: Sign-in/registration, isolated Order History, and Quotation Enquiry History.
- **Authenticated Admin & Operations Console**: Role-protected management of products, minor-unit pricing, stock, image inventory, shipping zones, orders, refunds, enquiries, policy CMS, and audit trail.

---

## 2. Visual Design Direction & Responsive Layouts
- **Palette**: Clinical deep navy (`#0B2A52`, `#0E3B75`), sterile white (`#FFFFFF`), cool neutral canvas (`#F6F8FB`), hairline borders (`#DCE4EF`), graphite prose (`#182433`).
- **Typography**: `Plus Jakarta Sans` (display/headings), `Public Sans` (body prose), `IBM Plex Mono` (`tabular-nums` for SKUs, dimensions, and monetary figures).
- **Accessibility**: WCAG AA contrast, visible keyboard focus rings, responsive mobile-first layouts across phone, tablet, and 1440px desktop, descriptive labels, and `prefers-reduced-motion` support.
- **Imagery Discipline**: Zero stock photos or AI-generated surgical instruments. Every unphotographed SKU renders an explicit `IMG-*` placeholder frame until a genuine business-approved photograph is uploaded and approved.

---

## 3. Platform & Payment Provider Options (UK Merchant Tradeoffs)

| Provider / Method | Strengths for UK Clinical Supplier | Tradeoffs & Considerations |
| --- | --- | --- |
| **Stripe Hosted Checkout** (Cards, Apple Pay, Google Pay, EU local methods e.g. SEPA/iDEAL/Bancontact) | Fastest UK merchant onboarding, PCI SAQ-A via hosted checkout, strong multi-currency support (`GBP`, `EUR`, `USD`, `AUD`), robust signed webhooks & refund APIs. | Standard UK/international card + FX conversion fees; medical-device merchant underwriting review required before live activation. |
| **PayPal Orders v2** | Recognized globally by clinics and international buyers; server-side capture & webhook verification supported. | Higher cross-border FX/transaction fees; dispute/chargeback workflow requires clear dispatch proof. |
| **B2B Bank Transfer / Proforma Invoice** | Essential for UK NHS Trusts, private hospital groups, and larger international B2B trade orders with PO numbers; zero card percentage fee. | Manual reconciliation until accounting/bank-feed integration (e.g. Xero/Sage) is approved. |

---

## 4. Security & Personal-Data Handling Approach
- **Zero Card Storage**: Raw card numbers and CVVs never touch Accrington Surgical servers or Supabase. Only minimum provider references (`provider_reference`, `provider_checkout_id`, status, minor-unit amounts) are stored.
- **Server-Authoritative Commerce**: Browser-supplied prices, VAT, shipping, roles, and payment statuses are ignored. `/api/checkout/quote` and `/api/checkout/session` recalculate all integer minor-unit figures server-side.
- **Idempotency**: Both checkout creation (`Idempotency-Key`) and Stripe/PayPal webhook processing (`webhook_events` unique `(provider, provider_event_id)`) deduplicate retries so orders and stock decrements are never duplicated.
- **Supabase Row Level Security (RLS)**: Enabled on all 18 tables (`supabase/migrations/0002_rls_and_storage.sql`). Customers can only access their own `profiles`, `addresses`, `carts`, `orders`, `order_items`, `payment_records`, and `enquiries`. A `BEFORE UPDATE` trigger blocks customers from self-escalating `profiles.role`.
- **Storage Isolation**: `product-images` bucket allows public reads only for intended catalogue imagery and restricts writes to staff/admin; `product-documents` bucket is private and requires server-issued signed URLs or staff access.
- **Abuse Controls**: `helmet` headers, `zod` input validation, `express-rate-limit` on auth, checkout, and enquiry routes, in-memory Bearer auth tokens (not stored in `localStorage`), and immutable `audit_events` for admin actions.

---

## 5. Image Inventory (Genuine Photographs Sourced from accringtonsurgical.co.uk)

| Asset Code | Product / Usage | Current Status | Local Asset Path & Verified Source |
| --- | --- | --- | --- |
| `BRAND-LOGO` | Official Accrington Surgical Logo | **Approved (Website Asset)** | `/src/assets/images/accrington/logo-blue.png` |
| `HERO-TRAY` | Hero Showcase — TC Needle Holder, Scissors & Mesh Tray | **Approved (Website Asset)** | `/src/assets/images/accrington/hero-instruments.jpg` |
| `AS-00734` | AS-00734 Tungsten Carbide Operating Scissors | **Approved (Website Asset)** | `/src/assets/images/accrington/as-00734.jpg` |
| `AS-TC-SET-03` | Tungsten Carbide Needle Holder & Dissecting Scissors Trio | **Approved (Website Asset)** | `/src/assets/images/accrington/tray-instruments-3.jpg` |
| `AS-TRAY-250` | Perforated Stainless Steel Instrument Sterilisation Tray | **Approved (Website Asset)** | `/src/assets/images/accrington/tray-instruments-2.jpg` |
| `PCT-0140` | PCT-0140 Heavy-Duty Podiatry Nail Nipper | **Approved (Website Asset)** | `/src/assets/images/accrington/podiatry.png` |
| `AD-0018` | AD-0018 Dental Extraction Forceps — Fig. 18 | **Approved (Website Asset)** | `/src/assets/images/accrington/dental-fig18.png` |
| `AS-EL-210` | Insulated Bipolar Coagulation Forceps with Twin-Pin Lead | **Approved (Website Asset)** | `/src/assets/images/accrington/electro-instrument.png` |
| `AS-OPH-402` | Anodised Titanium Micro-Surgical & Ophthalmic Forceps | **Approved (Website Asset)** | `/src/assets/images/accrington/surgical-instrument-a.png` |
| `SU-0809` | SU-0809 Single-Use Angled Vannas Micro Spring Scissors | **Approved (Website Asset)** | `/src/assets/images/accrington/surgical-0809.jpg` |
| `AS-ENT-4467/4468/4451` | Aufricht Straight, Curved & Angular ENT Scissors | **Approved (Website Asset)** | `/src/assets/images/accrington/aufricht-scissors.jpg`, `aufricht-curved.jpg`, `angular-scissors.jpg` |
| `AS-ENT-520` | ENT Nasal Polypus Snare with Detachable Wire Loop | **Approved (Website Asset)** | `/src/assets/images/accrington/dental-range.jpg` |
| `SU-PACK-POD-01` | Accrington Sterile Podiatry Procedure Pack & Cleanroom/ETO | **Approved (Website Asset)** | `/src/assets/images/accrington/sterilisation-unit.jpg`, `sterile-packs-web.jpg`, `hero-slider.jpg` |

*Note: All product & facility photography above is sourced directly from `https://www.accringtonsurgical.co.uk/` with zero AI-generated instruments or unrelated stock images. Additional per-SKU pack flat-lays and PDF IFUs can be uploaded directly via the Admin Console before live payment activation.*

---

## 6. Environment Variables (Public vs. Secret)

| Variable Name | Scope | Where to Configure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Public** | Hosting / AI Studio Secrets (safe for browser Supabase SDK) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Public** | Hosting / AI Studio Secrets (safe for browser under RLS) |
| `SUPABASE_SECRET_KEY` | **Secret (Server-Only)** | Server-only secret store — NEVER expose to browser or `NEXT_PUBLIC_` |
| `STRIPE_SECRET_KEY` | **Secret (Server-Only)** | Server-only secret store (`sk_test_...` until launch approval) |
| `STRIPE_WEBHOOK_SECRET` | **Secret (Server-Only)** | Server-only secret store (`whsec_...` for `/api/webhooks/stripe`) |
| `PAYPAL_CLIENT_ID` | Public & Server | Server/client environment (Sandbox Client ID until launch approval) |
| `PAYPAL_CLIENT_SECRET` | **Secret (Server-Only)** | Server-only secret store (Sandbox secret until launch approval) |
| `PAYPAL_WEBHOOK_ID` | **Secret (Server-Only)** | Server-only secret store for `/api/webhooks/paypal` verification |
| `APP_URL` | Public / Server | Production/staging HTTPS origin for hosted checkout return URLs |

---

## 7. Business Decisions & Approvals Required Before Accepting Real Orders
1. **Approved Product Catalogue**: Final SKU list, exact descriptions, pack sizes, single-use vs. reusable classifications, minor-unit prices, and VAT treatment per SKU.
2. **Customer Eligibility**: Confirm which products are restricted to verified NHS Trusts/clinicians vs. open B2B or consumer buyers.
3. **Destination & Export Rules**: Confirm approved countries for online shipping, courier rates, free-delivery thresholds, Incoterms/customs duties, and destination medical-device regulatory obligations (UKCA / EU MDR / US FDA / TGA).
4. **Genuine Photography & Licensing**: Supply verified studio photos for every active SKU and variant plus written ownership/licensing confirmation.
5. **Approved Documentation**: Upload official IFUs, sterilisation guides, and conformity documents to the private `product-documents` bucket.
6. **Legal Policy Sign-Off**: Review and approve Privacy Policy, Cookie Policy, Shipping Policy, Returns Policy, and Terms of Sale with UK legal advisers.
7. **Payment & Accounting Setup**: Complete Stripe UK and/or PayPal merchant onboarding, test live-like sandbox webhooks, confirm official B2B bank transfer remittance instructions, and confirm accounting/ERP sync (e.g. Xero/Sage).
8. **Operations & Security Readiness**: Apply Supabase migrations (`0001`–`0003`), enable Supabase automated daily backups & Point-in-Time Recovery (PITR), enforce MFA for all staff/admin accounts, set up separate dev/staging/production Supabase projects, run `npm run test:security` against live Supabase, and verify rollback/restore drills.
