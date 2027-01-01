import { useState } from 'react';
import { CheckCircle2, ClipboardCheck, Package, Search, Truck } from 'lucide-react';
import { api } from '../lib/api.ts';
import { formatMinorMoney } from '../shared/money.ts';
import type { OrderStatus, PublicOrderTracking } from '../shared/types.ts';
import { VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';

interface OrderTrackingViewProps {
  onContactSupport: () => void;
}

const TIMELINE_STEPS: Array<{ key: OrderStatus; label: string; desc: string }> = [
  {
    key: 'awaiting_payment',
    label: 'Order Registered',
    desc: 'Order reference generated and stock reserved.',
  },
  {
    key: 'paid',
    label: 'Payment Verified',
    desc: 'Payment or approved proforma remittance confirmed.',
  },
  {
    key: 'processing',
    label: 'QC & Packing',
    desc: 'Instruments inspected and packed in Accrington.',
  },
  {
    key: 'dispatched',
    label: 'Dispatched',
    desc: 'Handed to UK or international medical courier.',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    desc: 'Signed delivery at destination healthcare facility.',
  },
];

function getStepIndex(status: OrderStatus): number {
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export function OrderTrackingView({ onContactSupport }: OrderTrackingViewProps) {
  const [orderNumber, setOrderNumber] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracking, setTracking] = useState<PublicOrderTracking | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setTracking(null);
    try {
      const res = await api.lookupOrder({ orderNumber, customerEmail });
      setTracking(res.tracking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  const currentStep = tracking ? getStepIndex(tracking.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-wider text-[#0B4C8C]">
          Order Status &amp; Dispatch
        </p>
        <h1 className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight text-[#0A1E33]">
          Track an Accrington Surgical Order
        </h1>
        <p className="text-sm text-[#4A5B70] max-w-[62ch] leading-relaxed">
          Enter both your Accrington Surgical order reference (for example,{' '}
          <span className="font-mono text-[#0B4C8C]">AS-2026-1001</span>) and the email address used
          at checkout to inspect fulfilment progress.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="bg-[#F8FAFD] border border-[#D4DEEA] rounded-xl p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="track-order-number" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
            Order Reference Number
          </label>
          <input
            id="track-order-number"
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="AS-2026-1001"
            className="w-full h-10 px-3.5 rounded-md border border-[#C6D3E3] bg-white font-mono text-sm text-[#0B4C8C]"
          />
        </div>

        <div className="sm:col-span-5">
          <label htmlFor="track-order-email" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
            Checkout Email Address
          </label>
          <input
            id="track-order-email"
            type="email"
            required
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="procurement@hospital.nhs.uk"
            className="w-full h-10 px-3.5 rounded-md border border-[#C6D3E3] bg-white text-sm text-[#0B4C8C]"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 px-4 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold hover:bg-[#0B4C8C] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Checking...' : 'Track'}
          </button>
        </div>

        {error && (
          <p className="sm:col-span-12 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5">
            {error}
          </p>
        )}
      </form>

      {tracking && (
        <div className="bg-white border border-[#D4DEEA] rounded-xl overflow-hidden shadow-xs">
          <div className="px-6 py-5 bg-[#0B4C8C] text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-[#9BC0EE]">Verified Order Reference</p>
              <h2 className="font-display text-xl font-bold mt-0.5">{tracking.orderNumber}</h2>
            </div>
            <div className="text-left sm:text-right text-xs text-[#D3E2F4] space-y-0.5">
              <p>
                Destination:{' '}
                <strong className="text-white">
                  {tracking.destinationCity}, {tracking.destinationCountry}
                </strong>
              </p>
              <p>
                Placed: <span className="font-mono">{new Date(tracking.createdAt).toLocaleDateString('en-GB')}</span>
                {tracking.purchaseOrderNumber ? ` · PO: ${tracking.purchaseOrderNumber}` : ''}
              </p>
            </div>
          </div>

          {/* 5-Stage Dispatch Timeline */}
          <div className="p-6 sm:p-8 border-b border-[#E6ECF4]">
            {['cancelled', 'refunded', 'partially_refunded', 'disputed'].includes(tracking.status) ? (
              <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                Current status:{' '}
                <strong className="uppercase font-mono">{tracking.status.replace('_', ' ')}</strong>.
                Contact our Lancashire sales desk on{' '}
                <a href={VERIFIED_COMPANY_INFO.phoneHref} className="underline font-mono">
                  {VERIFIED_COMPANY_INFO.phoneDisplay}
                </a>{' '}
                if you need updated documentation.
              </div>
            ) : (
              <ol className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {TIMELINE_STEPS.map((step, idx) => {
                  const completed = idx <= currentStep;
                  const isCurrent = idx === currentStep;
                  return (
                    <li
                      key={step.key}
                      className={`p-3.5 rounded-lg border ${
                        isCurrent
                          ? 'border-[#0B4C8C] bg-[#F2F6FC]'
                          : completed
                            ? 'border-[#C8D8EC] bg-white'
                            : 'border-[#E6ECF4] bg-[#FAFBFD] opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {idx === 3 ? (
                          <Truck className={`w-4 h-4 ${completed ? 'text-[#0B4C8C]' : 'text-[#8B9BB0]'}`} />
                        ) : idx === 2 ? (
                          <Package className={`w-4 h-4 ${completed ? 'text-[#0B4C8C]' : 'text-[#8B9BB0]'}`} />
                        ) : idx === 1 ? (
                          <ClipboardCheck className={`w-4 h-4 ${completed ? 'text-[#0B4C8C]' : 'text-[#8B9BB0]'}`} />
                        ) : (
                          <CheckCircle2 className={`w-4 h-4 ${completed ? 'text-[#0B4C8C]' : 'text-[#8B9BB0]'}`} />
                        )}
                        <span className="font-display text-xs font-semibold text-[#0B4C8C]">
                          {step.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#556478] leading-relaxed">
                        {step.desc}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Itemized Summary */}
          <div className="p-6 sm:p-8 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#0B4C8C]">
              Order Line Items ({tracking.items.length})
            </h3>
            <ul className="divide-y divide-[#EDF1F7] text-sm">
              {tracking.items.map((item) => (
                <li key={item.skuSnapshot} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-[#0B4C8C]">{item.productNameSnapshot}</p>
                    <p className="text-xs text-[#556478]">
                      <span className="font-mono">{item.skuSnapshot}</span> · {item.variantLabelSnapshot} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-mono text-sm font-medium text-[#0B4C8C] tabular-nums">
                    {formatMinorMoney(item.lineTotalMinor, tracking.currencyCode)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-[#E6ECF4] flex flex-col items-end gap-1.5 text-sm">
              <div className="flex justify-between w-full max-w-xs text-[#4A5B70]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatMinorMoney(tracking.subtotalMinor, tracking.currencyCode)}
                </span>
              </div>
              <div className="flex justify-between w-full max-w-xs text-[#4A5B70]">
                <span>Shipping</span>
                <span className="font-mono tabular-nums">
                  {formatMinorMoney(tracking.shippingMinor, tracking.currencyCode)}
                </span>
              </div>
              <div className="flex justify-between w-full max-w-xs text-[#4A5B70]">
                <span>VAT / Tax</span>
                <span className="font-mono tabular-nums">
                  {formatMinorMoney(tracking.taxMinor, tracking.currencyCode)}
                </span>
              </div>
              <div className="flex justify-between w-full max-w-xs pt-2 border-t border-[#E6ECF4] font-semibold text-[#0B4C8C]">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatMinorMoney(tracking.totalMinor, tracking.currencyCode)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-[#E6ECF4] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#4A5B70]">
        <p>
          Need a copy of your VAT invoice, ETO batch sterilisation certificate, or courier airway bill?
        </p>
        <button
          type="button"
          onClick={onContactSupport}
          className="font-medium text-[#0B4C8C] hover:underline"
        >
          Contact Accrington Dispatch Desk
        </button>
      </div>
    </div>
  );
}
