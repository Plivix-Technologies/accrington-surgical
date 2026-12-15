import { Bookmark, FileText, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';

interface WishlistDrawerProps {
  open: boolean;
  products: Product[];
  displayCurrency: DisplayCurrency;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onSelectProduct: (slug: string) => void;
  onAddProductToBasket: (product: Product) => void;
  onAddAllToBasket: (products: Product[]) => void;
  onRequestQuoteForSaved: (products: Product[]) => void;
}

export function WishlistDrawer({
  open,
  products,
  displayCurrency,
  onClose,
  onRemove,
  onSelectProduct,
  onAddProductToBasket,
  onAddAllToBasket,
  onRequestQuoteForSaved,
}: WishlistDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#071A34]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Saved clinical requisition list"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#DCE4EF]">
        <div className="px-6 h-16 border-b border-[#E2E9F2] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#0E3B75]" />
            <h2 className="font-display text-lg font-semibold text-[#0B2A52]">
              Saved Requisition List ({products.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 inline-flex items-center justify-center rounded-md text-[#3B4C62] hover:bg-[#F3F6FA]"
            aria-label="Close saved requisition list"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {products.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-display text-base font-semibold text-[#0B2A52]">
                No instruments saved yet
              </p>
              <p className="text-sm text-[#4A5B70] leading-relaxed">
                Use the bookmark icon on any surgical instrument to assemble a theatre tray
                requisition list or tender shortlist.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EDF1F7]">
              {products.map((product) => {
                const img = product.images.find((i) => i.isPrimary) || product.images[0];
                const leadVariant = product.variants[0];
                const isOrderable =
                  product.onlineSaleEnabled &&
                  product.pricingMode === 'fixed_price' &&
                  leadVariant?.priceMinor !== null;

                return (
                  <li key={product.id} className="py-4 flex gap-3.5 items-start">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProduct(product.slug);
                        onClose();
                      }}
                      className="w-16 h-14 rounded-lg border border-[#E3EAF3] bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden"
                    >
                      {img?.url ? (
                        <img
                          src={img.url}
                          alt={img.altText || product.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="font-mono text-[10px] text-[#556478]">{product.sku}</span>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProduct(product.slug);
                          onClose();
                        }}
                        className="text-left text-sm font-semibold text-[#0B2A52] hover:text-[#0E3B75] leading-snug"
                      >
                        {product.name}
                      </button>
                      <p className="font-mono text-[11px] text-[#556478] mt-0.5">
                        {product.sku} ·{' '}
                        {isOrderable && leadVariant
                          ? formatDisplayMoney(leadVariant.priceMinor, displayCurrency)
                          : 'Quote on request'}
                      </p>

                      <div className="mt-2.5 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onAddProductToBasket(product)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0E3B75] hover:underline"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {isOrderable ? 'Add to basket' : 'Add to quote'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          className="inline-flex items-center gap-1 text-xs text-[#6B7A8F] hover:text-[#991B1B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {products.length > 0 && (
          <div className="p-6 border-t border-[#E2E9F2] bg-[#F8FAFD] space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onAddAllToBasket(products);
                onClose();
              }}
              className="w-full py-3 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] transition-colors inline-flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              Add All ({products.length}) to Basket
            </button>
            <button
              type="button"
              onClick={() => {
                onRequestQuoteForSaved(products);
                onClose();
              }}
              className="w-full py-2.5 rounded-md border border-[#C6D3E3] bg-white text-[#0B2A52] text-sm font-medium hover:bg-[#EEF3F9] transition-colors inline-flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Request Formal Quote for Saved List
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
