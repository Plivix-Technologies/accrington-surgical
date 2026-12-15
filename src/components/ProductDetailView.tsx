import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitCompareArrows,
  Globe2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product, ProductVariant, ShippingZone } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';
import { ProductCard } from './ProductCard.tsx';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  recentlyViewedSlugs: string[];
  shippingZones: ShippingZone[];
  selectedCountry: string;
  displayCurrency: DisplayCurrency;
  wishlistIds: string[];
  compareIds: string[];
  isSaved: boolean;
  isCompared: boolean;
  onChangeCountry: (code: string) => void;
  onBack: () => void;
  onSelectProduct: (slug: string) => void;
  onAddToBasket: (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    mode: 'order' | 'quote',
    openDrawer?: boolean
  ) => void;
  onBuyNowVariant: (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    mode: 'order' | 'quote'
  ) => void;
  onBuyNowProduct: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
  onToggleCompare: (productId: string) => void;
  onRequestQuote: (productName: string) => void;
}

export function ProductDetailView({
  product,
  allProducts,
  recentlyViewedSlugs,
  shippingZones,
  selectedCountry,
  displayCurrency,
  wishlistIds,
  compareIds,
  isSaved,
  isCompared,
  onChangeCountry,
  onBack,
  onSelectProduct,
  onAddToBasket,
  onBuyNowVariant,
  onBuyNowProduct,
  onToggleSave,
  onQuickView,
  onToggleCompare,
  onRequestQuote,
}: ProductDetailViewProps) {
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || '');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariantId(product.variants[0]?.id || '');
    const primaryIdx = Math.max(
      0,
      product.images.findIndex((i) => i.isPrimary)
    );
    setActiveImageIdx(primaryIdx);
    setQuantity(1);
  }, [product]);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const activeImage = product.images[activeImageIdx] || product.images[0];
  const activeZone = shippingZones.find((z) => z.countryCode === selectedCountry) || shippingZones[0];

  const countryPermitted =
    Boolean(activeZone?.onlineCheckoutEnabled) &&
    !product.restrictedCountries.includes(selectedCountry) &&
    (product.allowedCountries.length === 0 || product.allowedCountries.includes(selectedCountry));

  const isPricedOnline =
    product.onlineSaleEnabled &&
    product.pricingMode === 'fixed_price' &&
    selectedVariant?.priceMinor !== null &&
    selectedVariant?.priceMinor !== undefined;

  const isOnlinePurchaseReady = isPricedOnline && countryPermitted;

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantId(variantId);
    const matchedIdx = product.images.findIndex((img) => img.variantId === variantId);
    if (matchedIdx >= 0) {
      setActiveImageIdx(matchedIdx);
    }
  };

  const stepImage = (delta: number) => {
    if (product.images.length <= 1) return;
    setActiveImageIdx((prev) => (prev + delta + product.images.length) % product.images.length);
  };

  // Related products from same category first, then others (4 clean cards)
  const relatedProducts = [
    ...allProducts.filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug),
    ...allProducts.filter((p) => p.id !== product.id && p.categorySlug !== product.categorySlug),
  ].slice(0, 4);

  const recentlyViewedProducts = recentlyViewedSlugs
    .filter((slug) => slug !== product.slug)
    .map((slug) => allProducts.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E3B75] hover:text-[#0B2A52]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalogue
        </button>
      </div>

      {/* Main Two-Column Product Detail View (Reference-Aligned Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Clean Studio Gallery with Prev/Next Controls & Thumbnails */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
          <div className="relative bg-white border border-[#DCE4EF] rounded-2xl overflow-hidden shadow-xs">
            <ProductImageFrame
              image={activeImage}
              productName={product.name}
              aspectClass="aspect-square"
              fit="contain"
            />

            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepImage(-1)}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 border border-[#DCE4EF] text-[#0B2A52] hover:border-[#0E3B75] flex items-center justify-center shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepImage(1)}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 border border-[#DCE4EF] text-[#0B2A52] hover:border-[#0E3B75] flex items-center justify-center shadow-sm"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {activeImage?.caption && (
              <div className="px-5 py-3 bg-[#F8FAFD] border-t border-[#E6ECF4] flex items-center justify-between gap-3 text-xs text-[#4A5B70]">
                <span>{activeImage.caption}</span>
                <span className="font-mono text-[11px] text-[#556478] shrink-0">
                  {activeImage.assetCode}
                </span>
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-20 rounded-xl border bg-white p-1.5 shrink-0 overflow-hidden transition-all ${
                    activeImageIdx === idx
                      ? 'border-[#0E3B75] ring-2 ring-[#0E3B75]/20'
                      : 'border-[#DCE4EF] hover:border-[#0E3B75]/50'
                  }`}
                >
                  {img.url ? (
                    <img
                      src={img.url}
                      alt={img.altText}
                      className="w-full h-full object-contain"
                    />
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Full Product Details, Actions & Specifications Table */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-wider text-[#0E3B75] font-medium">
              {product.categoryName}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2A52] leading-tight">
              {product.name}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#4A5B70] leading-relaxed">
              {product.fullDescription}
            </p>
          </div>

          {/* Prominent Price & Compact Stock / SKU Metadata */}
          <div className="space-y-2 pb-5 border-b border-[#E6ECF4]">
            <p className="font-mono text-3xl font-bold text-[#0E3B75] tabular-nums">
              {selectedVariant?.priceMinor !== null && selectedVariant?.priceMinor !== undefined
                ? formatDisplayMoney(selectedVariant.priceMinor, displayCurrency)
                : 'Quote on Request'}
            </p>
            <p className="text-xs text-[#556478]">
              SKU <span className="font-mono text-[#0B2A52]">{selectedVariant?.sku || product.sku}</span>
              {' · '}
              {selectedVariant && selectedVariant.quantityAvailable > 0 ? (
                <span className="text-[#1D5B42] font-medium">
                  {selectedVariant.quantityAvailable} in UK stock
                </span>
              ) : (
                <span>Made to order / confirm on enquiry</span>
              )}
              {selectedVariant?.packSize ? ` · ${selectedVariant.packSize}` : ''}
              {product.nhsFrameworkRef ? ` · NHS Ref ${product.nhsFrameworkRef}` : ''}
            </p>
          </div>

          {/* Variant / Size Selector */}
          {product.variants.length > 1 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0B2A52]">
                Select Configuration / Size
              </p>
              <div className="space-y-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariant(v.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg border transition-colors flex items-center justify-between gap-4 bg-white ${
                      selectedVariant?.id === v.id
                        ? 'border-[#0E3B75] bg-[#F4F8FD] ring-1 ring-[#0E3B75]'
                        : 'border-[#DCE4EF] hover:border-[#9CB3CF]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0B2A52]">{v.label}</p>
                      <p className="font-mono text-[11px] text-[#556478] mt-0.5">
                        {v.sku}
                        {v.dimensions ? ` · ${v.dimensions}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#0B2A52] tabular-nums shrink-0">
                      {v.priceMinor !== null
                        ? formatDisplayMoney(v.priceMinor, displayCurrency)
                        : 'Quote'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity Stepper */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold text-[#4A5B70]">Quantity</span>
            <div className="inline-flex items-center border border-[#C6D3E3] rounded-md h-10 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-11 text-center font-mono text-sm tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(500, q + 1))}
                className="w-10 h-full inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Primary Actions: Buy Now + Add to Basket + Save */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            {isPricedOnline && (
              <button
                type="button"
                onClick={() => {
                  if (!selectedVariant) return;
                  onBuyNowVariant(product, selectedVariant, quantity, 'order');
                }}
                className="col-span-2 sm:flex-1 sm:min-w-[155px] h-11 px-5 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] transition-colors inline-flex items-center justify-center gap-2"
              >
                Buy Now
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (!selectedVariant) return;
                onAddToBasket(
                  product,
                  selectedVariant,
                  quantity,
                  isPricedOnline ? 'order' : 'quote',
                  true
                );
              }}
              className={`h-11 px-4 sm:px-5 rounded-md text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
                isPricedOnline
                  ? 'border border-[#0E3B75] text-[#0E3B75] hover:bg-[#EEF4FC] sm:flex-1 sm:min-w-[155px]'
                  : 'col-span-2 sm:flex-1 bg-[#0E3B75] text-white hover:bg-[#0B2A52]'
              }`}
            >
              {isPricedOnline ? (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Basket</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  <span>Request Quote</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(product.id)}
              aria-pressed={isSaved}
              className={`h-11 px-4 rounded-md border text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                isSaved
                  ? 'border-[#0E3B75] bg-[#EEF4FC] text-[#0E3B75]'
                  : 'border-[#C6D3E3] text-[#314258] hover:bg-[#F3F6FA]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          {/* Delivery Destination Selector */}
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#E2E9F2] space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pdp-destination"
                className="text-xs font-semibold text-[#0B2A52] inline-flex items-center gap-1.5"
              >
                <Globe2 className="w-3.5 h-3.5 text-[#0E3B75]" />
                Delivery Destination
              </label>
              <select
                id="pdp-destination"
                value={selectedCountry}
                onChange={(e) => onChangeCountry(e.target.value)}
                className="h-8 px-2.5 rounded border border-[#C6D3E3] bg-white text-xs text-[#0B2A52]"
              >
                {shippingZones.map((z) => (
                  <option key={z.countryCode} value={z.countryCode}>
                    {z.countryName}
                  </option>
                ))}
              </select>
            </div>
            {activeZone && (
              <p className="text-xs text-[#4A5B70] leading-relaxed">
                {countryPermitted ? (
                  <span className="text-[#1D5B42] font-medium">
                    Online checkout available for {activeZone.countryName}.
                  </span>
                ) : (
                  <span className="text-[#7A4F0B] font-medium">
                    Export quotation required for {activeZone.countryName}.
                  </span>
                )}{' '}
                {activeZone.estimatedDeliveryText}
              </p>
            )}
          </div>

          {/* Specifications Table Directly Inside Product Details */}
          <div className="pt-2 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0B2A52]">
              Specifications
            </h2>
            <table className="w-full text-sm border-collapse border-t border-[#E6ECF4]">
              <tbody className="divide-y divide-[#EDF1F7]">
                {Object.entries(product.specs).map(([key, value]) => (
                  <tr key={key}>
                    <td className="py-2.5 pr-4 text-xs font-medium text-[#556478] w-2/5 align-top">
                      {key}
                    </td>
                    <td className="py-2.5 text-xs sm:text-[13px] text-[#0B2A52]">{value}</td>
                  </tr>
                ))}
                {selectedVariant?.dimensions && (
                  <tr>
                    <td className="py-2.5 pr-4 text-xs font-medium text-[#556478] align-top">
                      Selected Dimensions
                    </td>
                    <td className="py-2.5 text-xs sm:text-[13px] text-[#0B2A52]">
                      {selectedVariant.dimensions}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Compare & Direct Sales Enquiry Actions */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onRequestQuote(`${product.name} (${selectedVariant?.sku || product.sku})`)
              }
              className="px-4 py-2 rounded-md border border-[#C6D3E3] text-xs font-medium text-[#0B2A52] hover:bg-[#F3F6FA] transition-colors"
            >
              Ask about this instrument / Request IFU
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              className={`px-4 py-2 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                isCompared
                  ? 'border-[#0E3B75] bg-[#EEF4FC] text-[#0E3B75]'
                  : 'border-[#C6D3E3] text-[#4A5B70] hover:bg-[#F3F6FA]'
              }`}
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {isCompared ? 'In Comparison' : 'Compare'}
            </button>
          </div>
        </div>
      </div>

      {/* Related Products (Responsive 2-Column Mobile, 4-Column Desktop Grid) */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-[#E3EAF3] space-y-5 sm:space-y-6">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B2A52]">
            Related Instruments
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                displayCurrency={displayCurrency}
                isSaved={wishlistIds.includes(item.id)}
                isCompared={compareIds.includes(item.id)}
                onSelect={onSelectProduct}
                onBuyNow={onBuyNowProduct}
                onToggleSave={onToggleSave}
                onQuickView={onQuickView}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}

      {recentlyViewedProducts.length > 0 && (
        <section className="pt-10 border-t border-[#E3EAF3] space-y-5 sm:space-y-6">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B2A52]">
            Recently Viewed Instruments
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentlyViewedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                displayCurrency={displayCurrency}
                isSaved={wishlistIds.includes(item.id)}
                isCompared={compareIds.includes(item.id)}
                onSelect={onSelectProduct}
                onBuyNow={onBuyNowProduct}
                onToggleSave={onToggleSave}
                onQuickView={onQuickView}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
