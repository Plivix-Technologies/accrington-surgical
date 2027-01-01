import { useEffect, useState } from 'react';
import { Check, Eye, Heart } from 'lucide-react';
import { getLowestBulkUnitPriceMinor } from '../shared/bulkPricing.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';
import { ProductImageFrame } from './ProductImageFrame.tsx';
import { NavLink } from './NavLink.tsx';
import { PAGE_PHOTO_SIZES, preloadPhoto } from './Photo.tsx';

interface ProductCardProps {
  key?: string;
  product: Product;
  displayCurrency: DisplayCurrency;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  isSaved?: boolean;
  onSelect: (slug: string) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
}

export function ProductCard({
  product,
  displayCurrency,
  isAuthenticated,
  onRequireAuth,
  isSaved = false,
  onSelect,
  onBuyNow,
  onAddToCart,
  onToggleSave,
  onQuickView,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 1600);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  const primaryImage = product.images.find((i) => i.isPrimary) || product.images[0];
  const leadVariant = product.variants[0];
  const priceMinor = leadVariant?.priceMinor ?? null;
  const isFixedPriceOnline =
    product.onlineSaleEnabled && product.pricingMode === 'fixed_price' && priceMinor !== null;
  const outOfStock = isFixedPriceOnline && (leadVariant?.quantityAvailable ?? 0) <= 0;

  // Room and packaging photos fill the frame; instruments on white sit inside it.
  const isScenePhoto = /sterilisation-unit|sterile-packs-web|hero-slider|hero-instruments/.test(
    primaryImage?.url || ''
  );

  const buttonBase =
    'h-11 w-full cursor-pointer rounded-md px-2 text-[13px] font-semibold transition-colors sm:text-sm';
  const solid = `btn-curtain ${buttonBase} bg-[#0B4C8C] text-white disabled:cursor-not-allowed disabled:bg-[#94A3B8]`;
  const outline = `btn-outline-curtain ${buttonBase} border border-[#0B4C8C]/45 bg-white text-[#0B4C8C]`;

  return (
    <article className="group relative flex h-full flex-col">
      <div className="absolute right-2 top-2 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from saved list` : `Save ${product.name}`}
          aria-pressed={isSaved}
          title={isSaved ? 'Saved' : 'Save'}
          className={`icon-btn flex h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-white/90 transition-colors hover:text-[#0A6AB8] ${
            isSaved ? 'text-[#0A6AB8]' : 'text-[#5A6E82]'
          }`}
        >
          <Heart className={`h-[18px] w-[18px] ${isSaved ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Quick view ${product.name}`}
          title="Quick view"
          className="icon-btn hidden h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-white/90 text-[#5A6E82] opacity-0 transition-opacity hover:text-[#0A6AB8] focus-visible:opacity-100 group-hover:opacity-100 lg:flex"
        >
          <Eye className="h-[18px] w-[18px]" />
        </button>
      </div>

      <NavLink
        to={{ name: 'product', slug: product.slug }}
        onNavigate={() => onSelect(product.slug)}
        className="group block"
        onPointerEnter={() => preloadPhoto(primaryImage?.url, PAGE_PHOTO_SIZES)}
      >
        <div className="overflow-hidden rounded-lg bg-white">
          <ProductImageFrame
            image={primaryImage}
            productName={product.name}
            aspectClass="aspect-square"
            fit={isScenePhoto ? 'cover' : 'contain'}
            sizes="(min-width: 1024px) 320px, 50vw"
            hoverZoom
            cardSlug={product.slug}
          />
        </div>
        <h3 className="mt-3 text-[14px] font-semibold leading-snug text-[#0A1E33] underline-offset-4 group-hover:text-[#0A6AB8] sm:text-[16px]">
          {product.name}
        </h3>
        <p className="mt-1 text-[13px] text-[#5A6E82]">Code {product.sku}</p>
      </NavLink>

      <div className="mt-auto pt-3">
        {!isFixedPriceOnline ? (
          <>
            <p className="mb-2.5 text-[15px] text-[#485E75]">Priced to order</p>
            <button type="button" onClick={() => onBuyNow(product)} className={outline}>
              Ask for a quote
            </button>
          </>
        ) : !isAuthenticated ? (
          <button type="button" onClick={onRequireAuth} className={outline}>
            Log in to see price
          </button>
        ) : (
          <>
            <p className="text-lg font-semibold tabular-nums text-[#0A1E33]">
              {formatDisplayMoney(priceMinor, displayCurrency)}{' '}
              <span className="text-[13px] font-normal text-[#5A6E82]">ex. VAT</span>
            </p>
            <p className="mb-2.5 text-[13px] text-[#0A6AB8]">
              {formatDisplayMoney(getLowestBulkUnitPriceMinor(priceMinor), displayCurrency)} each for
              25 or more
            </p>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product);
                setJustAdded(true);
              }}
              className={solid}
            >
              {outOfStock ? (
                'Out of stock'
              ) : justAdded ? (
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4" /> Added
                </span>
              ) : (
                'Add to cart'
              )}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
