import { GitCompareArrows, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';

interface CompareBarAndModalProps {
  products: Product[];
  modalOpen: boolean;
  displayCurrency: DisplayCurrency;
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
      {!modalOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl bg-[#0B2A52] text-white rounded-xl border border-white/15 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <GitCompareArrows className="w-4 h-4 text-[#93B9E8] shrink-0" />
            <div className="flex items-center gap-2 overflow-x-auto">
              {products.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded text-xs whitespace-nowrap"
                >
                  <span className="font-mono text-[11px] text-[#9BC0EE]">{p.sku}</span>
                  <span className="max-w-[110px] truncate">{p.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemove(p.id)}
                    aria-label={`Remove ${p.name} from compare`}
                    className="text-white/70 hover:text-white"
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
              className="px-2.5 py-1.5 text-xs text-[#C7D9EE] hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onOpenModal}
              className="px-4 py-1.5 rounded-md bg-white text-[#0B2A52] text-xs font-semibold hover:bg-[#EAF1FA] transition-colors"
            >
              Compare ({products.length}/3)
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Instrument Specification Comparison Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071A34]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Compare surgical instruments"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseModal();
          }}
        >
          <div className="bg-white border border-[#D4DFED] rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E2E9F2] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="w-5 h-5 text-[#0E3B75]" />
                <h2 className="font-display text-lg font-bold text-[#0B2A52]">
                  Side-by-Side Instrument Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseModal}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md text-[#3B4C62] hover:bg-[#F3F6FA]"
                aria-label="Close comparison modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-auto p-6">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#E2E9F2]">
                    <th className="py-3 pr-4 w-44 text-xs font-semibold text-[#556478] align-bottom">
                      Specification
                    </th>
                    {products.map((p) => {
                      const img = p.images.find((i) => i.isPrimary) || p.images[0];
                      return (
                        <th key={p.id} className="py-3 px-4 align-top">
                          <div className="space-y-2.5">
                            <div className="relative h-32 rounded-lg border border-[#E3EAF3] bg-white p-2 flex items-center justify-center overflow-hidden">
                              {img?.url ? (
                                <img
                                  src={img.url}
                                  alt={img.altText || p.name}
                                  className="w-full h-full object-contain"
                                />
                              ) : null}
                              <button
                                type="button"
                                onClick={() => onRemove(p.id)}
                                className="absolute top-1.5 right-1.5 p-1 rounded bg-white/90 border border-[#DCE4EF] text-[#556478] hover:text-[#991B1B]"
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
                              className="font-display text-sm font-semibold text-[#0B2A52] hover:text-[#0E3B75] text-left leading-snug"
                            >
                              {p.name}
                            </button>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7] text-xs">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">SKU Code</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 font-mono text-[#0B2A52]">
                        {p.sku}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">Specialty</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#4A5B70]">
                        {p.categoryName}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">Usage Type</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#4A5B70] capitalize">
                        {p.instrumentUsageType.replace('_', ' ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">Lead Dimensions</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#4A5B70]">
                        {p.variants[0]?.dimensions || 'See product sheet'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">Pack Size / Options</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#4A5B70]">
                        {p.variants[0]?.packSize || 'Standard'} ({p.variants.length}{' '}
                        {p.variants.length === 1 ? 'variant' : 'variants'})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">NHS Framework Ref</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 font-mono text-[#4A5B70]">
                        {p.nhsFrameworkRef || 'Enquire for framework'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#3B4C62]">Price ({displayCurrency})</td>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className="py-3 px-4 font-mono text-sm font-semibold text-[#0B2A52] tabular-nums"
                      >
                        {p.variants[0]?.priceMinor !== null && p.variants[0]?.priceMinor !== undefined
                          ? formatDisplayMoney(p.variants[0].priceMinor, displayCurrency)
                          : 'Quote on request'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-4 pr-4 font-semibold text-[#3B4C62]">Action</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            onQuickAction(p);
                            onCloseModal();
                          }}
                          className="w-full py-2 px-3 rounded-md bg-[#0E3B75] text-white text-xs font-medium hover:bg-[#0B2A52] inline-flex items-center justify-center gap-1.5"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {p.onlineSaleEnabled ? 'Add to Basket' : 'Add to Quote'}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
