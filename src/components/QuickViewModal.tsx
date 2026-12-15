import { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, Minus, Plus, ShoppingBag, FileText, X } from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product, ProductVariant } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';

interface QuickViewModalProps {
  product: Product | null;
  displayCurrency: DisplayCurrency;
  isSaved: boolean;
  onClose: () => void;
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
  isSaved,
  onClose,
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

  if (!product) return null;

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const activeImage =
    product.images.find((i) => i.id === activeImageId) ||
    product.images.find((i) => i.isPrimary) ||
    product.images[0];

  const isOnlineOrder =
    product.onlineSaleEnabled &&
    product.pricingMode === 'fixed_price' &&
    selectedVariant?.priceMinor !== null &&
    selectedVariant?.priceMinor !== undefined;

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantId(variantId);
    const matchedImage = product.images.find((img) => img.variantId === variantId);
    if (matchedImage) setActiveImageId(matchedImage.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071A34]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#D4DFED] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="px-6 py-4 border-b border-[#E6ECF4] flex items-center justify-between gap-4">
          <p className="text-xs text-[#556478]">
            <span className="font-medium text-[#0E3B75]">{product.categoryName}</span> ·{' '}
            <span className="font-mono">{selectedVariant?.sku || product.sku}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-md inline-flex items-center justify-center text-[#3B4C62] hover:bg-[#F3F6FA]"
            aria-label="Close quick view"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left Studio Gallery */}
          <div className="md:col-span-6 space-y-3">
            <div className="border border-[#E3EAF3] rounded-xl overflow-hidden bg-white">
              <ProductImageFrame
                image={activeImage}
                productName={product.name}
                aspectClass="aspect-[4/3]"
                fit="contain"
              />
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageId(img.id)}
                    className={`w-16 h-14 rounded-lg border bg-white p-1 shrink-0 overflow-hidden transition-colors ${
                      activeImage?.id === img.id
                        ? 'border-[#0E3B75] ring-1 ring-[#0E3B75]'
                        : 'border-[#DCE4EF] hover:border-[#0E3B75]/50'
                    }`}
                    aria-label={img.caption || img.altText}
                  >
                    {img.url ? (
                      <img src={img.url} alt={img.altText} className="w-full h-full object-contain" />
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Specifications & Purchase Controls */}
          <div className="md:col-span-6 flex flex-col">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2A52] leading-snug">
              {product.name}
            </h2>

            <p className="mt-2.5 text-sm text-[#4A5B70] leading-relaxed">
              {product.shortDescription}
            </p>

            <div className="mt-5 pb-4 border-b border-[#EDF1F7] flex items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-2xl font-bold text-[#0B2A52] tabular-nums">
                  {isOnlineOrder
                    ? formatDisplayMoney(selectedVariant.priceMinor, displayCurrency)
                    : 'Quote on request'}
                </p>
                <p className="text-xs text-[#556478] mt-0.5">
                  {isOnlineOrder
                    ? displayCurrency === 'GBP'
                      ? 'Excl. VAT & delivery · UK & EU online checkout available'
                      : `Indicative ${displayCurrency} display · Settles in verified store currency at checkout`
                    : 'Bespoke / trade quotation prepared by our Lancashire team'}
                </p>
              </div>
              {selectedVariant && isOnlineOrder && (
                <p className="text-xs font-medium text-[#1D5B42] shrink-0">
                  {selectedVariant.quantityAvailable > 0
                    ? `${selectedVariant.quantityAvailable} in UK stock`
                    : 'Made to order'}
                </p>
              )}
            </div>

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div className="mt-5 space-y-2">
                <p className="text-xs font-semibold text-[#0B2A52]">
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
                          ? 'border-[#0E3B75] bg-[#F2F6FC] text-[#0B2A52]'
                          : 'border-[#DCE4EF] hover:border-[#9CB3CF] text-[#314258]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{v.label}</p>
                        <p className="font-mono text-[11px] text-[#556478]">
                          {v.sku} {v.dimensions ? `· ${v.dimensions}` : ''}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-[#0B2A52] shrink-0 tabular-nums">
                        {v.priceMinor !== null
                          ? formatDisplayMoney(v.priceMinor, displayCurrency)
                          : 'Quote'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Primary CTAs */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#C6D3E3] rounded-md h-10 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-full inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(500, q + 1))}
                    className="w-9 h-full inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isOnlineOrder && onBuyNowVariant && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedVariant) return;
                      onClose();
                      onBuyNowVariant(product, selectedVariant, quantity, 'order');
                    }}
                    className="flex-1 h-10 px-4 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] transition-colors inline-flex items-center justify-center gap-1.5"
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
                      isOnlineOrder ? 'order' : 'quote'
                    );
                    onClose();
                  }}
                  className={`flex-1 h-10 px-4 rounded-md text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                    isOnlineOrder && onBuyNowVariant
                      ? 'border border-[#0E3B75] text-[#0E3B75] hover:bg-[#EEF4FC]'
                      : 'bg-[#0E3B75] text-white hover:bg-[#0B2A52]'
                  }`}
                >
                  {isOnlineOrder ? (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      Add to Basket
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
                      ? 'bg-[#EEF4FC] border-[#0E3B75] text-[#0E3B75]'
                      : 'border-[#C6D3E3] text-[#3B4C62] hover:bg-[#F3F6FA]'
                  }`}
                  aria-label={isSaved ? 'Remove from saved list' : 'Save to requisition list'}
                  title={isSaved ? 'Saved in Requisition List' : 'Save to Requisition List'}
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
                className="w-full py-2.5 text-xs font-medium text-[#0E3B75] hover:text-[#0B2A52] inline-flex items-center justify-center gap-1.5"
              >
                View full specifications, delivery &amp; documentation
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
