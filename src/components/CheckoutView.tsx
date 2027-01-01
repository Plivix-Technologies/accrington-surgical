import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { getAppliedBulkTier } from '../shared/bulkPricing.ts';
import { formatMinorMoney } from '../shared/money.ts';
import type {
  AuthUser,
  BasketItem,
  CustomerType,
  Order,
  PaymentProvider,
  ShippingZone,
} from '../shared/types.ts';
import { api } from '../lib/api.ts';
import { CustomSelect } from './CustomSelect.tsx';

const BUYER_CLASS_OPTIONS = [
  { value: 'nhs_trust', label: 'NHS Trust / Public Healthcare' },
  { value: 'private_hospital', label: 'Private Hospital' },
  { value: 'clinic_practice', label: 'Clinical / GP Practice' },
  { value: 'dental_surgery', label: 'Dental Surgery' },
  { value: 'podiatry_clinic', label: 'Podiatry Clinic' },
  { value: 'veterinary', label: 'Veterinary Practice' },
  { value: 'distributor', label: 'Medical Distributor' },
  { value: 'other_unconfirmed', label: 'Other' },
];

interface CheckoutViewProps {
  items: BasketItem[];
  shippingZones: ShippingZone[];
  selectedCountry: string;
  onChangeCountry: (countryCode: string) => void;
  authUser: AuthUser | null;
  authToken: string | null;
  onClearOrderItems: () => void;
  onOrderComplete: (result: {
    order: Order;
    provider: PaymentProvider;
    proformaInstructions?: string;
  }) => void;
  onConvertToQuote: () => void;
  onGoCatalogue: () => void;
}

const STEPS = [
  { id: 1, label: 'Your Details' },
  { id: 2, label: 'Delivery Address' },
  { id: 3, label: 'Payment & Confirm' },
] as const;

