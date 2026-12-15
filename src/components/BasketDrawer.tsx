import { Minus, Plus, Trash2, X } from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { BasketItem } from '../shared/types.ts';

interface BasketDrawerProps {
  open: boolean;
  items: BasketItem[];
  displayCurrency: DisplayCurrency;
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
  onClose,
  onUpdateQty,
  onRemove,
  onProceedCheckout,
  onProceedQuote,
}: BasketDrawerProps) {
  if (!open) return null;

  const orderItems = items.filter((i) => i.mode === 'order' && i.unitPriceMinor !== null);
  const quoteItems = items.filter((i) => i.mode === 'quote' || i.unitPriceMinor === null);
  const orderSubtotalMinor = orderItems.reduce(
    (sum, item) => sum + (item.unitPriceMinor || 0) * item.quantity,
    0
  );
  const freeUkThresholdMinor = 25000; // £250.00 verified UK free delivery threshold
  const remainingForFreeMinor = Math.max(0, freeUkThresholdMinor - orderSubtotalMinor);
  const freeProgressPct = Math.min(100, Math.round((orderSubtotalMinor / freeUkThresholdMinor) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#071A34]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Procurement and order basket"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#DCE4EF]">
        <div className="px-6 h-16 border-b border-[#E2E9F2] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#0B2A52]">
            Basket ({items.reduce((acc, i) => acc + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 inline-flex items-center justify-center rounded-md text-[#3B4C62] hover:bg-[#F3F6FA]"
            aria-label="Close basket"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {orderItems.length > 0 && (
          <div className="px-6 py-3 bg-[#F8FAFD] border-b border-[#E6ECF4] space-y-1.5">
            <p className="text-xs text-[#3B4C62]">
              {remainingForFreeMinor > 0 ? (
                <>
                  Add{' '}
                  <strong className="font-mono text-[#0B2A52]">
                    {formatDisplayMoney(remainingForFreeMinor, displayCurrency)}
                  </strong>{' '}
                  more for free UK courier delivery
                </>
              ) : (
                <span className="font-medium text-[#1D5B42]">
                  You have unlocked free UK courier delivery
                </span>
              )}
            </p>
            <div className="w-full h-1.5 rounded-full bg-[#DCE4EF] overflow-hidden">
              <div
                className="h-full bg-[#0E3B75] transition-all duration-300"
                style={{ width: `${freeProgressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-base font-semibold text-[#0B2A52]">
                Your basket is currently empty
              </p>
              <p className="mt-2 text-sm text-[#4A5B70]">
                Browse the surgical catalogue to add instruments for online checkout or formal
                quotation.
              </p>
            </div>
          ) : (
            <>
              {orderItems.length > 0 && (
                <section>
                  <h3 className="text-xs font-semibold text-[#0E3B75] pb-2 border-b border-[#E6ECF4]">
                    Online Checkout Items ({orderItems.length})
                  </h3>
                  <ul className="divide-y divide-[#EDF1F7]">
                    {orderItems.map((item) => (
                      <li key={item.variantId} className="py-4 flex gap-3.5 items-start">
                        <div className="w-14 h-12 rounded-md border border-[#E3EAF3] bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="font-mono text-[9px] text-[#556478]">{item.sku}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0B2A52] leading-snug">
                                {item.productName}
                              </p>
                              <p className="text-xs text-[#556478] truncate">{item.variantLabel}</p>
                              <p className="font-mono text-[11px] text-[#556478] mt-0.5">{item.sku}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(item.variantId)}
                              className="p-1 text-[#556478] hover:text-[#991B1B]"
                              aria-label={`Remove ${item.productName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#CFD9E7] rounded">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.variantId, item.quantity - 1)}
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-9 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.variantId, item.quantity + 1)}
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <p className="font-mono text-sm font-semibold text-[#0B2A52] tabular-nums">
                              {formatDisplayMoney(
                                (item.unitPriceMinor || 0) * item.quantity,
                                displayCurrency
                              )}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {quoteItems.length > 0 && (
                <section>
                  <h3 className="text-xs font-semibold text-[#3B4C62] pb-2 border-b border-[#E6ECF4]">
                    Quotation Request Items ({quoteItems.length})
                  </h3>
                  <ul className="divide-y divide-[#EDF1F7]">
                    {quoteItems.map((item) => (
                      <li key={item.variantId} className="py-4 flex gap-3.5 items-start">
                        <div className="w-14 h-12 rounded-md border border-[#E3EAF3] bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="font-mono text-[9px] text-[#556478]">{item.sku}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0B2A52] leading-snug">
                                {item.productName}
                              </p>
                              <p className="text-xs text-[#556478] truncate">{item.variantLabel}</p>
                              <p className="font-mono text-[11px] text-[#556478] mt-0.5">{item.sku}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(item.variantId)}
                              className="p-1 text-[#556478] hover:text-[#991B1B]"
                              aria-label={`Remove ${item.productName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#CFD9E7] rounded">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.variantId, item.quantity - 1)}
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-9 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.variantId, item.quantity + 1)}
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F3F6FA]"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-xs text-[#556478]">Quote on request</span>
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
          <div className="p-6 border-t border-[#E2E9F2] bg-[#F8FAFD] space-y-3">
            {orderItems.length > 0 && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#4A5B70]">Items subtotal (excl. delivery &amp; VAT)</span>
                  <span className="font-mono font-semibold text-[#0B2A52] tabular-nums">
                    {formatDisplayMoney(orderSubtotalMinor, displayCurrency)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onProceedCheckout}
                  className="w-full py-3 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] transition-colors"
                >
                  Proceed to International Checkout
                </button>
              </>
            )}

            {quoteItems.length > 0 && (
              <button
                type="button"
                onClick={onProceedQuote}
                className={`w-full py-3 rounded-md text-sm font-semibold transition-colors ${
                  orderItems.length > 0
                    ? 'bg-white text-[#0B2A52] border border-[#C6D3E3] hover:bg-[#EEF3F9]'
                    : 'bg-[#0E3B75] text-white hover:bg-[#0B2A52]'
                }`}
              >
                Submit Quotation Request ({quoteItems.length})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
