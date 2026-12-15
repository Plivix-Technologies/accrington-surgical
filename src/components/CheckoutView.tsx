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
    authUser?.customerType || 'nhs_trust'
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
        <h1 className="font-display text-2xl font-bold text-[#0B2A52]">
          Your checkout basket is empty
        </h1>
        <p className="mt-3 text-sm text-[#4A5B70] max-w-lg mx-auto leading-relaxed">
          Browse our verified surgical instruments to add items for online checkout or formal
          quotation.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onGoCatalogue}
            className="px-5 py-2.5 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52]"
          >
            Browse Catalogue
          </button>
          <button
            type="button"
            onClick={onConvertToQuote}
            className="px-5 py-2.5 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B2A52] hover:bg-[#F5F7FA]"
          >
            Submit Quotation Enquiry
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
      <ul className="divide-y divide-[#E2E9F2] text-sm">
        {orderItems.map((item) => (
          <li key={item.variantId} className="py-2.5 flex justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-[#0B2A52] text-xs sm:text-sm leading-snug">
                {item.productName}
              </p>
              <p className="text-[11px] text-[#556478]">
                {item.variantLabel} &middot; Qty {item.quantity}
              </p>
            </div>
            <span className="font-mono text-xs text-[#0B2A52] tabular-nums shrink-0">
              {formatMinorMoney((item.unitPriceMinor || 0) * item.quantity, item.currencyCode)}
            </span>
          </li>
        ))}
      </ul>

      {quoteLoading && !quote ? (
        <div className="min-h-[120px] flex items-center justify-center border-t border-[#DCE4EF] pt-3">
          <p className="text-xs text-[#556478]">Calculating server-verified delivery &amp; VAT...</p>
        </div>
      ) : quote ? (
        <div className="space-y-2 border-t border-[#DCE4EF] pt-3 text-xs sm:text-sm">
          <div className="flex justify-between">
            <span className="text-[#4A5B70]">Items Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatMinorMoney(quote.subtotalMinor, quote.currencyCode)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#4A5B70]">
              Delivery ({quote.destinationZone?.countryName || selectedCountry})
            </span>
            <span className="font-mono tabular-nums">
              {formatMinorMoney(quote.shippingMinor, quote.currencyCode)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#4A5B70]">
              VAT / Tax ({((quote.destinationZone?.vatRateBps || 0) / 100).toFixed(0)}%)
            </span>
            <span className="font-mono tabular-nums">
              {formatMinorMoney(quote.taxMinor, quote.currencyCode)}
            </span>
          </div>
          <div className="flex justify-between pt-2.5 border-t border-[#CBD6E5] text-sm sm:text-base font-bold text-[#0B2A52]">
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
      {/* Compact Header & 3-Step Progress Bar (Form always sits right at the top!) */}
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#0E3B75]">
              Secure Checkout
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2A52]">
              Complete Your Order
            </h1>
          </div>
          <button
            type="button"
            onClick={onGoCatalogue}
            className="text-xs font-medium text-[#0E3B75] hover:underline whitespace-nowrap"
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
                      ? 'border-[#0E3B75] bg-[#EEF4FC] text-[#0B2A52]'
                      : done
                        ? 'border-[#C5D8EC] bg-white text-[#0E3B75] cursor-pointer hover:bg-[#F8FAFD]'
                        : 'border-[#E6ECF4] bg-[#FAFBFD] text-[#8392A5] cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-mono font-semibold inline-flex items-center justify-center shrink-0 ${
                      active || done ? 'bg-[#0E3B75] text-white' : 'bg-[#DCE4EF] text-[#556478]'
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
        <div className="lg:hidden bg-[#F8FAFD] border border-[#DCE4EF] rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#0B2A52]"
          >
            <span className="inline-flex items-center gap-1.5">
              Order Summary ({orderItems.reduce((a, b) => a + b.quantity, 0)} items)
              {mobileSummaryOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
            <span className="font-mono text-sm text-[#0E3B75] tabular-nums">
              {quote
                ? formatMinorMoney(quote.totalMinor, quote.currencyCode)
                : formatMinorMoney(
                    orderItems.reduce((a, i) => a + (i.unitPriceMinor || 0) * i.quantity, 0),
                    orderItems[0]?.currencyCode || 'GBP'
                  )}
            </span>
          </button>
          {mobileSummaryOpen && (
            <div className="px-4 pb-4 border-t border-[#E2E9F2]">{orderSummaryContent}</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Primary: Active Checkout Form Step (ALWAYS FIRST!) */}
        <form onSubmit={handleStepSubmit} className="lg:col-span-7 space-y-5">
          {step === 1 && (
            <section className="bg-white border border-[#DCE4EF] rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0B2A52]">
                Step 1: Contact &amp; Destination
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Recipient Full Name *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Dr. Sarah Ahmed"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="chk-email" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Confirmation Email *
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="procurement@clinic.co.uk"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-country" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Delivery Country *
                  </label>
                  <select
                    id="chk-country"
                    value={selectedCountry}
                    onChange={(e) => onChangeCountry(e.target.value)}
                    className="w-full h-11 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    {shippingZones.map((z) => (
                      <option key={z.countryCode} value={z.countryCode}>
                        {z.countryName} ({z.onlineCheckoutEnabled ? z.currencyCode : 'Quote Only'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="chk-ctype" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Buyer Classification *
                  </label>
                  <select
                    id="chk-ctype"
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                    className="w-full h-11 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    <option value="nhs_trust">NHS Trust / Public Healthcare</option>
                    <option value="private_hospital">Private Hospital</option>
                    <option value="clinic_practice">Clinical / GP Practice</option>
                    <option value="dental_surgery">Dental Surgery</option>
                    <option value="podiatry_clinic">Podiatry Clinic</option>
                    <option value="veterinary">Veterinary Practice</option>
                    <option value="distributor">Medical Distributor</option>
                    <option value="other_unconfirmed">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-org" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Organisation / Clinic (Optional)
                  </label>
                  <input
                    id="chk-org"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Royal Lancashire Trust"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="chk-po" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Purchase Order No. (Optional)
                  </label>
                  <input
                    id="chk-po"
                    type="text"
                    value={purchaseOrderNumber}
                    onChange={(e) => setPurchaseOrderNumber(e.target.value)}
                    placeholder="PO-2026-0412"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm font-mono"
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
                    className="mt-1 inline-flex px-3.5 py-2 rounded bg-white border border-[#FCA5A5] text-[#991B1B] font-medium hover:bg-[#FEE2E2]"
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
                  className="w-full sm:w-auto sm:min-w-[220px] h-11 px-6 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Continue to Delivery Address
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="bg-white border border-[#DCE4EF] rounded-xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0B2A52]">
                Step 2: Delivery Address
              </h2>

              <div>
                <label htmlFor="chk-line1" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                  Street Address / Building *
                </label>
                <input
                  id="chk-line1"
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Unit 6a Petre Court, Petre Road"
                  className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>

              <div>
                <label htmlFor="chk-line2" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                  Department / Ward / Suite (Optional)
                </label>
                <input
                  id="chk-line2"
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Surgical Theatres Goods In"
                  className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    City / Town *
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Manchester"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="chk-county" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    County / State
                  </label>
                  <input
                    id="chk-county"
                    type="text"
                    value={countyState}
                    onChange={(e) => setCountyState(e.target.value)}
                    placeholder="Lancashire"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="chk-postcode" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Postcode / ZIP *
                  </label>
                  <input
                    id="chk-postcode"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="BB5 5JB"
                    className="w-full h-11 px-3.5 rounded-md border border-[#C6D3E3] text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Loading bay hours, CSSD reference, etc."
                  className="w-full p-3 rounded-md border border-[#C6D3E3] text-sm"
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
                  className="h-11 px-4 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B2A52] hover:bg-[#F3F6FA] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-none sm:min-w-[220px] h-11 px-6 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Continue to Payment
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="bg-white border border-[#DCE4EF] rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#0B2A52]">
                  Step 3: Payment &amp; Review
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#4A5B70]">
                  <Lock className="w-3.5 h-3.5 text-[#0E3B75]" />
                  <span>Provider-hosted</span>
                </span>
              </div>

              {/* Quick Review Card */}
              <div className="p-4 rounded-lg bg-[#F8FAFD] border border-[#E2E9F2] text-xs text-[#3D4E63] space-y-1">
                <p>
                  <strong className="text-[#0B2A52]">{customerName}</strong> ({customerEmail})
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
                    className={`block border rounded-lg p-4 cursor-pointer transition-colors ${
                      paymentProvider === method.id
                        ? 'border-[#0E3B75] bg-[#F5F9FF]'
                        : 'border-[#DCE4EF] hover:border-[#B6C7DC]'
                    } ${!method.ready ? 'opacity-70' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentProvider"
                        value={method.id}
                        checked={paymentProvider === method.id}
                        onChange={() => setPaymentProvider(method.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-[#0B2A52]">{method.label}</p>
                        <p className="text-xs text-[#4A5B70] mt-0.5">{method.description}</p>
                        <p className="text-[11px] text-[#556478] mt-1">{method.statusNote}</p>
                      </div>
                    </div>
                  </label>
                ))}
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
                  className="h-11 px-4 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B2A52] hover:bg-[#F3F6FA] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={!quote?.eligible || submitting}
                  className="flex-1 h-11 px-6 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 bg-[#F8FAFD] border border-[#DCE4EF] rounded-xl p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-[#0B2A52]">
            Order Summary (Server-Verified)
          </h2>

          {orderSummaryContent}

          {quote?.destinationZone && (
            <div className="pt-3 border-t border-[#E2E9F2] text-xs text-[#4A5B70] space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-[#0B2A52]">Delivery estimate:</strong>{' '}
                {quote.destinationZone.estimatedDeliveryText}
              </p>
              <p>
                <strong className="text-[#0B2A52]">Taxes &amp; duties:</strong>{' '}
                {quote.destinationZone.taxAndDutiesNotice}
              </p>
            </div>
          )}

          <p className="flex items-start gap-2 text-[11px] text-[#556478] leading-relaxed pt-2 border-t border-[#E2E9F2]">
            <ShieldCheck className="w-4 h-4 text-[#0E3B75] shrink-0 mt-0.5" />
            <span>
              Prices, stock availability, and destination rules are validated on our server. No
              payment card details are ever stored on our servers.
            </span>
          </p>
        </aside>
      </div>
    </div>
  );
}
