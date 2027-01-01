import { Photo } from './Photo.tsx';
import { Bookmark, FileText, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';
import { EXPO_EASE } from './MotionPrimitives.tsx';

interface WishlistDrawerProps {
  open: boolean;
  products: Product[];
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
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
  isAuthenticated = false,
  onRequireAuth,
  onClose,
  onRemove,
  onSelectProduct,
  onAddProductToBasket,
  onAddAllToBasket,
  onRequestQuoteForSaved,
}: WishlistDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="wishlist-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EXPO_EASE }}
          className="fixed inset-0 z-50 flex justify-end bg-[#073566]/50 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-label="Saved instruments"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="wishlist-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: EXPO_EASE }}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#D4DEEA]"
          >
            <div className="px-6 h-16 bg-white border-b border-[#E8EEF5] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#0A6AB8]" />
                <h2 className="font-display text-2xl font-medium text-[#0A1E33]">
                  Saved ({products.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-9 w-9 inline-flex items-center justify-center rounded-full text-[#485E75] hover:bg-[#F3F6FA] hover:text-[#0A1E33] transition-colors cursor-pointer"
                aria-label="Close saved list"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {products.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="font-display text-2xl font-medium text-[#0A1E33]">
                    No instruments saved yet
                  </p>
                  <p className="text-sm text-[#485E75] leading-relaxed max-w-xs mx-auto">
                    Click the heart icon on any surgical instrument to keep a handy list for your
                    theatre tray or quote request.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#EEF2F6]">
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
                          className="w-16 h-14 rounded-xl border border-[#E8EEF5] bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                        >
                          {img?.url ? (
                            <Photo
                              src={img.url}
                              alt={img.altText || product.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="font-mono text-[10px] text-[#485E75]">{product.sku}</span>
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProduct(product.slug);
                              onClose();
                            }}
                            className="text-left text-sm font-semibold text-[#0A1E33] hover:text-[#0A6AB8] leading-snug cursor-pointer"
                          >
                            {product.name}
                          </button>
                          <p className="font-mono text-[11px] text-[#485E75] mt-0.5">
                            {product.sku}
                            {!isOrderable
                              ? ', quote on request'
                              : isAuthenticated
                                ? `, ${formatDisplayMoney(leadVariant?.priceMinor, displayCurrency)}`
                                : ''}
                          </p>

                          <div className="mt-2.5 flex items-center gap-3.5">
                            <button
                              type="button"
                              onClick={() =>
                                isOrderable && !isAuthenticated
                                  ? onRequireAuth?.()
                                  : onAddProductToBasket(product)
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A6AB8] hover:underline cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              {!isOrderable ? 'Add to quote' : isAuthenticated ? 'Add to cart' : 'Log in to see price'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(product.id)}
                              className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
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
              <div className="p-6 border-t border-[#D4DEEA] bg-[#F3F6FA] space-y-2.5">
                {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    onAddAllToBasket(products);
                    onClose();
                  }}
                  className="btn-curtain w-full py-3 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add All ({products.length}) to Cart
                </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onRequestQuoteForSaved(products);
                    onClose();
                  }}
                  className="btn-outline-curtain w-full py-2.5 rounded-md border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  Request Quote for Saved List
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
