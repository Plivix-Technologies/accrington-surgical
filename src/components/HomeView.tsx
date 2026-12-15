import { ArrowRight, Globe2, PackageCheck, PhoneCall, ShieldCheck, Truck } from 'lucide-react';
import {
  ACCRINGTON_BRAND_ASSETS,
  CATEGORY_THUMBNAILS,
  VERIFIED_COMPANY_INFO,
} from '../shared/verifiedCatalogue.ts';
import type { DisplayCurrency } from '../shared/money.ts';
import type { Category, Product, ShippingZone } from '../shared/types.ts';
import type { AppView } from './Header.tsx';
import { ProductCard } from './ProductCard.tsx';

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  shippingZones: ShippingZone[];
  displayCurrency: DisplayCurrency;
  wishlistIds: string[];
  compareIds: string[];
  recentlyViewedSlugs: string[];
  onNavigate: (view: AppView) => void;
  onBuyNow: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
  onToggleCompare: (productId: string) => void;
}

export function HomeView({
  categories,
  products,
  shippingZones,
  displayCurrency,
  wishlistIds,
  compareIds,
  recentlyViewedSlugs,
  onNavigate,
  onBuyNow,
  onToggleSave,
  onQuickView,
  onToggleCompare,
}: HomeViewProps) {
  const featuredProducts = products.slice(0, 8);
  const recentlyViewedProducts = recentlyViewedSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);
  const enabledOnlineCount = shippingZones.filter((z) => z.onlineCheckoutEnabled).length;

  return (
    <div>
      {/* 1. Architectural Clinical Royal Navy Hero with Genuine Instrument Photography */}
      <section className="relative bg-gradient-to-br from-[#061830] via-[#0B2A52] to-[#12407E] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 sm:space-y-6">
              <p className="font-mono text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#93B9E8]">
                Accrington, Lancashire · United Kingdom
              </p>
              <h1 className="font-display text-2xl sm:text-4xl lg:text-[46px] font-bold tracking-tight leading-[1.12] text-white">
                Precision Surgical Instruments &amp; Sterile Procedure Packs
              </h1>
              <p className="text-sm sm:text-base text-[#D3E2F4] leading-relaxed max-w-[54ch]">
                Supplying theatre-quality reusable stainless steel and titanium instruments,
                single-use sterile clinical packs, and perforated sterilisation trays to NHS Trusts,
                hospitals, dental surgeries, and international clinics.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 sm:py-3.5 rounded-md bg-white text-[#0B2A52] text-sm font-semibold hover:bg-[#EAF1FA] transition-colors shadow-sm"
                >
                  Shop Surgical Instruments
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 sm:py-3.5 rounded-md border border-white/30 bg-white/8 text-white text-sm font-medium hover:bg-white/15 transition-colors"
                >
                  Request Clinical Quote
                </button>
              </div>

              {/* Authentic Accrington Surgical Prefix Reference */}
              <div className="pt-5 border-t border-white/15">
                <p className="text-[11px] uppercase tracking-wider text-[#93B9E8] mb-2">
                  Official Accrington Catalogue Coding
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#D7E5F5]">
                  <span>
                    <strong className="font-mono text-white">AS-</strong> Reusable Theatre
                  </span>
                  <span>
                    <strong className="font-mono text-white">AD-</strong> Dental
                  </span>
                  <span>
                    <strong className="font-mono text-white">PCT-</strong> Podiatry
                  </span>
                  <span>
                    <strong className="font-mono text-white">SU-</strong> Single-Use &amp; Packs
                  </span>
                </div>
              </div>
            </div>

            {/* Right Framed Genuine Instrument Photography */}
            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-white/20 bg-[#081F3D] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)]">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0A2244]">
                  <img
                    src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
                    alt="Accrington Surgical tungsten carbide needle holder, scissors, and retractor inside a stainless steel perforated sterilisation mesh tray"
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                </div>
                <div className="px-5 py-3.5 bg-[#081D3A] border-t border-white/12 flex flex-wrap items-center justify-between gap-2 text-xs text-[#C8D9EE]">
                  <span>Genuine Accrington Surgical theatre-grade instrumentation</span>
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'catalogue', category: 'general-surgical' })}
                    className="font-medium text-white hover:text-[#93B9E8] inline-flex items-center gap-1"
                  >
                    Explore AS- Theatre Range <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Quiet Verified Service Capabilities Strip */}
      <section className="border-b border-[#E3EAF3] bg-[#F8FAFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs sm:text-[13px] text-[#2F4158]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0E3B75] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2A52]">UK Stocked in Lancashire</p>
                <p className="text-[#556478]">Unit 6a Petre Court, Accrington</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <PackageCheck className="w-4 h-4 text-[#0E3B75] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2A52]">Cleanroom &amp; ETO Sterilisation</p>
                <p className="text-[#556478]">Bespoke single-use procedure packs</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Globe2 className="w-4 h-4 text-[#0E3B75] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2A52]">UK &amp; International Supply</p>
                <p className="text-[#556478]">
                  {enabledOnlineCount} regions online · Worldwide export quotes
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#0E3B75] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2A52]">NHS &amp; B2B Proforma Orders</p>
                <p className="text-[#556478]">Framework Ref FAG16218 enquiries</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Visual Specialty Category Showcase with Real Instrument Photography */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#0E3B75]">
              Verified Specialties
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B2A52]">
              Shop by Surgical Specialty
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'catalogue' })}
            className="text-sm font-medium text-[#0E3B75] hover:text-[#0B2A52] inline-flex items-center gap-1.5"
          >
            View complete catalogue
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {categories.map((cat) => {
            const thumb = CATEGORY_THUMBNAILS[cat.slug];
            const count = products.filter((p) => p.categorySlug === cat.slug).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate({ name: 'catalogue', category: cat.slug })}
                className="group text-left bg-white border border-[#DCE4EF] rounded-xl overflow-hidden hover:border-[#0E3B75] hover:shadow-[0_12px_28px_-16px_rgba(11,42,82,0.22)] transition-all flex flex-col"
              >
                <div className="aspect-[4/3] sm:aspect-[16/10] w-full bg-white border-b border-[#EDF2F8] p-2.5 sm:p-4 flex items-center justify-center overflow-hidden">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={cat.name}
                      className="w-full h-full object-contain group-hover:scale-[1.05] transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : null}
                </div>
                <div className="p-3 sm:p-4 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-1.5">
                    <h3 className="font-display text-[13px] sm:text-[15px] font-semibold text-[#0B2A52] group-hover:text-[#0E3B75] leading-snug">
                      {cat.name}
                    </h3>
                    <span className="hidden sm:inline font-mono text-[11px] text-[#556478] shrink-0">
                      {count}
                    </span>
                  </div>
                  <p className="hidden sm:block mt-1.5 text-xs text-[#4A5B70] leading-relaxed line-clamp-2 flex-1">
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}

          {/* 8th tile: Direct Custom Bespoke Pack / Export Quote card */}
          <button
            type="button"
            onClick={() => onNavigate({ name: 'contact' })}
            className="group text-left bg-[#0B2A52] text-white border border-[#0B2A52] rounded-xl overflow-hidden hover:bg-[#0E3B75] transition-colors flex flex-col justify-between p-4 sm:p-6"
          >
            <div>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#9BC0EE]">
                Bespoke Procurement
              </p>
              <h3 className="mt-1.5 sm:mt-2 font-display text-sm sm:text-lg font-semibold leading-snug">
                Need a Custom Set or NHS Quote?
              </h3>
              <p className="hidden sm:block mt-2 text-xs text-[#CFE0F4] leading-relaxed">
                Send your existing instrument codes or pack specification to our Accrington team for
                cross-referencing and formal pricing.
              </p>
            </div>
            <span className="mt-4 sm:mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              Submit Enquiry <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>
        </div>
      </section>

      {/* 4. Featured Instruments Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-9">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#0E3B75]">
              Featured Range
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-3xl font-bold text-[#0B2A52]">
              Popular Surgical Instruments &amp; Trays
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'catalogue' })}
            className="text-xs sm:text-sm font-medium text-[#0E3B75] hover:text-[#0B2A52] inline-flex items-center gap-1.5"
          >
            Browse all {products.length} instruments
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              displayCurrency={displayCurrency}
              isSaved={wishlistIds.includes(product.id)}
              isCompared={compareIds.includes(product.id)}
              onSelect={(slug) => onNavigate({ name: 'product', slug })}
              onBuyNow={onBuyNow}
              onToggleSave={onToggleSave}
              onQuickView={onQuickView}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      </section>

      {/* Recently Viewed Instruments (shown automatically once customer browses products) */}
      {recentlyViewedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#0E3B75]">
                Continue Browsing
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#0B2A52]">
                Recently Viewed Instruments
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentlyViewedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                displayCurrency={displayCurrency}
                isSaved={wishlistIds.includes(product.id)}
                isCompared={compareIds.includes(product.id)}
                onSelect={(slug) => onNavigate({ name: 'product', slug })}
                onBuyNow={onBuyNow}
                onToggleSave={onToggleSave}
                onQuickView={onQuickView}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. Editorial Craftsmanship, Cleanroom & ETO Sterilisation Showcase */}
      <section className="bg-[#F4F7FB] border-y border-[#E2E9F2] py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="font-mono text-xs uppercase tracking-wider text-[#0E3B75]">
              Clinical Facility &amp; Quality
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B2A52]">
              From Precision Steel to Cleanroom-Sealed Sterile Packs
            </h2>
            <p className="mt-3 text-sm sm:text-[15px] text-[#4A5B70] leading-relaxed">
              {VERIFIED_COMPANY_INFO.confirmedAudienceNote}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VERIFIED_COMPANY_INFO.coreServices.map((service) => (
              <div
                key={service.title}
                className="bg-white border border-[#DCE4EF] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0B2A52]/5 border-b border-[#EDF1F7]">
                  <img
                    src={service.imageUrl}
                    alt={service.imageAlt}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-display text-base font-semibold text-[#0B2A52] leading-snug">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#4A5B70] leading-relaxed flex-1">
                    {service.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Direct UK Support & International Export Desk */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-[#0B2A52] text-white rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="font-mono text-xs uppercase tracking-wider text-[#9BC0EE]">
              Direct UK &amp; Export Sales Desk
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
              Ordering for an NHS Trust, Clinic Group, or Overseas Distributor?
            </h2>
            <p className="text-sm text-[#D1E0F2] leading-relaxed max-w-[58ch]">
              Speak directly with our Lancashire procurement team for volume tier pricing, B2B
              proforma invoices, international freight documentation, or order tracking assistance.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
            <a
              href={VERIFIED_COMPANY_INFO.phoneHref}
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-md bg-white text-[#0B2A52] font-mono text-sm font-semibold hover:bg-[#EAF1FA] transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-[#0E3B75]" />
              {VERIFIED_COMPANY_INFO.phoneDisplay}
            </a>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'track-order' })}
                className="px-4 py-2.5 rounded-md border border-white/25 text-xs font-medium text-white hover:bg-white/10 transition-colors"
              >
                Track an Order
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'policy', slug: 'shipping' })}
                className="px-4 py-2.5 rounded-md border border-white/25 text-xs font-medium text-white hover:bg-white/10 transition-colors"
              >
                Shipping &amp; Export Guide
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'faq' })}
                className="px-4 py-2.5 rounded-md border border-white/25 text-xs font-medium text-white hover:bg-white/10 transition-colors"
              >
                FAQ
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
