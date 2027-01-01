import { Photo } from './Photo.tsx';
import { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, Minus, Plus, ShoppingBag, FileText, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getBulkTiers } from '../shared/bulkPricing.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product, ProductVariant } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';
import { EXPO_EASE } from './MotionPrimitives.tsx';

interface QuickViewModalProps {
  product: Product | null;
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  isSaved: boolean;
  onClose: () => void;
  onRequireAuth?: () => void;
  onAddToBasket: (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    mode: 'order' | 'quote'
  ) => void;
  onBuyNowVariant?: (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    mode: 'order' | 'quote'
  ) => void;
  onToggleSave: (productId: string) => void;
  onOpenFullPage: (slug: string) => void;
}

export function QuickViewModal({
  product,
  displayCurrency,
  isAuthenticated = false,
  isSaved,
  onClose,
  onRequireAuth,
  onAddToBasket,
  onBuyNowVariant,
  onToggleSave,
  onOpenFullPage,
}: QuickViewModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageId, setActiveImageId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    setSelectedVariantId(product.variants[0]?.id || '');
    const primary = product.images.find((i) => i.isPrimary) || product.images[0];
    setActiveImageId(primary?.id || '');
    setQuantity(1);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const selectedVariant = product
    ? product.variants.find((v) => v.id === selectedVariantId) || product.variants[0]
    : undefined;
  const activeImage = product
    ? product.images.find((i) => i.id === activeImageId) ||
      product.images.find((i) => i.isPrimary) ||
      product.images[0]
    : undefined;

  const isOnlineOrder = Boolean(
    product &&
      product.onlineSaleEnabled &&
      product.pricingMode === 'fixed_price' &&
      selectedVariant?.priceMinor !== null &&
      selectedVariant?.priceMinor !== undefined
  );

  const handleSelectVariant = (variantId: string) => {
    if (!product) return;
    setSelectedVariantId(variantId);
    const matchedImage = product.images.find((img) => img.variantId === variantId);
    if (matchedImage) setActiveImageId(matchedImage.id);
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="quickview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: EXPO_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#073566]/55 backdrop-blur-[5px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="quickview-panel"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.44, ease: EXPO_EASE }}
            className="bg-white border border-[#D4DEEA] rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-[0_36px_90px_-24px_rgba(7,53,102,0.52)] will-change-transform"
          >
        <div className="px-6 py-4 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <p className="text-xs text-[#64748B]">
            <span className="font-semibold text-[#0A6AB8]">{product.categoryName}</span> ·{' '}
            <span className="font-mono text-[#0A1E33]">{selectedVariant?.sku || product.sku}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-md inline-flex items-center justify-center text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0A1E33] cursor-pointer"
            aria-label="Close quick view"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left Studio Gallery with Curtain Aperture Reveal */}
          <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.62, delay: 0.08, ease: EXPO_EASE }}
            className="md:col-span-6 space-y-3 will-change-transform"
          >
            <div className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImage?.id || 'empty'}
                  initial={{ opacity: 0, scale: 1.04, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: EXPO_EASE }}
                >
                  <ProductImageFrame
                    image={activeImage}
                    productName={product.name}
                    aspectClass="aspect-[4/3]"
                    fit="contain"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageId(img.id)}
                    className={`w-16 h-14 rounded-md border bg-white p-1 shrink-0 overflow-hidden transition-colors ${
                      activeImage?.id === img.id
                        ? 'border-[#0A6AB8] ring-1 ring-[#0A6AB8]'
                        : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                    }`}
                    aria-label={img.caption || img.altText}
                  >
                    {img.url ? (
                      <Photo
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

          {/* Right Specifications & Purchase Controls */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.14, ease: EXPO_EASE }}
            className="md:col-span-6 flex flex-col"
          >
            <h2 className="font-display text-2xl sm:text-[28px] font-medium text-[#0A1E33] leading-[1.08]">
              {product.name}
            </h2>

            <p className="mt-2.5 text-sm text-[#475569] leading-relaxed">
              {product.shortDescription}
            </p>

            <div className="mt-5 pb-4 border-b border-[#E2E8F0] flex items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-2xl font-bold text-[#0A6AB8] tabular-nums">
                  {isOnlineOrder && !isAuthenticated
                    ? 'Log in to see price'
                    : isOnlineOrder && selectedVariant?.priceMinor != null
                    ? formatDisplayMoney(selectedVariant.priceMinor, displayCurrency)
                    : 'Quote on request'}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isOnlineOrder && !isAuthenticated
                    ? 'Accounts are free and show bulk discounts too'
                    : isOnlineOrder && selectedVariant?.priceMinor != null
                    ? `Excl. VAT and delivery. Bulk from ${formatDisplayMoney(
                        getBulkTiers(selectedVariant.priceMinor)[2].unitPriceMinor,
                        displayCurrency
                      )} (25+)`
                    : 'Bespoke / trade quotation prepared by our Lancashire team'}
                </p>
              </div>
              {selectedVariant && isOnlineOrder && (
                <p className="text-xs font-medium text-[#15803D] shrink-0">
                  {selectedVariant.quantityAvailable > 0
                    ? `${selectedVariant.quantityAvailable} in UK stock`
                    : 'Made to order'}
                </p>
              )}
            </div>

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div className="mt-5 space-y-2">
                <p className="text-xs font-semibold text-[#0A1E33]">
                  Select Variant / Size ({product.variants.length})
                </p>
                <div className="space-y-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-3 ${
                        selectedVariant?.id === v.id
                          ? 'border-[#0A6AB8] bg-[#EEF4FB] text-[#0A1E33]'
                          : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{v.label}</p>
                        <p className="font-mono text-[11px] text-[#64748B]">
                          {v.sku} {v.dimensions ? `· ${v.dimensions}` : ''}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#0A1E33] shrink-0 tabular-nums">
                        {v.priceMinor === null
                          ? 'Quote'
                          : isAuthenticated
                            ? formatDisplayMoney(v.priceMinor, displayCurrency)
                            : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Primary CTAs */}
            <div className="mt-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center border border-[#CBD5E1] rounded-md h-10 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-full inline-flex items-center justify-center hover:bg-[#F8FAFC]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(500, q + 1))}
                    className="w-9 h-full inline-flex items-center justify-center hover:bg-[#F8FAFC]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isOnlineOrder && isAuthenticated && onBuyNowVariant && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedVariant) return;
                      onClose();
                      onBuyNowVariant(product, selectedVariant, quantity, 'order');
                    }}
                    className="btn-curtain flex-1 min-w-[115px] h-11 px-5 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Buy Now
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!selectedVariant) return;
                    if (isOnlineOrder && !isAuthenticated) {
                      onClose();
                      onRequireAuth?.();
                      return;
                    }
                    onAddToBasket(
                      product,
                      selectedVariant,
                      quantity,
                      isOnlineOrder ? 'order' : 'quote'
                    );
                    onClose();
                  }}
                  className={`flex-1 min-w-[135px] h-11 px-5 rounded-full text-sm font-semibold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    isOnlineOrder && isAuthenticated && onBuyNowVariant
                      ? 'btn-outline-curtain border border-[#0B4C8C]/35 bg-white text-[#0B4C8C]'
                      : 'btn-curtain bg-[#0B4C8C] text-white'
                  }`}
                >
                  {isOnlineOrder && !isAuthenticated ? (
                    'Log in to buy'
                  ) : isOnlineOrder ? (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      Add to Cart
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      Add to Quote Request
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSave(product.id)}
                  className={`h-10 px-3 rounded-md border inline-flex items-center justify-center transition-colors ${
                    isSaved
                      ? 'bg-[#EEF4FB] border-[#0A6AB8] text-[#0A6AB8]'
                      : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0A6AB8]'
                  }`}
                  aria-label={isSaved ? 'Remove from saved list' : 'Save to list'}
                  title={isSaved ? 'Saved' : 'Save'}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onOpenFullPage(product.slug);
                  onClose();
                }}
                className="w-full py-2.5 text-xs font-semibold text-[#0A6AB8] hover:text-[#08396E] inline-flex items-center justify-center gap-1.5"
              >
                View full specifications, delivery &amp; documentation
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}
