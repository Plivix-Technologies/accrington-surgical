import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { DisplayCurrency } from '../shared/money.ts';
import type { Category, Product, ShippingZone } from '../shared/types.ts';
import { EXPO_EASE } from './MotionPrimitives.tsx';
import { ProductCard } from './ProductCard.tsx';
import { CustomSelect } from './CustomSelect.tsx';

interface CatalogueViewProps {
  categories: Category[];
  products: Product[];
  shippingZones: ShippingZone[];
  initialCategory?: string;
  initialSearch?: string;
  onOpenCategory: (category?: string, search?: string) => void;
  selectedCountry: string;
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  wishlistIds: string[];
  onChangeCountry: (code: string) => void;
  onSelectProduct: (slug: string) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onRequireAuth: () => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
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
  onOpenCategory,
  selectedCountry,
  displayCurrency,
  isAuthenticated = false,
  wishlistIds,
  onChangeCountry,
  onSelectProduct,
  onBuyNow,
  onAddToCart,
  onRequireAuth,
  onToggleSave,
  onQuickView,
}: CatalogueViewProps) {
  const [categorySlug, setCategorySlug] = useState(initialCategory || 'all');
  const [search, setSearch] = useState(initialSearch || '');
  const [usageType, setUsageType] = useState('all');
  const [availabilityMode, setAvailabilityMode] = useState<'all' | 'online_now' | 'quote_only'>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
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
    if (categorySlug !== 'all' || initialSearch) onOpenCategory();
    setSearch('');
    setUsageType('all');
    setAvailabilityMode('all');
    setSortBy('featured');
  };

  const hasActiveFilters =
    categorySlug !== 'all' || search.trim() !== '' || usageType !== 'all' || availabilityMode !== 'all';

  // Sorting by price would give prices away to visitors who are not logged in.
  const sortOptions = isAuthenticated
    ? SORT_OPTIONS
    : SORT_OPTIONS.filter((o) => !o.value.startsWith('price'));

  const filterCount =
    (categorySlug !== 'all' ? 1 : 0) + (usageType !== 'all' ? 1 : 0) + (availabilityMode !== 'all' ? 1 : 0);

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-7 sm:py-10">
      <h1 className="page-heading font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">
        <span>{activeCategoryObj ? activeCategoryObj.name : 'Online shop'}</span>
      </h1>
      {activeCategoryObj?.description && (
        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-[#485E75]">
          {activeCategoryObj.description}
        </p>
      )}

      <div className="mt-6 grid gap-x-10 lg:mt-8 lg:grid-cols-[232px_minmax(0,1fr)]">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-controls="shop-filters"
          className="mb-4 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#B9C8D8] bg-white text-[15px] font-semibold text-[#0A1E33] lg:hidden"
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" />
          {filtersOpen ? 'Hide filters' : filterCount ? `Filters (${filterCount})` : 'Filters'}
        </button>

        <aside
          id="shop-filters"
          aria-label="Filters"
          className={`${filtersOpen ? 'block' : 'hidden'} mb-8 space-y-7 lg:sticky lg:top-32 lg:mb-0 lg:block lg:self-start`}
        >
          <FilterGroup
            title="Category"
            value={categorySlug}
            onChange={(value) => {
              // Each category has its own address, so it can be shared and found in search
              setFiltersOpen(false);
              onOpenCategory(value === 'all' ? undefined : value, search.trim() || undefined);
            }}
            options={[
              { value: 'all', label: 'All products', count: products.length },
              ...categories.map((cat) => ({
                value: cat.slug,
                label: cat.name,
                count: products.filter((p) => p.categorySlug === cat.slug).length,
              })),
            ]}
          />
          <FilterGroup title="Type" value={usageType} onChange={setUsageType} options={USAGE_OPTIONS} />
          <FilterGroup
            title="How to order"
            value={availabilityMode}
            onChange={(value) => setAvailabilityMode(value as typeof availabilityMode)}
            options={ORDER_MODE_OPTIONS}
          />
          <div>
            <label htmlFor="cat-country" className="mb-2 block text-[15px] font-semibold text-[#0A1E33]">
              Deliver to
            </label>
            <CustomSelect
              id="cat-country"
              value={selectedCountry}
              onChange={onChangeCountry}
              options={countryOptions}
              variant="compact"
            />
            {activeZone && !activeZone.onlineCheckoutEnabled && (
              <p className="mt-2 text-sm text-[#92400E]">
                We send a quote for orders to {activeZone.countryName}.
              </p>
            )}
          </div>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5A6E82]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Filter these products"
                placeholder="Filter by name, code or size"
                className="h-10 w-full rounded-md border border-[#B9C8D8] bg-white pl-11 pr-3 text-base text-[#0A1E33] placeholder:text-[#5A6E82] focus:border-[#0A6AB8] focus:outline-none lg:text-sm"
              />
            </div>
            <div className="w-48">
              <CustomSelect
                id="sort-catalogue"
                ariaLabel="Sort products"
                value={isAuthenticated || !sortBy.startsWith('price') ? sortBy : 'featured'}
                onChange={(val) => setSortBy(val as typeof sortBy)}
                options={sortOptions}
                variant="compact"
                align="right"
              />
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between gap-4 text-sm text-[#485E75]">
            <p aria-live="polite">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
              {search.trim() ? ` for “${search.trim()}”` : ''}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer font-semibold text-[#0B4C8C] underline underline-offset-4"
              >
                Clear filters
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-lg bg-white px-6 py-14 text-center">
              <p className="font-display text-xl font-semibold text-[#0A1E33]">Nothing matches these filters</p>
              <p className="mt-2 text-[15px] text-[#485E75]">
                Clear them to see everything, or contact us with the code you need.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="btn-curtain mt-5 h-11 cursor-pointer rounded-md bg-[#0B4C8C] px-6 text-sm font-semibold text-white"
              >
                Show all products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {filteredProducts.map((product) => (
                  <motion.div
                    key={product.id}
                    layout="position"
                    layoutDependency={filteredProducts}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.45, ease: EXPO_EASE }}
                  >
                    <ProductCard
                      product={product}
                      displayCurrency={displayCurrency}
                      isAuthenticated={isAuthenticated}
                      onRequireAuth={onRequireAuth}
                      isSaved={wishlistIds.includes(product.id)}
                      onSelect={onSelectProduct}
                      onBuyNow={onBuyNow}
                      onAddToCart={onAddToCart}
                      onToggleSave={onToggleSave}
                      onQuickView={onQuickView}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface FilterGroupProps {
  title: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string; count?: number }>;
}

function FilterGroup({ title, value, onChange, options }: FilterGroupProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] font-semibold text-[#0A1E33]">{title}</legend>
      {options.map((opt) => (
        <label
          key={opt.value}
          className={`flex cursor-pointer items-center gap-2.5 py-[5px] text-[15px] hover:text-[#0A6AB8] ${
            value === opt.value ? 'font-semibold text-[#0B4C8C]' : 'text-[#33485E]'
          }`}
        >
          <input
            type="radio"
            name={title}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className="h-4 w-4 shrink-0 accent-[#0B4C8C]"
          />
          <span className="flex-1">{opt.label}</span>
          {opt.count !== undefined && (
            <span className="text-sm font-normal tabular-nums text-[#5A6E82]">{opt.count}</span>
          )}
        </label>
      ))}
    </fieldset>
  );
}
