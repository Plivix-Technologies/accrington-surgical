import { Photo } from './Photo.tsx';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAppliedBulkTier } from '../shared/bulkPricing.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { BasketItem } from '../shared/types.ts';
import { EXPO_EASE } from './MotionPrimitives.tsx';

interface BasketDrawerProps {
  open: boolean;
  items: BasketItem[];
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onClose: () => void;
  onUpdateQty: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
  onProceedCheckout: () => void;
  onProceedQuote: () => void;
}

export function BasketDrawer({
  open,
  items,
  displayCurrency,
  isAuthenticated = false,
  onRequireAuth,
  onClose,
  onUpdateQty,
  onRemove,
  onProceedCheckout,
  onProceedQuote,
}: BasketDrawerProps) {
  const orderItems = items.filter((i) => i.mode === 'order' && i.unitPriceMinor !== null);
  const quoteItems = items.filter((i) => i.mode === 'quote' || i.unitPriceMinor === null);
  const orderSubtotalMinor = orderItems.reduce((sum, item) => {
    const base = item.unitPriceMinor || 0;
    const applied = getAppliedBulkTier(item.quantity, base);
    const effective = applied ? applied.unitPriceMinor : base;
    return sum + effective * item.quantity;
  }, 0);
  const bulkSavingsMinor = orderItems.reduce((sum, item) => {
    const base = item.unitPriceMinor || 0;
    const applied = getAppliedBulkTier(item.quantity, base);
    if (!applied) return sum;
    return sum + (base - applied.unitPriceMinor) * item.quantity;
  }, 0);
  const freeUkThresholdMinor = 15000; // £150.00 matches server-side UK shipping threshold
  const remainingForFreeMinor = Math.max(0, freeUkThresholdMinor - orderSubtotalMinor);
  const freeProgressPct = Math.min(100, Math.round((orderSubtotalMinor / freeUkThresholdMinor) * 100));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cart-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EXPO_EASE }}
          className="fixed inset-0 z-50 flex justify-end bg-[#073566]/50 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping cart"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="cart-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: EXPO_EASE }}
            className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#D4DEEA]"
          >
            <div className="px-6 h-16 bg-white border-b border-[#E8EEF5] flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium text-[#0A1E33]">
                Cart ({items.reduce((acc, i) => acc + i.quantity, 0)})
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="h-9 w-9 inline-flex items-center justify-center rounded-full text-[#485E75] hover:bg-[#F3F6FA] hover:text-[#0A1E33] transition-colors cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isAuthenticated && orderItems.length > 0 && (
              <div className="px-6 py-3.5 bg-[#F3F6FA] border-b border-[#D4DEEA] space-y-2">
                <p className="text-xs text-[#485E75]">
                  {remainingForFreeMinor > 0 ? (
                    <>
                      Add{' '}
                      <strong className="font-mono text-[#0A1E33]">
                        {formatDisplayMoney(remainingForFreeMinor, displayCurrency)}
                      </strong>{' '}
                      more for free UK courier delivery
                    </>
                  ) : (
                    <span className="font-medium text-[#15803D]">
                      Free UK courier delivery applied
                    </span>
                  )}
                </p>
                <div className="w-full h-1.5 rounded-full bg-[#D4DEEA] overflow-hidden">
                  <div
                    className="h-full bg-[#0A6AB8] transition-all duration-300"
                    style={{ width: `${freeProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="font-display text-2xl font-medium text-[#0A1E33]">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-[#485E75] leading-relaxed max-w-xs mx-auto">
                    Browse our surgical catalogue to add instruments for online checkout or formal
                    quotation.
                  </p>
                </div>
              ) : (
                <>
                  {orderItems.length > 0 && (
                    <section>
                      <h3 className="text-xs font-semibold text-[#0A6AB8] pb-2 border-b border-[#E8EEF5]">
                        Online Checkout Items ({orderItems.length})
                      </h3>
                      <ul className="divide-y divide-[#EEF2F6]">
                        {orderItems.map((item) => {
                          const baseUnit = item.unitPriceMinor || 0;
                          const appliedTier = getAppliedBulkTier(item.quantity, baseUnit);
                          const effectiveUnit = appliedTier ? appliedTier.unitPriceMinor : baseUnit;
                          return (
                            <li key={item.variantId} className="py-4 flex gap-3.5 items-start">
                              <div className="w-14 h-12 rounded-xl border border-[#E8EEF5] bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                {item.imageUrl ? (
                                  <Photo
                                    src={item.imageUrl}
                                    alt={item.productName}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <span className="font-mono text-[9px] text-[#485E75]">{item.sku}</span>
                                )}
                              </div>
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#0A1E33] leading-snug">
                                      {item.productName}
                                    </p>
                                    <p className="text-xs text-[#485E75] truncate">{item.variantLabel}</p>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                      <p className="font-mono text-[11px] text-[#64748B]">{item.sku}</p>
                                      {appliedTier && (
                                        <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0B4C8C] text-[10px] font-semibold">
                                          Bulk -{appliedTier.discountPercent}%
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onRemove(item.variantId)}
                                    className="p-1 text-[#64748B] hover:text-[#B91C1C] transition-colors cursor-pointer"
                                    aria-label={`Remove ${item.productName}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <div className="inline-flex items-center border border-[#D4DEEA] rounded-full bg-white overflow-hidden">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(item.variantId, item.quantity - 1)}
                                      className="w-8 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA] cursor-pointer"
                                      aria-label="Decrease quantity"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="w-8 text-center font-mono text-xs tabular-nums">
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onUpdateQty(item.variantId, item.quantity + 1)}
                                      className="w-8 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA] cursor-pointer"
                                      aria-label="Increase quantity"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {isAuthenticated && (
                                  <div className="text-right">
                                    {appliedTier && (
                                      <p className="font-mono text-[10px] text-[#64748B] line-through tabular-nums">
                                        {formatDisplayMoney(baseUnit * item.quantity, displayCurrency)}
                                      </p>
                                    )}
                                    <p className="font-mono text-sm font-medium text-[#0A1E33] tabular-nums">
                                      {formatDisplayMoney(effectiveUnit * item.quantity, displayCurrency)}
                                    </p>
                                  </div>
                                  )}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}

                  {quoteItems.length > 0 && (
                    <section>
                      <h3 className="text-xs font-semibold text-[#485E75] pb-2 border-b border-[#E8EEF5]">
                        Quotation Request Items ({quoteItems.length})
                      </h3>
                      <ul className="divide-y divide-[#EEF2F6]">
                        {quoteItems.map((item) => (
                          <li key={item.variantId} className="py-4 flex gap-3.5 items-start">
                            <div className="w-14 h-12 rounded-xl border border-[#E8EEF5] bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                              {item.imageUrl ? (
                                <Photo
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <span className="font-mono text-[9px] text-[#485E75]">{item.sku}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#0A1E33] leading-snug">
                                    {item.productName}
                                  </p>
                                  <p className="text-xs text-[#485E75] truncate">{item.variantLabel}</p>
                                  <p className="font-mono text-[11px] text-[#64748B] mt-0.5">{item.sku}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemove(item.variantId)}
                                  className="p-1 text-[#64748B] hover:text-[#B91C1C] transition-colors cursor-pointer"
                                  aria-label={`Remove ${item.productName}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="inline-flex items-center border border-[#D4DEEA] rounded-full bg-white overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.variantId, item.quantity - 1)}
                                    className="w-8 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA] cursor-pointer"
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.variantId, item.quantity + 1)}
                                    className="w-8 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA] cursor-pointer"
                                    aria-label="Increase quantity"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                                <span className="text-xs text-[#485E75]">Quote on request</span>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-[#D4DEEA] bg-[#F3F6FA] space-y-3">
                {orderItems.length > 0 && !isAuthenticated && (
                  <>
                    <p className="text-sm text-[#485E75]">
                      Log in to see prices and check out. Your cart will still be here.
                    </p>
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="btn-curtain w-full cursor-pointer rounded-md bg-[#0B4C8C] py-3 text-sm font-semibold text-white"
                    >
                      Log in to check out
                    </button>
                  </>
                )}
                {orderItems.length > 0 && isAuthenticated && (
                  <>
                    {bulkSavingsMinor > 0 && (
                      <div className="flex items-center justify-between text-xs text-[#15803D] font-medium">
                        <span>Bulk quantity discount saved</span>
                        <span className="font-mono tabular-nums">
                          -{formatDisplayMoney(bulkSavingsMinor, displayCurrency)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#485E75]">Subtotal (excl. delivery &amp; VAT)</span>
                      <span className="font-mono font-semibold text-[#0A1E33] tabular-nums">
                        {formatDisplayMoney(orderSubtotalMinor, displayCurrency)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onProceedCheckout}
                      className="btn-curtain w-full py-3 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
                    >
                      Proceed to Checkout
                    </button>
                  </>
                )}

                {quoteItems.length > 0 && (
                  <button
                    type="button"
                    onClick={onProceedQuote}
                    className={`w-full py-3 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                      orderItems.length > 0
                        ? 'btn-outline-curtain bg-white text-[#0B4C8C] border border-[#0B4C8C]/35'
                        : 'btn-curtain bg-[#0B4C8C] text-white'
                    }`}
                  >
                    Submit Quotation Request ({quoteItems.length})
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
