import { Eye, GitCompareArrows, Heart } from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';

interface ProductCardProps {
  product: Product;
  displayCurrency: DisplayCurrency;
  isSaved?: boolean;
  isCompared?: boolean;
  onSelect: (slug: string) => void;
  onBuyNow: (product: Product) => void;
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
  onToggleSave,
  onQuickView,
  onToggleCompare,
}: ProductCardProps) {
  const primaryImage = product.images.find((i) => i.isPrimary) || product.images[0];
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

  return (
    <article className="group relative bg-white border border-[#DCE4EF] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-[#0E3B75]/55 hover:shadow-[0_14px_30px_-18px_rgba(11,42,82,0.22)]">
      {/* Subtle floating action icons (Save, Quick View, Compare) — zero card text clutter */}
      <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(product.id)}
            aria-label={isSaved ? `Remove ${product.name} from saved list` : `Save ${product.name}`}
            aria-pressed={isSaved}
            title={isSaved ? 'Saved in Requisition List' : 'Save to Requisition List'}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-colors shadow-xs ${
              isSaved
                ? 'bg-[#0E3B75] border-[#0E3B75] text-white'
                : 'bg-white/95 border-[#DCE4EF] text-[#4A5B70] hover:border-[#0E3B75] hover:text-[#0E3B75]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}

        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            title="Quick View"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border bg-white/95 border-[#DCE4EF] text-[#4A5B70] hover:border-[#0E3B75] hover:text-[#0E3B75] flex items-center justify-center transition-colors shadow-xs"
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
            title={isCompared ? 'In Comparison' : 'Compare Instrument'}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-colors shadow-xs ${
              isCompared
                ? 'bg-[#0E3B75] border-[#0E3B75] text-white'
                : 'bg-white/95 border-[#DCE4EF] text-[#4A5B70] hover:border-[#0E3B75] hover:text-[#0E3B75]'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Clickable product image opens full Product Detail Page */}
      <button
        type="button"
        onClick={() => onSelect(product.slug)}
        aria-label={`View details for ${product.name}`}
        className="block w-full text-left border-b border-[#EDF2F8] bg-white focus-visible:outline-none"
      >
        <ProductImageFrame
          image={primaryImage}
          productName={product.name}
          aspectClass="aspect-square"
          fit={isWidePhoto ? 'cover' : 'contain'}
          hoverZoom
        />
      </button>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => onSelect(product.slug)}
          className="text-left focus-visible:outline-none"
        >
          <h3 className="font-display text-[13px] sm:text-[15px] font-semibold text-[#0B2A52] leading-snug line-clamp-2 group-hover:text-[#0E3B75] transition-colors">
            {product.name}
          </h3>
        </button>

        <div className="space-y-2.5 pt-0.5">
          <p className="font-mono text-sm sm:text-lg font-bold text-[#0B2A52] tabular-nums">
            {isFixedPriceOnline
              ? formatDisplayMoney(leadVariant.priceMinor, displayCurrency)
              : 'Request a quote'}
          </p>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onBuyNow(product)}
            className="w-full py-2 sm:py-2.5 px-3 rounded-md bg-[#0E3B75] text-white text-xs font-semibold hover:bg-[#0B2A52] active:scale-[0.99] disabled:bg-[#9FB0C4] transition-all"
          >
            {outOfStock ? 'Out of Stock' : isFixedPriceOnline ? 'Buy Now' : 'Request Quote'}
          </button>
        </div>
      </div>
    </article>
  );
}
