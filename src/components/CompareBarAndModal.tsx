import { Photo } from './Photo.tsx';
import { GitCompareArrows, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';
import { EXPO_EASE } from './MotionPrimitives.tsx';

interface CompareBarAndModalProps {
  products: Product[];
  modalOpen: boolean;
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onRemove: (productId: string) => void;
  onClearAll: () => void;
  onSelectProduct: (slug: string) => void;
  onQuickAction: (product: Product) => void;
}

export function CompareBarAndModal({
  products,
  modalOpen,
  displayCurrency,
  isAuthenticated = false,
  onRequireAuth,
  onOpenModal,
  onCloseModal,
  onRemove,
  onClearAll,
  onSelectProduct,
  onQuickAction,
}: CompareBarAndModalProps) {
  if (products.length === 0) return null;

  return (
    <>
      {/* Subtle sticky bottom comparison tray */}
      <AnimatePresence>
        {!modalOpen && (
          <motion.div
            key="compare-tray"
            initial={{ opacity: 0, y: 28, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 24, x: '-50%' }}
            transition={{ duration: 0.32, ease: EXPO_EASE }}
            className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl bg-[#073566]/95 backdrop-blur-xl text-white rounded-full border border-white/15 shadow-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GitCompareArrows className="w-4 h-4 text-[#9ED0FF] shrink-0" />
              <div className="flex items-center gap-2 overflow-x-auto">
                {products.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full text-xs whitespace-nowrap"
                  >
                    <span className="font-mono text-[11px] text-[#9ED0FF]">{p.sku}</span>
                    <span className="max-w-[110px] truncate">{p.name}</span>
                    <button
                      type="button"
                      onClick={() => onRemove(p.id)}
                      aria-label={`Remove ${p.name} from compare`}
                      className="text-white/70 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClearAll}
                className="px-2.5 py-1.5 text-xs text-[#C8D8E8] hover:text-white cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onOpenModal}
                className="px-4 py-1.5 rounded-full bg-[#9ED0FF] text-[#073566] text-xs font-semibold hover:bg-white transition-colors cursor-pointer"
              >
                Compare ({products.length}/3)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side-by-Side Instrument Specification Comparison Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            key="compare-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EXPO_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#073566]/55 backdrop-blur-[3px]"
            role="dialog"
            aria-modal="true"
            aria-label="Compare surgical instruments"
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseModal();
            }}
          >
            <motion.div
              key="compare-modal-panel"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.3, ease: EXPO_EASE }}
              className="bg-white border border-[#D4DEEA] rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-white border-b border-[#E8EEF5] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <GitCompareArrows className="w-5 h-5 text-[#0A6AB8]" />
                  <h2 className="font-display text-2xl font-medium text-[#0A1E33]">
                    Instrument Comparison
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="h-9 w-9 inline-flex items-center justify-center rounded-full text-[#485E75] hover:bg-[#F3F6FA] hover:text-[#0A1E33] cursor-pointer"
                  aria-label="Close comparison modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-auto p-6">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-[#E8EEF5]">
                      <th className="py-3 pr-4 w-44 text-xs font-semibold text-[#485E75] align-bottom">
                        Specification
                      </th>
                      {products.map((p) => {
                        const img = p.images.find((i) => i.isPrimary) || p.images[0];
                        return (
                          <th key={p.id} className="py-3 px-4 align-top">
                            <div className="space-y-2.5">
                              <div className="relative h-32 rounded-2xl border border-[#E8EEF5] bg-white p-2 flex items-center justify-center overflow-hidden">
                                {img?.url ? (
                                  <Photo
                                    src={img.url}
                                    alt={img.altText || p.name}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => onRemove(p.id)}
                                  className="absolute top-2 right-2 p-1 rounded-full bg-white/95 border border-[#D4DEEA] text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                                  aria-label={`Remove ${p.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectProduct(p.slug);
                                  onCloseModal();
                                }}
                                className="font-sans text-sm font-semibold text-[#0A1E33] hover:text-[#0A6AB8] text-left leading-snug cursor-pointer"
                              >
                                {p.name}
                              </button>
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6] text-xs">
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">SKU Code</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-mono text-[#0A1E33]">
                          {p.sku}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">Department</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-3 px-4 text-[#485E75]">
                          {p.categoryName}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">Usage Type</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-3 px-4 text-[#485E75] capitalize">
                          {p.instrumentUsageType.replace('_', ' ')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">Lead Dimensions</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-3 px-4 text-[#485E75]">
                          {p.variants[0]?.dimensions || 'See product sheet'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">Pack Size / Options</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-3 px-4 text-[#485E75]">
                          {p.variants[0]?.packSize || 'Standard'} ({p.variants.length}{' '}
                          {p.variants.length === 1 ? 'variant' : 'variants'})
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">NHS Framework Ref</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-3 px-4 font-mono text-[#485E75]">
                          {p.nhsFrameworkRef || 'Enquire for framework'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-[#485E75]">Price ({displayCurrency})</td>
                      {products.map((p) => (
                        <td
                          key={p.id}
                          className="py-3 px-4 font-mono text-sm font-semibold text-[#0A1E33] tabular-nums"
                        >
                          {p.variants[0]?.priceMinor == null
                            ? 'Quote on request'
                            : isAuthenticated
                              ? formatDisplayMoney(p.variants[0].priceMinor, displayCurrency)
                            : 'Log in to see price'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-4 pr-4 font-semibold text-[#485E75]">Action</td>
                      {products.map((p) => (
                        <td key={p.id} className="py-4 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              if (p.onlineSaleEnabled && !isAuthenticated) onRequireAuth?.();
                              else onQuickAction(p);
                              onCloseModal();
                            }}
                            className="btn-curtain w-full py-2.5 px-3 rounded-md bg-[#0B4C8C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            {!p.onlineSaleEnabled ? 'Add to quote' : isAuthenticated ? 'Add to cart' : 'Log in to buy'}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
