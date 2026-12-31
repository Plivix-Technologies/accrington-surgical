import { useEffect, useMemo, useState } from 'react';
import { Globe2, Search, SlidersHorizontal, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { DisplayCurrency } from '../shared/money.ts';
import type { Category, Product, ShippingZone } from '../shared/types.ts';
import { ProductCard } from './ProductCard.tsx';
import { CustomSelect } from './CustomSelect.tsx';
import { EXPO_EASE, SplitWordText, StaggerItem } from './MotionPrimitives.tsx';

interface CatalogueViewProps {
  categories: Category[];
  products: Product[];
  shippingZones: ShippingZone[];
  initialCategory?: string;
  initialSearch?: string;
  selectedCountry: string;
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  wishlistIds: string[];
  compareIds: string[];
  onChangeCountry: (code: string) => void;
  onChangeCurrency: (currency: DisplayCurrency) => void;
  onSelectProduct: (slug: string) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onRequireAuth?: () => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
  onToggleCompare: (productId: string) => void;
}

const USAGE_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'reusable', label: 'Reusable steel' },
  { value: 'single_use', label: 'Single-use sterile' },
  { value: 'pack', label: 'Procedure packs' },
  { value: 'equipment', label: 'Trays & equipment' },
];

const ORDER_MODE_OPTIONS = [
  { value: 'all', label: 'All orders' },
  { value: 'online_now', label: 'Buy online' },
  { value: 'quote_only', label: 'Quote only' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

export function CatalogueView({
  categories,
  products,
  shippingZones,
  initialCategory,
  initialSearch,
  selectedCountry,
  displayCurrency,
  isAuthenticated = false,
  wishlistIds,
  compareIds,
  onChangeCountry,
  onSelectProduct,
  onBuyNow,
  onAddToCart,
  onRequireAuth,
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

  const countryOptions = useMemo(
    () =>
      shippingZones.map((zone) => ({
        value: zone.countryCode,
        label: zone.countryName,
        hint: zone.onlineCheckoutEnabled ? 'Online checkout' : 'Quote only',
      })),
    [shippingZones]
  );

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
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-6 sm:py-9 space-y-5">
      {/* Compact Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DCE5F0]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.44, ease: EXPO_EASE }}
          className="space-y-1 min-w-0"
        >
          <SplitWordText
            key={activeCategoryObj ? activeCategoryObj.slug : 'all'}
            as="h1"
            text={activeCategoryObj ? activeCategoryObj.name : 'Online Shop'}
            delay={0.03}
            stagger={0.035}
            className="font-display text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold leading-[1.08] text-[#0A1E33]"
          />
          {activeCategoryObj?.description && (
            <p className="text-sm text-[#485E75] max-w-[58ch] leading-snug line-clamp-2">
              {activeCategoryObj.description}
            </p>
          )}
        </motion.div>

        <div className="w-full sm:w-52 shrink-0">
          <label htmlFor="cat-country" className="block text-[11px] font-medium text-[#64748B] mb-1">
            Deliver to
          </label>
          <CustomSelect
            id="cat-country"
            value={selectedCountry}
            onChange={onChangeCountry}
            options={countryOptions}
            variant="compact"
            align="right"
            leadingIcon={<Globe2 className="w-3.5 h-3.5 text-[#0A6AB8]" />}
            menuClassName="sm:w-64"
          />
        </div>
      </div>

      {/* Category Pills — wrapped cleanly with zero scrollbars */}
      <div
        role="tablist"
        aria-label="Product categories"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={categorySlug === 'all'}
          onClick={() => setCategorySlug('all')}
          className={`h-8 px-3.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
            categorySlug === 'all'
              ? 'bg-[#0B4C8C] text-white shadow-xs'
              : 'bg-white border border-[#D4DEEA] text-[#334155] hover:border-[#0A6AB8]/60 hover:text-[#0B4C8C]'
          }`}
        >
          All <span className="ml-1 font-mono text-[10.5px] opacity-80">{products.length}</span>
        </button>

        {categories.map((cat) => {
          const count = products.filter((p) => p.categorySlug === cat.slug).length;
          const active = categorySlug === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategorySlug(cat.slug)}
              className={`h-8 px-3.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0B4C8C] text-white shadow-xs'
                  : 'bg-white border border-[#D4DEEA] text-[#334155] hover:border-[#0A6AB8]/60 hover:text-[#0B4C8C]'
              }`}
            >
              {cat.name} <span className="ml-1 font-mono text-[10.5px] opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Clean Filter & Sort Toolbar with Custom Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-2 lg:col-span-5 relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, code, or size..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0A1E33] placeholder:text-[#64748B] focus:border-[#0A6AB8] focus:outline-none transition-colors shadow-[0_1px_2px_rgba(10,30,51,0.04)]"
          />
        </div>

        <div className="lg:col-span-2">
          <CustomSelect
            id="usage-filter"
            ariaLabel="Instrument type"
            value={usageType}
            onChange={setUsageType}
            options={USAGE_OPTIONS}
            variant="compact"
          />
        </div>

        <div className="lg:col-span-2">
          <CustomSelect
            id="availability-filter"
            ariaLabel="Order mode"
            value={availabilityMode}
            onChange={(val) => setAvailabilityMode(val as typeof availabilityMode)}
            options={ORDER_MODE_OPTIONS}
            variant="compact"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <CustomSelect
            id="sort-catalogue"
            ariaLabel="Sort products"
            value={sortBy}
            onChange={(val) => setSortBy(val as typeof sortBy)}
            options={SORT_OPTIONS}
            variant="compact"
            align="right"
            leadingIcon={<SlidersHorizontal className="w-3.5 h-3.5 text-[#0A6AB8]" />}
          />
        </div>
      </div>

      {/* Slim Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-[#0A1E33] font-semibold">{filteredProducts.length}</strong>{' '}
            {filteredProducts.length === 1 ? 'item' : 'items'}
            {search.trim() ? ` for “${search.trim()}”` : ''}
          </span>
          {activeZone && !activeZone.onlineCheckoutEnabled && (
            <span className="text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded-md">
              {activeZone.countryName}: Export quote required
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-[#64748B]">
            {displayCurrency === 'GBP' ? 'Excl. VAT' : `Shown in ${displayCurrency}`}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-[#0A6AB8] hover:underline font-medium cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-14 px-4 text-center bg-white border border-[#DCE5F0] rounded-2xl space-y-3">
          <p className="font-display text-lg font-semibold text-[#0A1E33]">
            No matching instruments found
          </p>
          <p className="text-sm text-[#475569]">
            Try clearing a filter or contact our team to source an unlisted code.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-curtain px-5 py-2.5 rounded-full bg-[#0B4C8C] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Show All Items
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredProducts.map((product, index) => (
            <StaggerItem key={`${categorySlug}-${usageType}-${availabilityMode}-${product.id}`} index={index}>
              <ProductCard
                product={product}
                displayCurrency={displayCurrency}
                isAuthenticated={isAuthenticated}
                onRequireAuth={onRequireAuth}
                isSaved={wishlistIds.includes(product.id)}
                isCompared={compareIds.includes(product.id)}
                onSelect={onSelectProduct}
                onBuyNow={onBuyNow}
                onAddToCart={onAddToCart}
                onToggleSave={onToggleSave}
                onQuickView={onQuickView}
                onToggleCompare={onToggleCompare}
              />
            </StaggerItem>
          ))}
        </div>
      )}
    </div>
  );
}