export function CheckoutView({
  items,
  shippingZones,
  selectedCountry,
  onChangeCountry,
  authUser,
  authToken,
  onClearOrderItems,
  onOrderComplete,
  onConvertToQuote,
  onGoCatalogue,
}: CheckoutViewProps) {
  const topRef = useRef<HTMLDivElement | null>(null);
  const orderItems = useMemo(
    () => items.filter((i) => i.mode === 'order' && i.unitPriceMinor !== null),
    [items]
  );

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [customerType, setCustomerType] = useState<CustomerType>(
    authUser?.customerType || 'clinic_practice'
  );
  const [customerName, setCustomerName] = useState(authUser?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(authUser?.email || '');
  const [organizationName, setOrganizationName] = useState(authUser?.organizationName || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [countyState, setCountyState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [purchaseOrderNumber, setPurchaseOrderNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>('bank_transfer');
  const [idempotencyKey] = useState(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteData, setQuoteData] = useState<Awaited<ReturnType<typeof api.quoteCheckout>> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Synchronously anchor checkout to top on step changes without delayed jump timers
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    topRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
  }, [step]);

  // Recalculate authoritative server-side totals & destination eligibility
  useEffect(() => {
    if (orderItems.length === 0) {
      setQuoteData(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    api
      .quoteCheckout({
        items: orderItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        destinationCountry: selectedCountry,
        customerType,
      })
      .then((res) => {
        if (!cancelled) {
          setQuoteData(res);
          const readyStripe = res.availablePaymentMethods.find((m) => m.id === 'stripe' && m.ready);
          if (readyStripe) {
            setPaymentProvider('stripe');
          }
        }
      })
      .catch(() => {
        if (!cancelled) setQuoteData(null);
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderItems, selectedCountry, customerType]);

  if (orderItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0A1E33]">
          Your cart is empty
        </h1>
        <p className="mt-3 text-sm text-[#475569] max-w-lg mx-auto leading-relaxed">
          Browse our surgical instruments to add items for online checkout or formal quotation.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onGoCatalogue}
            className="px-5 py-2.5 rounded-md bg-[#0A6AB8] text-white text-sm font-semibold hover:bg-[#08396E] transition-colors"
          >
            Browse Catalogue
          </button>
          <button
            type="button"
            onClick={onConvertToQuote}
            className="px-5 py-2.5 rounded-md border border-[#CBD5E1] bg-white text-sm font-medium text-[#0A1E33] hover:border-[#0A6AB8] transition-colors"
          >
            Request a Quote
          </button>
        </div>
      </div>
    );
  }

  const handleStepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (step === 1) {
      if (!customerName.trim() || !customerEmail.trim()) {
        setSubmitError('Please enter your full name and confirmation email.');
        return;
      }
      if (quoteData && !quoteData.quote.eligible) {
        setSubmitError('Online checkout is not enabled for this destination. Please switch country or request a quote.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!line1.trim() || !city.trim() || !postalCode.trim()) {
        setSubmitError('Please complete your street address, city, and postcode.');
        return;
      }
      setStep(3);
      return;
    }

    // Step 3: Place authoritative server-validated order
    if (!quoteData?.quote.eligible) return;

    setSubmitting(true);
    try {
      const shippingAddress = {
        recipientName: customerName,
        organizationName: organizationName || undefined,
        line1,
        line2: line2 || undefined,
        city,
        countyState: countyState || undefined,
        postalCode,
        countryCode: selectedCountry,
      };

      const res = await api.createCheckoutSession(
        {
          items: orderItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          destinationCountry: selectedCountry,
          customerType,
          customerEmail,
          customerName,
          organizationName: organizationName || undefined,
          shippingAddress,
          billingAddress: shippingAddress,
          paymentProvider,
          purchaseOrderNumber: purchaseOrderNumber || undefined,
          notes: notes || undefined,
          idempotencyKey,
        },
        authToken
      );

      if (res.redirectUrl && (res.provider === 'stripe' || res.provider === 'paypal')) {
        onClearOrderItems();
        window.location.assign(res.redirectUrl);
        return;
      }

      onClearOrderItems();
      onOrderComplete({
        order: res.order,
        provider: res.provider,
        proformaInstructions: res.proformaInstructions,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const quote = quoteData?.quote;

  const orderSummaryContent = (
    <div className="space-y-4">
      <ul className="divide-y divide-[#E2E8F0] text-sm">
        {orderItems.map((item) => {
          const baseUnit = item.unitPriceMinor || 0;
          const applied = getAppliedBulkTier(item.quantity, baseUnit);
          const effectiveUnit = applied ? applied.unitPriceMinor : baseUnit;
          return (
            <li key={item.variantId} className="py-2.5 flex justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-[#0A1E33] text-xs sm:text-sm leading-snug">
                  {item.productName}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {item.variantLabel} &middot; Qty {item.quantity}
                  {applied ? ` · Bulk -${applied.discountPercent}%` : ''}
                </p>
              </div>
              <span className="font-mono text-xs text-[#0A1E33] tabular-nums shrink-0">
                {formatMinorMoney(effectiveUnit * item.quantity, item.currencyCode)}
              </span>
            </li>
          );
        })}
      </ul>

      {quoteLoading && !quote ? (
        <div className="min-h-[120px] flex items-center justify-center border-t border-[#E2E8F0] pt-3">
          <p className="text-xs text-[#64748B]">Calculating delivery &amp; VAT...</p>
        </div>
      ) : quote ? (
        <div className="space-y-2 border-t border-[#E2E8F0] pt-3 text-xs sm:text-sm">
          <div className="flex justify-between">
            <span className="text-[#475569]">Items Subtotal</span>
            <span className="font-mono text-[#0A1E33] tabular-nums">
              {formatMinorMoney(quote.subtotalMinor, quote.currencyCode)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#475569]">
              Delivery ({quote.destinationZone?.countryName || selectedCountry})
            </span>
            <span className="font-mono text-[#0A1E33] tabular-nums">
              {formatMinorMoney(quote.shippingMinor, quote.currencyCode)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#475569]">
              VAT / Tax ({((quote.destinationZone?.vatRateBps || 0) / 100).toFixed(0)}%)
            </span>
            <span className="font-mono text-[#0A1E33] tabular-nums">
              {formatMinorMoney(quote.taxMinor, quote.currencyCode)}
            </span>
          </div>
          <div className="flex justify-between pt-2.5 border-t border-[#CBD5E1] text-sm sm:text-base font-bold text-[#0A1E33]">
            <span>Total ({quote.currencyCode})</span>
            <span className="font-mono tabular-nums">
              {formatMinorMoney(quote.totalMinor, quote.currencyCode)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <div ref={topRef} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Clean Header & 3-Step Progress Bar (Form always sits right at the top!) */}
      <div className="mb-6 space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A1E33]">
            Checkout
          </h1>
          <button
            type="button"
            onClick={onGoCatalogue}
            className="text-xs font-semibold text-[#0A6AB8] hover:underline whitespace-nowrap"
          >
            Continue Shopping
          </button>
        </div>

        {/* Visual 3-Step Indicator */}
        <ol className="grid grid-cols-3 gap-2 sm:gap-3">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id < step) setStep(s.id);
                  }}
                  disabled={s.id > step}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                    active
                      ? 'border-[#0A6AB8] bg-[#EEF4FB] text-[#0A1E33]'
                      : done
                        ? 'border-[#CBD5E1] bg-white text-[#0A6AB8] cursor-pointer hover:bg-[#F8FAFC]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-mono font-semibold inline-flex items-center justify-center shrink-0 ${
                      active || done ? 'bg-[#0A6AB8] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {done ? <Check className="w-3 h-3" /> : s.id}
                  </span>
                  <span className="truncate">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Mobile Collapsible Order Summary Bar (stays compact so form is always FIRST!) */}
        <div className="lg:hidden bg-[#F3F6FA] border border-[#D4DEEA] rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#0A1E33]"
          >
            <span className="inline-flex items-center gap-1.5">
              Order Summary ({orderItems.reduce((a, b) => a + b.quantity, 0)} items)
              {mobileSummaryOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
            <span className="font-mono text-sm font-semibold text-[#0A6AB8] tabular-nums">
              {quote
                ? formatMinorMoney(quote.totalMinor, quote.currencyCode)
                : formatMinorMoney(
                    orderItems.reduce((a, i) => {
                      const base = i.unitPriceMinor || 0;
                      const applied = getAppliedBulkTier(i.quantity, base);
                      return a + (applied ? applied.unitPriceMinor : base) * i.quantity;
                    }, 0),
                    orderItems[0]?.currencyCode || 'GBP'
                  )}
            </span>
          </button>
          {mobileSummaryOpen && (
            <div className="px-4 pb-4 border-t border-[#D4DEEA] bg-white">{orderSummaryContent}</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Primary: Active Checkout Form Step (ALWAYS FIRST!) */}
        <form onSubmit={handleStepSubmit} className="lg:col-span-7 space-y-5">
          {step === 1 && (
            <section className="bg-white border border-[#D4DEEA] rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0A1E33]">
                Step 1: Contact &amp; Destination
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Recipient Full Name *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Dr. Sarah Ahmed"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-email" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Confirmation Email *
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="procurement@clinic.co.uk"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-country" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Delivery Country *
                  </label>
                  <CustomSelect
                    id="chk-country"
                    value={selectedCountry}
                    onChange={onChangeCountry}
                    options={shippingZones.map((z) => ({
                      value: z.countryCode,
                      label: z.countryName,
                      hint: z.onlineCheckoutEnabled ? z.currencyCode : 'Quote Only',
                    }))}
                  />
                </div>

                <div>
                  <label htmlFor="chk-ctype" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Buyer Classification *
                  </label>
                  <CustomSelect
                    id="chk-ctype"
                    value={customerType}
                    onChange={(val) => setCustomerType(val as CustomerType)}
                    options={BUYER_CLASS_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-org" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Organisation / Clinic (Optional)
                  </label>
                  <input
                    id="chk-org"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Royal Lancashire Trust"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-po" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Purchase Order No. (Optional)
                  </label>
                  <input
                    id="chk-po"
                    type="text"
                    value={purchaseOrderNumber}
                    onChange={(e) => setPurchaseOrderNumber(e.target.value)}
                    placeholder="PO-2026-0412"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm font-mono text-[#0A1E33]"
                  />
                </div>
              </div>

              {quote && !quote.eligible && (
                <div
                  role="alert"
                  className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] space-y-2"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Online checkout unavailable for this destination</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    {quote.blockingReasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={onConvertToQuote}
                    className="mt-1 inline-flex px-3.5 py-2 rounded-md bg-white border border-[#FCA5A5] text-[#991B1B] font-medium hover:bg-[#FEE2E2]"
                  >
                    Convert to International Quotation Enquiry
                  </button>
                </div>
              )}

              {submitError && (
                <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
                  {submitError}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={Boolean(quote && !quote.eligible)}
                  className="w-full sm:w-auto sm:min-w-[230px] h-11 px-6 rounded-md bg-[#0A6AB8] text-white text-sm font-semibold hover:bg-[#08396E] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Continue to Delivery Address
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="bg-white border border-[#D4DEEA] rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0A1E33]">
                Step 2: Delivery Address
              </h2>

              <div>
                <label htmlFor="chk-line1" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                  Street Address / Building *
                </label>
                <input
                  id="chk-line1"
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Unit 6a Petre Court, Petre Road"
                  className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                />
              </div>

              <div>
                <label htmlFor="chk-line2" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                  Department / Ward / Suite (Optional)
                </label>
                <input
                  id="chk-line2"
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Surgical Theatres Goods In"
                  className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    City / Town *
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Manchester"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-county" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    County / State
                  </label>
                  <input
                    id="chk-county"
                    type="text"
                    value={countyState}
                    onChange={(e) => setCountyState(e.target.value)}
                    placeholder="Lancashire"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-postcode" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                    Postcode / ZIP *
                  </label>
                  <input
                    id="chk-postcode"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="BB5 5JB"
                    className="w-full h-11 px-3.5 rounded-md border border-[#CBD5E1] bg-white text-sm font-mono text-[#0A1E33]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#0A1E33] mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Loading bay hours, CSSD reference, etc."
                  className="w-full p-3 rounded-md border border-[#CBD5E1] bg-white text-sm text-[#0A1E33]"
                />
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
                  {submitError}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-11 px-4 rounded-md border border-[#CBD5E1] bg-white text-sm font-medium text-[#0A1E33] hover:border-[#0A6AB8] inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-none sm:min-w-[230px] h-11 px-6 rounded-md bg-[#0A6AB8] text-white text-sm font-semibold hover:bg-[#08396E] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Continue to Payment
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="bg-white border border-[#D4DEEA] rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#0A1E33]">
                  Step 3: Payment &amp; Review
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Lock className="w-3.5 h-3.5 text-[#0A6AB8]" />
                  <span>Secure checkout</span>
                </span>
              </div>

              {/* Quick Review Card */}
              <div className="p-4 rounded-lg bg-[#F3F6FA] border border-[#D4DEEA] text-xs text-[#475569] space-y-1">
                <p>
                  <strong className="text-[#0A1E33]">{customerName}</strong> ({customerEmail})
                  {organizationName ? ` · ${organizationName}` : ''}
                </p>
                <p>
                  {line1}
                  {line2 ? `, ${line2}` : ''}, {city}
                  {countyState ? `, ${countyState}` : ''}, {postalCode}, {selectedCountry}
                </p>
              </div>

              <div className="space-y-3">
                {(quoteData?.availablePaymentMethods || []).map((method) => (
                  <label
                    key={method.id}
                    className={`block border rounded-lg p-4 transition-colors ${
                      !method.ready
                        ? 'border-[#E2E8F0] bg-[#F8FAFC] opacity-65 cursor-not-allowed'
                        : paymentProvider === method.id
                          ? 'border-[#0A6AB8] bg-[#EEF4FB] cursor-pointer'
                          : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentProvider"
                        value={method.id}
                        disabled={!method.ready}
                        checked={paymentProvider === method.id}
                        onChange={() => {
                          if (method.ready) setPaymentProvider(method.id);
                        }}
                        className="mt-1 accent-[#0A6AB8] disabled:cursor-not-allowed"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#0A1E33]">{method.label}</p>
                          {!method.ready && (
                            <span className="text-[11px] font-medium text-[#64748B]">
                              Unavailable
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#475569] mt-0.5">{method.description}</p>
                        <p className="text-[11px] text-[#64748B] mt-1">{method.statusNote}</p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              <div className="rounded-xl bg-[#EEF4FB] border border-[#C6DAF2] p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <span className="font-medium text-[#0A1E33]">
                  Direct settlement to Accrington Surgical’s UK business account
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-white text-[#1434CB] font-bold text-[10px]">VISA</span>
                  <span className="px-2 py-0.5 rounded bg-white text-[#EB001B] font-bold text-[10px]">Mastercard</span>
                  <span className="px-2 py-0.5 rounded bg-white text-[#003087] font-bold text-[10px]">PayPal</span>
                  <span className="px-2 py-0.5 rounded bg-[#FFB3C7] text-[#0B051D] font-bold text-[10px]">Klarna</span>
                  <span className="px-2 py-0.5 rounded bg-[#B2FCE4] text-[#0B051D] font-bold text-[10px]">Clearpay</span>
                </div>
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
                  {submitError}
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-11 px-4 rounded-md border border-[#CBD5E1] bg-white text-sm font-medium text-[#0A1E33] hover:border-[#0A6AB8] inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={!quote?.eligible || submitting}
                  className="flex-1 h-11 px-6 rounded-md bg-[#0A6AB8] text-white text-sm font-semibold hover:bg-[#08396E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting
                    ? 'Verifying & Creating Order...'
                    : paymentProvider === 'stripe'
                      ? 'Continue to Stripe Hosted Checkout'
                      : paymentProvider === 'paypal'
                        ? 'Continue to PayPal Checkout'
                        : 'Confirm B2B Proforma Order'}
                </button>
              </div>
            </section>
          )}
        </form>

        {/* Desktop Sticky Right Order Summary */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 bg-[#F3F6FA] border border-[#D4DEEA] rounded-xl p-6 space-y-5">
          <h2 className="font-display text-base font-bold text-[#0A1E33]">
            Order Summary
          </h2>

          {orderSummaryContent}

          {quote?.destinationZone && (
            <div className="pt-3 border-t border-[#D4DEEA] text-xs text-[#475569] space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-[#0A1E33] font-semibold">Delivery estimate:</strong>{' '}
                {quote.destinationZone.estimatedDeliveryText}
              </p>
              <p>
                <strong className="text-[#0A1E33] font-semibold">Taxes &amp; duties:</strong>{' '}
                {quote.destinationZone.taxAndDutiesNotice}
              </p>
            </div>
          )}

          <p className="flex items-start gap-2 text-[11px] text-[#64748B] leading-relaxed pt-2 border-t border-[#D4DEEA]">
            <ShieldCheck className="w-4 h-4 text-[#0A6AB8] shrink-0 mt-0.5" />
            <span>
              Prices, stock availability, and delivery costs are confirmed before your order is
              finalised. No payment card details are stored on our website.
            </span>
          </p>
        </aside>
      </div>
    </div>
  );
}
