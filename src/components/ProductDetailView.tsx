import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitCompareArrows,
  Globe2,
  Heart,
  Layers,
  Minus,
  PackageCheck,
  Percent,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAppliedBulkTier, getBulkTiers } from '../shared/bulkPricing.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product, ProductVariant, ShippingZone } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';
import { ProductCard } from './ProductCard.tsx';
import { CustomSelect } from './CustomSelect.tsx';
import { EXPO_EASE, SplitWordText, StaggerItem } from './MotionPrimitives.tsx';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  recentlyViewedSlugs: string[];
  shippingZones: ShippingZone[];
  selectedCountry: string;
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  wishlistIds: string[];
  compareIds: string[];
  isSaved: boolean;
  isCompared: boolean;
  onChangeCountry: (code: string) => void;
  onBack: () => void;
  onSelectProduct: (slug: string) => void;
  onRequireAuth?: () => void;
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
  onAddToCart: (product: Product) => void;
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
  isAuthenticated = false,
  wishlistIds,
  compareIds,
  isSaved,
  isCompared,
  onChangeCountry,
  onBack,
  onSelectProduct,
  onRequireAuth,
  onAddToBasket,
  onBuyNowVariant,
  onBuyNowProduct,
  onAddToCart,
  onToggleSave,
  onQuickView,
  onToggleCompare,
  onRequestQuote,
}: ProductDetailViewProps) {
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || '');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imageDirection, setImageDirection] = useState(1);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariantId(product.variants[0]?.id || '');
    const primaryIdx = Math.max(
      0,
      product.images.findIndex((i) => i.isPrimary)
    );
    setActiveImageIdx(primaryIdx);
    setImageDirection(1);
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
      setImageDirection(matchedIdx >= activeImageIdx ? 1 : -1);
      setActiveImageIdx(matchedIdx);
    }
  };

  const stepImage = (delta: number) => {
    if (product.images.length <= 1) return;
    setImageDirection(delta);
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
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-8 sm:py-12 space-y-16">
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.44, ease: EXPO_EASE }}
      >
        <button
          type="button"
          onClick={onBack}
          className="editorial-link inline-flex items-center gap-1.5 text-sm font-medium text-[#485E75] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalogue
        </button>
      </motion.div>

      {/* Main Two-Column Product Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        {/* Left: Clean Product Gallery with Grove & Kiln Curtain Aperture Reveal */}
        <motion.div
          initial={{ clipPath: 'inset(10% 0% 0% 0% round 22px)', opacity: 0, scale: 1.04 }}
          animate={{ clipPath: 'inset(0% 0% 0% 0% round 16px)', opacity: 1, scale: 1 }}
          transition={{ duration: 0.78, delay: 0.06, ease: EXPO_EASE }}
          className="lg:col-span-6 space-y-3 lg:sticky lg:top-24 will-change-transform"
        >
          <div className="relative bg-white border border-[#D4DEEA] rounded-2xl overflow-hidden shadow-xs">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeImage?.id || activeImageIdx}
                initial={{ opacity: 0, x: imageDirection > 0 ? 22 : -22, scale: 1.03 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: imageDirection > 0 ? -18 : 18, scale: 0.99 }}
                transition={{ duration: 0.36, ease: EXPO_EASE }}
                className="will-change-transform"
              >
                <ProductImageFrame
                  image={activeImage}
                  productName={product.name}
                  aspectClass="aspect-square"
                  fit="contain"
                />
              </motion.div>
            </AnimatePresence>

            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepImage(-1)}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-md bg-white/95 border border-[#E2E8F0] text-[#0A1E33] hover:border-[#0A6AB8] flex items-center justify-center transition-colors shadow-xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepImage(1)}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-md bg-white/95 border border-[#E2E8F0] text-[#0A1E33] hover:border-[#0A6AB8] flex items-center justify-center transition-colors shadow-xs"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {activeImage?.caption && (
              <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-3 text-xs text-[#64748B]">
                <span>{activeImage.caption}</span>
                <span className="font-mono text-[11px] text-[#64748B] shrink-0">
                  {activeImage.assetCode}
                </span>
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setImageDirection(idx >= activeImageIdx ? 1 : -1);
                    setActiveImageIdx(idx);
                  }}
                  className={`w-20 h-20 rounded-md border bg-white p-1.5 shrink-0 overflow-hidden transition-all duration-200 cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-[#0A6AB8] ring-1 ring-[#0A6AB8] scale-[1.03]'
                      : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  {img.url ? (
                    <img
                      src={img.url}
                      alt={img.altText}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Right: Full Product Details, Actions & Specifications Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.14, ease: EXPO_EASE }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="space-y-2">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.16, ease: EXPO_EASE }}
              className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0A6AB8]"
            >
              {product.categoryName}
            </motion.p>
            <SplitWordText
              as="h1"
              text={product.name}
              delay={0.2}
              stagger={0.04}
              className="font-display text-[clamp(2.1rem,3.6vw,3.1rem)] font-medium text-[#0A1E33] leading-[1.06]"
            />
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.56, delay: 0.3, ease: EXPO_EASE }}
              className="text-[15px] text-[#475569] leading-relaxed"
            >
              {product.fullDescription}
            </motion.p>
          </div>

          {/* Live Price, Stock & SKU Metadata */}
          <div className="space-y-2 pb-5 border-b border-[#E2E8F0]">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0A6AB8] tabular-nums">
                {selectedVariant?.priceMinor !== null && selectedVariant?.priceMinor !== undefined
                  ? (() => {
                      const applied = getAppliedBulkTier(quantity, selectedVariant.priceMinor);
                      return formatDisplayMoney(
                        applied ? applied.unitPriceMinor : selectedVariant.priceMinor,
                        displayCurrency
                      );
                    })()
                  : 'Quote on Request'}
              </p>
              {selectedVariant?.priceMinor != null && (
                <span className="text-xs text-[#64748B]">ex. VAT</span>
              )}
              {selectedVariant && selectedVariant.quantityAvailable > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                  In stock ({selectedVariant.quantityAvailable})
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B]">
              Code <span className="font-mono text-[#0A1E33]">{selectedVariant?.sku || product.sku}</span>
              {selectedVariant?.packSize ? ` · ${selectedVariant.packSize}` : ''}
              {product.nhsFrameworkRef ? ` · NHS Ref ${product.nhsFrameworkRef}` : ''}
            </p>
          </div>

          {/* Variant / Size Selector */}
          {product.variants.length > 1 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0A1E33]">
                Configuration / Size
              </p>
              <div className="space-y-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariant(v.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg border transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                      selectedVariant?.id === v.id
                        ? 'border-[#0A6AB8] bg-[#EEF4FB]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0A1E33]">{v.label}</p>
                      <p className="font-mono text-[11px] text-[#64748B] mt-0.5">
                        {v.sku}
                        {v.dimensions ? ` · ${v.dimensions}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#0A1E33] tabular-nums shrink-0">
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
            <span className="text-xs font-medium text-[#475569]">Quantity</span>
            <div className="inline-flex items-center border border-[#CBD5E1] rounded-md h-10 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full inline-flex items-center justify-center text-[#0A1E33] hover:bg-[#F8FAFC]"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-11 text-center font-mono text-sm text-[#0A1E33] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(500, q + 1))}
                className="w-10 h-full inline-flex items-center justify-center text-[#0A1E33] hover:bg-[#F8FAFC]"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Primary Actions: Direct Buy Now & Add to Cart */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            {isPricedOnline && (
              <button
                type="button"
                onClick={() => {
                  if (!selectedVariant) return;
                  onBuyNowVariant(product, selectedVariant, quantity, 'order');
                }}
                className="btn-curtain col-span-2 sm:flex-1 sm:min-w-[160px] h-12 px-6 rounded-full bg-[#0B4C8C] text-white text-sm font-semibold active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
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
              className={`h-12 px-5 sm:px-6 rounded-full text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                isPricedOnline
                  ? 'btn-outline-curtain border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] sm:flex-1 sm:min-w-[160px]'
                  : 'btn-curtain col-span-2 sm:flex-1 bg-[#0B4C8C] text-white'
              }`}
            >
              {isPricedOnline ? (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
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
              className={`h-12 px-5 rounded-full border text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#0A6AB8] bg-[#EEF4FB] text-[#0A6AB8]'
                  : 'border-[#D4DEEA] bg-white text-[#485E75] hover:border-[#0A6AB8]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          {/* Bulk Quantity Bracket Discount Table */}
          {isPricedOnline && selectedVariant?.priceMinor != null && (() => {
            const tiers = getBulkTiers(selectedVariant.priceMinor);
            const lowest = tiers[tiers.length - 1];
            return (
              <div className="space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A6AB8]">
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    From{' '}
                    <span className="font-mono">
                      {formatDisplayMoney(lowest.unitPriceMinor, displayCurrency)}
                    </span>{' '}
                    each when you buy in bulk
                  </span>
                </p>
                <div className="overflow-hidden rounded-xl border border-[#D4DEEA] bg-white">
                  <div className="grid grid-cols-3 bg-[#0B4C8C] text-white text-xs font-semibold px-4 py-2.5">
                    <span>Quantity</span>
                    <span className="text-center">Price each</span>
                    <span className="text-right">You save</span>
                  </div>
                  <div className="divide-y divide-[#E8EEF5]">
                    {tiers.map((tier) => {
                      const isActive = quantity >= tier.minQty;
                      return (
                        <button
                          key={tier.minQty}
                          type="button"
                          onClick={() => setQuantity(tier.minQty)}
                          className={`w-full grid grid-cols-3 items-center px-4 py-2.5 text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#EEF4FB] font-semibold text-[#0A1E33]'
                              : 'hover:bg-[#F8FAFD] text-[#0A1E33]'
                          }`}
                        >
                          <span className="text-left font-mono">{tier.label}</span>
                          <span className="text-center font-mono tabular-nums">
                            {formatDisplayMoney(tier.unitPriceMinor, displayCurrency)}
                          </span>
                          <span className="text-right font-semibold text-[#0A6AB8]">
                            {tier.discountPercent}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* F2 Medical Reference: 3-Card Service Trust Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F3F6FA] border border-[#D4DEEA] p-3.5 space-y-1">
              <Truck className="w-4 h-4 text-[#0A6AB8]" />
              <p className="text-xs font-semibold text-[#0A1E33]">Fast UK Dispatch</p>
              <p className="text-[11px] text-[#485E75] leading-snug">
                Direct from our Lancashire warehouse
              </p>
            </div>
            <div className="rounded-xl bg-[#F3F6FA] border border-[#D4DEEA] p-3.5 space-y-1">
              <PackageCheck className="w-4 h-4 text-[#0A6AB8]" />
              <p className="text-xs font-semibold text-[#0A1E33]">Free UK Delivery</p>
              <p className="text-[11px] text-[#485E75] leading-snug">
                On mainland UK orders over £150
              </p>
            </div>
            <div className="rounded-xl bg-[#F3F6FA] border border-[#D4DEEA] p-3.5 space-y-1">
              <Percent className="w-4 h-4 text-[#0A6AB8]" />
              <p className="text-xs font-semibold text-[#0A1E33]">Up to 20% Off</p>
              <p className="text-[11px] text-[#485E75] leading-snug">
                Multi-quantity bulk bracket savings
              </p>
            </div>
          </div>

          {/* Delivery Destination Selector */}
          <div className="p-4 rounded-lg bg-[#F3F6FA] border border-[#D4DEEA] space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pdp-destination"
                className="text-xs font-semibold text-[#0A1E33] inline-flex items-center gap-1.5"
              >
                <Globe2 className="w-3.5 h-3.5 text-[#0A6AB8]" />
                Delivery Destination
              </label>
              <div className="w-48 shrink-0">
                <CustomSelect
                  id="pdp-destination"
                  ariaLabel="Delivery destination"
                  value={selectedCountry}
                  onChange={onChangeCountry}
                  variant="compact"
                  align="right"
                  options={shippingZones.map((z) => ({
                    value: z.countryCode,
                    label: z.countryName,
                  }))}
                />
              </div>
            </div>
            {activeZone && (
              <p className="text-xs text-[#475569] leading-relaxed">
                {countryPermitted ? (
                  <span className="text-[#15803D] font-medium">
                    Online checkout available for {activeZone.countryName}.
                  </span>
                ) : (
                  <span className="text-[#92400E] font-medium">
                    Export quotation required for {activeZone.countryName}.
                  </span>
                )}{' '}
                {activeZone.estimatedDeliveryText}
              </p>
            )}
          </div>

          {/* Specifications Table Directly Inside Product Details */}
          <div className="pt-2 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#0A1E33]">
              Specifications
            </h2>
            <table className="w-full text-sm border-collapse border-t border-[#E2E8F0]">
              <tbody className="divide-y divide-[#EEF2F6]">
                {Object.entries(product.specs).map(([key, value]) => (
                  <tr key={key}>
                    <td className="py-2.5 pr-4 text-xs font-medium text-[#64748B] w-2/5 align-top">
                      {key}
                    </td>
                    <td className="py-2.5 text-xs sm:text-[13px] text-[#0A1E33]">{value}</td>
                  </tr>
                ))}
                {selectedVariant?.dimensions && (
                  <tr>
                    <td className="py-2.5 pr-4 text-xs font-medium text-[#64748B] align-top">
                      Selected Dimensions
                    </td>
                    <td className="py-2.5 text-xs sm:text-[13px] text-[#0A1E33]">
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
              className="px-4 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-medium text-[#0A1E33] hover:border-[#0A6AB8] transition-colors"
            >
              Ask about this instrument / Request IFU
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              className={`px-4 py-2 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                isCompared
                  ? 'border-[#0A6AB8] bg-[#EEF4FB] text-[#0A6AB8]'
                  : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0A6AB8]'
              }`}
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {isCompared ? 'In Comparison' : 'Compare'}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="pt-12 border-t border-[#D4DEEA] space-y-7">
          <SplitWordText
            as="h2"
            text="Related instruments"
            inView
            className="font-display text-2xl sm:text-3xl font-semibold text-[#0A1E33]"
          />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((item, idx) => (
              <StaggerItem key={item.id} index={idx}>
                <ProductCard
                  product={item}
                  displayCurrency={displayCurrency}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
                  isSaved={wishlistIds.includes(item.id)}
                  isCompared={compareIds.includes(item.id)}
                  onSelect={onSelectProduct}
                  onBuyNow={onBuyNowProduct}
                  onAddToCart={onAddToCart}
                  onToggleSave={onToggleSave}
                  onQuickView={onQuickView}
                  onToggleCompare={onToggleCompare}
                />
              </StaggerItem>
            ))}
          </div>
        </section>
      )}

      {recentlyViewedProducts.length > 0 && (
        <section className="pt-10 border-t border-[#E2E8F0] space-y-6">
          <SplitWordText
            as="h2"
            text="Recently viewed"
            inView
            className="font-display text-2xl font-bold text-[#0A1E33]"
          />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {recentlyViewedProducts.map((item, idx) => (
              <StaggerItem key={item.id} index={idx}>
                <ProductCard
                  product={item}
                  displayCurrency={displayCurrency}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
                  isSaved={wishlistIds.includes(item.id)}
                  isCompared={compareIds.includes(item.id)}
                  onSelect={onSelectProduct}
                  onBuyNow={onBuyNowProduct}
                  onAddToCart={onAddToCart}
                  onToggleSave={onToggleSave}
                  onQuickView={onQuickView}
                  onToggleCompare={onToggleCompare}
                />
              </StaggerItem>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
