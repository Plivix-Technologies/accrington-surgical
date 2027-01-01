import { useEffect, useState } from 'react';
import { Check, Eye, GitCompareArrows, Heart, ShoppingCart } from 'lucide-react';
import { getLowestBulkUnitPriceMinor } from '../shared/bulkPricing.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';
import { viewToPath } from '../lib/seo.ts';

interface ProductCardProps {
  product: Product;
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  isSaved?: boolean;
  isCompared?: boolean;
  onSelect: (slug: string) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  onRequireAuth?: () => void;
  onToggleSave?: (productId: string) => void;
  onQuickView?: (product: Product) => void;
  onToggleCompare?: (productId: string) => void;
}

export function ProductCard({
  product,
  displayCurrency,
  isSaved = false,
  isCompared = false,
  onSelect,
  onBuyNow,
  onAddToCart,
  onToggleSave,
  onQuickView,
  onToggleCompare,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 1600);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  const primaryImage = product.images.find((i) => i.isPrimary) || product.images[0];
  const secondaryImage = product.images.find(
    (i) => i.id !== primaryImage?.id && i.approvalStatus === 'approved' && Boolean(i.url)
  );
  const leadVariant = product.variants[0];
  const isFixedPriceOnline =
    product.onlineSaleEnabled &&
    product.pricingMode === 'fixed_price' &&
    leadVariant?.priceMinor !== null &&
    leadVariant?.priceMinor !== undefined;

  const isWidePhoto =
    primaryImage?.url?.includes('sterilisation-unit') ||
    primaryImage?.url?.includes('sterile-packs-web') ||
    primaryImage?.url?.includes('hero-slider');

  const outOfStock = isFixedPriceOnline && (leadVariant?.quantityAvailable ?? 0) <= 0;

  const handleAddClick = () => {
    if (!onAddToCart || outOfStock) return;
    onAddToCart(product);
    setJustAdded(true);
  };

  return (
    <article className="group card-lift bg-white border border-[#D4DEEA] hover:border-[#0A6AB8]/45 rounded-2xl overflow-hidden flex flex-col h-full">
      {/* Studio Image Aperture with Quiet Hover Quick Actions */}
      <div className="relative bg-white border-b border-[#E8EEF5] overflow-hidden">
        {(onToggleSave || onQuickView || onToggleCompare) && (
          <div className="absolute top-3 right-3 z-10 inline-flex items-center bg-white/95 backdrop-blur-xs border border-[#D4DEEA] rounded-full divide-x divide-[#E8EEF5] shadow-sm opacity-95 sm:opacity-0 sm:translate-y-1.5 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden">
            {onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(product.id)}
                aria-label={isSaved ? `Remove ${product.name} from saved list` : `Save ${product.name}`}
                aria-pressed={isSaved}
                title={isSaved ? 'Saved' : 'Save'}
                className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
                  isSaved ? 'text-[#0A6AB8] bg-[#EEF4FB]' : 'text-[#485E75] hover:text-[#0A6AB8]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 transition-transform duration-200 ${isSaved ? 'fill-current scale-110' : ''}`} />
              </button>
            )}
            {onQuickView && (
              <button
                type="button"
                onClick={() => onQuickView(product)}
                aria-label={`Quick view ${product.name}`}
                title="Quick View"
                className="w-8 h-8 flex items-center justify-center text-[#485E75] hover:text-[#0A6AB8] transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            )}
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(product.id)}
                aria-label={isCompared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`}
                aria-pressed={isCompared}
                title={isCompared ? 'In Comparison' : 'Compare'}
                className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
                  isCompared ? 'text-[#0A6AB8] bg-[#EEF4FB]' : 'text-[#485E75] hover:text-[#0A6AB8]'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <a
          href={viewToPath({ name: 'product', slug: product.slug })}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onSelect(product.slug);
          }}
          aria-label={`View details for ${product.name}`}
          className="block w-full text-left bg-white focus-visible:outline-none cursor-pointer"
        >
          <ProductImageFrame
            image={primaryImage}
            secondaryImage={secondaryImage}
            productName={product.name}
            aspectClass="aspect-square"
            fit={isWidePhoto ? 'cover' : 'contain'}
            hoverZoom
          />
        </a>
      </div>

      {/* Minimal Editorial Card Footer: Quiet Metadata + Title + Price + Cart / Buy Now */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <a
          href={viewToPath({ name: 'product', slug: product.slug })}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onSelect(product.slug);
          }}
          className="block text-left focus-visible:outline-none space-y-1 cursor-pointer"
        >
          <p className="text-[11px] font-medium text-[#485E75] truncate">
            {product.categoryName} · <span className="font-mono">{product.sku}</span>
          </p>
          <h3 className="font-sans text-[14px] sm:text-[14.5px] font-semibold text-[#0A1E33] leading-snug line-clamp-2 group-hover:text-[#0A6AB8] transition-colors duration-200">
            {product.name}
          </h3>
        </a>

        <div className="space-y-3 pt-0.5">
          <div className="space-y-0.5">
            <p className="font-mono text-[15px] sm:text-[16px] font-semibold text-[#0A1E33] tabular-nums">
              {isFixedPriceOnline
                ? formatDisplayMoney(leadVariant.priceMinor, displayCurrency)
                : 'Request a quote'}
              {isFixedPriceOnline && (
                <span className="ml-1.5 font-sans text-[10.5px] font-normal text-[#64748B]">
                  ex. VAT
                </span>
              )}
            </p>
            {isFixedPriceOnline && leadVariant?.priceMinor != null && (
              <p className="text-[11px] font-medium text-[#0A6AB8]">
                From{' '}
                <span className="font-mono">
                  {formatDisplayMoney(
                    getLowestBulkUnitPriceMinor(leadVariant.priceMinor),
                    displayCurrency
                  )}
                </span>{' '}
                each (save up to 20% in bulk)
              </p>
            )}
          </div>

          {isFixedPriceOnline && onAddToCart ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddClick}
                aria-label={`Add ${product.name} to cart`}
                className={`h-9 sm:h-10 px-2.5 rounded-full border text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-[0.97] transition-all duration-200 disabled:border-[#CBD5E1] disabled:text-[#94A3B8] cursor-pointer ${
                  justAdded
                    ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                    : 'btn-outline-curtain border-[#0B4C8C]/35 bg-white text-[#0B4C8C]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Added!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onBuyNow(product)}
                className="btn-curtain h-9 sm:h-10 px-2.5 rounded-full bg-[#0B4C8C] text-white text-[12px] font-semibold whitespace-nowrap active:scale-[0.97] disabled:bg-[#94A3B8] transition-all duration-200 cursor-pointer"
              >
                {outOfStock ? 'Out of Stock' : 'Buy Now'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(product)}
              className="btn-curtain w-full h-9 sm:h-10 px-3 rounded-full bg-[#0B4C8C] text-white text-[12.5px] font-semibold active:scale-[0.98] disabled:bg-[#94A3B8] transition-all duration-200 cursor-pointer"
            >
              {outOfStock ? 'Out of Stock' : isFixedPriceOnline ? 'Buy Now' : 'Request Quote'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
