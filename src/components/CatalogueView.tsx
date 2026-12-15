import { useEffect, useMemo, useState } from 'react';
import { Globe2, Search, SlidersHorizontal, X } from 'lucide-react';
import type { DisplayCurrency } from '../shared/money.ts';
import type { Category, Product, ShippingZone } from '../shared/types.ts';
import { ProductCard } from './ProductCard.tsx';

interface CatalogueViewProps {
  categories: Category[];
  products: Product[];
  shippingZones: ShippingZone[];
  initialCategory?: string;
  initialSearch?: string;
  selectedCountry: string;
  displayCurrency: DisplayCurrency;
  wishlistIds: string[];
  compareIds: string[];
  onChangeCountry: (code: string) => void;
  onChangeCurrency: (currency: DisplayCurrency) => void;
  onSelectProduct: (slug: string) => void;
  onBuyNow: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
  onToggleCompare: (productId: string) => void;
}

export function CatalogueView({
  categories,
  products,
  shippingZones,
  initialCategory,
  initialSearch,
  selectedCountry,
  displayCurrency,
  wishlistIds,
  compareIds,
  onChangeCountry,
  onChangeCurrency,
  onSelectProduct,
  onBuyNow,
  onToggleSave,
  onQuickView,
  onToggleCompare,
}: CatalogueViewProps) {
  const [categorySlug, setCategorySlug] = useState(initialCategory || 'all');
  const [search, setSearch] = useState(initialSearch || '');
  const [usageType, setUsageType] = useState('all');
  const [availabilityMode, setAvailabilityMode] = useState<'all' | 'online_now' | 'quote_only'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'name_asc' | 'price_asc' | 'price_desc'>('featured');

  useEffect(() => {
    setCategorySlug(initialCategory || 'all');
  }, [initialCategory]);

  useEffect(() => {
    setSearch(initialSearch || '');
  }, [initialSearch]);

  const activeZone = shippingZones.find((z) => z.countryCode === selectedCountry) || shippingZones[0];
  const activeCategoryObj = categories.find((c) => c.slug === categorySlug);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (categorySlug !== 'all') {
      list = list.filter((p) => p.categorySlug === categorySlug);
    }

    if (usageType !== 'all') {
      list = list.filter((p) => p.instrumentUsageType === usageType);
    }

    if (availabilityMode === 'online_now') {
      list = list.filter((p) => p.onlineSaleEnabled && p.pricingMode === 'fixed_price');
    } else if (availabilityMode === 'quote_only') {
      list = list.filter((p) => !p.onlineSaleEnabled || p.pricingMode === 'quote_required');
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.label.toLowerCase().includes(q)) ||
          Object.values(p.specs).some((val) => val.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'name_asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'price_asc') {
      list.sort((a, b) => {
        const pa = a.variants[0]?.priceMinor ?? Number.MAX_SAFE_INTEGER;
        const pb = b.variants[0]?.priceMinor ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => {
        const pa = a.variants[0]?.priceMinor ?? -1;
        const pb = b.variants[0]?.priceMinor ?? -1;
        return pb - pa;
      });
    }

    return list;
  }, [products, categorySlug, usageType, availabilityMode, search, sortBy]);

  const clearFilters = () => {
    setCategorySlug('all');
    setSearch('');
    setUsageType('all');
    setAvailabilityMode('all');
    setSortBy('featured');
  };

  const hasActiveFilters =
    categorySlug !== 'all' || search.trim() !== '' || usageType !== 'all' || availabilityMode !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & International Destination / Display Currency Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E3EAF3]">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-[#0E3B75]">
            Accrington Surgical Instrument Catalogue
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0B2A52]">
            {activeCategoryObj ? activeCategoryObj.name : 'All Surgical Instruments & Packs'}
          </h1>
          <p className="text-sm text-[#4A5B70] max-w-[62ch] leading-relaxed">
            {activeCategoryObj
              ? activeCategoryObj.description
              : 'Browse genuine theatre-quality stainless steel and titanium instruments, perforated trays, and sterile cleanroom procedure packs.'}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          <div>
            <label htmlFor="cat-country" className="block text-[11px] font-semibold text-[#556478] mb-1">
              Delivery Destination
            </label>
            <div className="relative">
              <Globe2 className="w-3.5 h-3.5 text-[#0E3B75] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="cat-country"
                value={selectedCountry}
                onChange={(e) => onChangeCountry(e.target.value)}
                className="h-9 pl-8 pr-3 rounded-md border border-[#C6D3E3] bg-white text-xs font-medium text-[#0B2A52]"
              >
                {shippingZones.map((zone) => (
                  <option key={zone.countryCode} value={zone.countryCode}>
                    {zone.countryName} ({zone.onlineCheckoutEnabled ? 'Online' : 'Quote'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cat-currency" className="block text-[11px] font-semibold text-[#556478] mb-1">
              Display Currency
            </label>
            <select
              id="cat-currency"
              value={displayCurrency}
              onChange={(e) => onChangeCurrency(e.target.value as DisplayCurrency)}
              className="h-9 px-3 rounded-md border border-[#C6D3E3] bg-white font-mono text-xs font-medium text-[#0B2A52]"
            >
              <option value="GBP">GBP £</option>
              <option value="EUR">EUR €</option>
              <option value="USD">USD $</option>
              <option value="AUD">AUD A$</option>
            </select>
          </div>
        </div>
      </div>

      {/* Destination Shipping Notice */}
      {activeZone && (
        <div
          className={`rounded-lg px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 border ${
            activeZone.onlineCheckoutEnabled
              ? 'bg-[#F3F8FE] border-[#CFE0F5] text-[#0B2A52]'
              : 'bg-[#FFFBF2] border-[#EFE0B9] text-[#5C4512]'
          }`}
        >
          <span>
            <strong>{activeZone.countryName}:</strong>{' '}
            {activeZone.onlineCheckoutEnabled
              ? `Direct online checkout enabled · ${activeZone.estimatedDeliveryText}`
              : `Export orders require a confirmed quotation · ${activeZone.restrictionsNote || activeZone.taxAndDutiesNotice}`}
          </span>
          <span className="font-mono text-[11px] opacity-85">
            {displayCurrency === 'GBP'
              ? 'Prices excl. VAT'
              : `Indicative ${displayCurrency} · Settles in ${activeZone.currencyCode}`}
          </span>
        </div>
      )}

      {/* Horizontal Specialty Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#EDF1F7]">
        <button
          type="button"
          onClick={() => setCategorySlug('all')}
          className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
            categorySlug === 'all'
              ? 'border-[#0E3B75] text-[#0E3B75]'
              : 'border-transparent text-[#4A5B70] hover:text-[#0B2A52]'
          }`}
        >
          All ({products.length})
        </button>
        {categories.map((cat) => {
          const count = products.filter((p) => p.categorySlug === cat.slug).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategorySlug(cat.slug)}
              className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                categorySlug === cat.slug
                  ? 'border-[#0E3B75] text-[#0E3B75]'
                  : 'border-transparent text-[#4A5B70] hover:text-[#0B2A52]'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#6B7A8F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, SKU (AS-, AD-, PCT-, SU-), or dimension..."
            className="w-full h-10 pl-10 pr-3.5 rounded-md border border-[#C6D3E3] text-sm text-[#182433] placeholder:text-[#6B7A8F]"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="usage-filter" className="sr-only">
            Instrument Usage Type
          </label>
          <select
            id="usage-filter"
            value={usageType}
            onChange={(e) => setUsageType(e.target.value)}
            className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] bg-white text-xs text-[#0B2A52]"
          >
            <option value="all">All Usage Types</option>
            <option value="reusable">Reusable Steel / Titanium</option>
            <option value="single_use">Single-Use Sterile</option>
            <option value="pack">Procedure Packs</option>
            <option value="equipment">Trays &amp; Equipment</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="availability-filter" className="sr-only">
            Order Mode
          </label>
          <select
            id="availability-filter"
            value={availabilityMode}
            onChange={(e) => setAvailabilityMode(e.target.value as typeof availabilityMode)}
            className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] bg-white text-xs text-[#0B2A52]"
          >
            <option value="all">All Order Modes</option>
            <option value="online_now">Online Checkout Ready</option>
            <option value="quote_only">Quotation / Bespoke</option>
          </select>
        </div>

        <div className="md:col-span-3 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#556478] shrink-0" />
          <label htmlFor="sort-catalogue" className="sr-only">
            Sort catalogue
          </label>
          <select
            id="sort-catalogue"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="flex-1 h-10 px-3 rounded-md border border-[#C6D3E3] bg-white text-xs text-[#0B2A52]"
          >
            <option value="featured">Sort: Featured Range</option>
            <option value="name_asc">Sort: Name (A–Z)</option>
            <option value="price_asc">Sort: Price (Low to High)</option>
            <option value="price_desc">Sort: Price (High to Low)</option>
          </select>
        </div>
      </div>

      {/* Results Count & Active Reset */}
      <div className="flex items-center justify-between text-xs text-[#556478]">
        <p>
          Showing <strong className="text-[#0B2A52]">{filteredProducts.length}</strong>{' '}
          {filteredProducts.length === 1 ? 'instrument' : 'instruments'}
          {search.trim() ? ` matching “${search.trim()}”` : ''}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-[#0E3B75] hover:underline font-medium"
          >
            <X className="w-3.5 h-3.5" />
            Reset filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-[#F8FAFD] border border-[#E2E9F2] rounded-xl space-y-3">
          <p className="font-display text-lg font-semibold text-[#0B2A52]">
            No matching instruments found
          </p>
          <p className="text-sm text-[#4A5B70]">
            Adjust your specialty or SKU filter, or contact our Lancashire team to source an
            unlisted instrument code.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 rounded-md bg-[#0E3B75] text-white text-xs font-semibold hover:bg-[#0B2A52]"
          >
            Show All Instruments
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              displayCurrency={displayCurrency}
              isSaved={wishlistIds.includes(product.id)}
              isCompared={compareIds.includes(product.id)}
              onSelect={onSelectProduct}
              onBuyNow={onBuyNow}
              onToggleSave={onToggleSave}
              onQuickView={onQuickView}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}
    </div>
  );
}
