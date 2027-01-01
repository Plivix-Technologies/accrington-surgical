import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { ACCRINGTON_BRAND_ASSETS, VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';
import { Photo } from './Photo.tsx';
import type { AuthUser, BasketItem, CustomerType, Enquiry, ShippingZone } from '../shared/types.ts';
import { api } from '../lib/api.ts';
import { CustomSelect } from './CustomSelect.tsx';

const ENQUIRY_TYPE_OPTIONS = [
  { value: 'quote', label: 'Formal Product Quotation' },
  { value: 'international_shipping', label: 'International Delivery & Export' },
  { value: 'b2b_account', label: 'NHS / Trade Account Setup' },
  { value: 'regulatory_docs', label: 'Product Documentation / IFU' },
  { value: 'general', label: 'General Enquiry' },
];

const BUYER_TYPE_OPTIONS = [
  { value: 'nhs_trust', label: 'NHS Trust / Public Healthcare' },
  { value: 'private_hospital', label: 'Private Hospital' },
  { value: 'clinic_practice', label: 'GP / Clinical Practice' },
  { value: 'dental_surgery', label: 'Dental Surgery' },
  { value: 'podiatry_clinic', label: 'Podiatry Clinic' },
  { value: 'veterinary', label: 'Veterinary Practice' },
  { value: 'distributor', label: 'Medical Distributor' },
  { value: 'other_unconfirmed', label: 'Other' },
];

interface ContactEnquiryViewProps {
  prefillProduct?: string;
  quoteItems: BasketItem[];
  shippingZones: ShippingZone[];
  authUser: AuthUser | null;
  authToken: string | null;
  onClearQuoteItems: () => void;
}

export function ContactEnquiryView({
  prefillProduct,
  quoteItems,
  shippingZones,
  authUser,
  authToken,
  onClearQuoteItems,
}: ContactEnquiryViewProps) {
  const [enquiryType, setEnquiryType] = useState<Enquiry['enquiryType']>(
    quoteItems.length > 0 || prefillProduct ? 'quote' : 'general'
  );
  const [contactName, setContactName] = useState(authUser?.fullName || '');
  const [organizationName, setOrganizationName] = useState(authUser?.organizationName || '');
  const [email, setEmail] = useState(authUser?.email || '');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('GB');
  const [customerType, setCustomerType] = useState<CustomerType>(
    authUser?.customerType || 'nhs_trust'
  );
  const [message, setMessage] = useState(
    prefillProduct
      ? `Please provide confirmed pricing, pack sizing, availability, and delivery terms for: ${prefillProduct}.`
      : quoteItems.length > 0
        ? 'Please provide a formal quotation, confirmed pack sizes, regulatory documentation, and delivery estimate for the attached cart items.'
        : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Enquiry | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitEnquiry(
        {
          enquiryType,
          contactName,
          organizationName: organizationName || undefined,
          email,
          phone: phone || undefined,
          countryCode,
          customerType,
          message,
          requestedItems: quoteItems.map((item) => ({
            sku: item.sku,
            productName: item.productName,
            variantLabel: item.variantLabel,
            quantity: item.quantity,
          })),
        },
        authToken
      );
      setSubmitted(res.enquiry);
      if (quoteItems.length > 0) onClearQuoteItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12">
      <div className="max-w-xl mb-8">
        <h1 className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight text-[#0A1E33]">
          Contact Us
        </h1>
        <p className="mt-2 text-sm text-[#4A5B70]">
          Ask for a quote, check export delivery, or request product specifications.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Verified Company Contact Panel */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="overflow-hidden bg-[#F6F8FB] border border-[#D4DEEA] rounded-lg">
            <Photo
              src={ACCRINGTON_BRAND_ASSETS.premisesEntranceUrl}
              alt="Entrance to Unit 6a, with the Accrington Surgical sign above the door"
              sizes="(min-width: 1024px) 33vw, 100vw"
              className="aspect-[7/5] w-full object-cover"
            />
            <div className="p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-[#0B4C8C]">
              {VERIFIED_COMPANY_INFO.legalName}
            </h2>

            <div className="flex items-start gap-3 text-sm text-[#3D4E63]">
              <MapPin className="w-4 h-4 text-[#0B4C8C] shrink-0 mt-1" />
              <address className="not-italic space-y-0.5 leading-relaxed">
                {VERIFIED_COMPANY_INFO.addressLines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </address>
            </div>

            <div className="flex items-start gap-3 text-sm text-[#3D4E63]">
              <Phone className="w-4 h-4 text-[#0B4C8C] shrink-0 mt-1" />
              <div>
                <p>
                  Tel:{' '}
                  <a
                    href={VERIFIED_COMPANY_INFO.phoneHref}
                    className="font-mono text-[#0B4C8C] hover:underline"
                  >
                    {VERIFIED_COMPANY_INFO.phoneDisplay}
                  </a>
                </p>
                <p className="text-xs text-[#556478] mt-0.5">
                  Fax: <span className="font-mono">{VERIFIED_COMPANY_INFO.faxDisplay}</span>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm text-[#3D4E63]">
              <Mail className="w-4 h-4 text-[#0B4C8C] shrink-0 mt-1" />
              <a
                href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
                className="text-[#0B4C8C] hover:underline"
              >
                {VERIFIED_COMPANY_INFO.email}
              </a>
            </div>
            </div>
          </div>

          {quoteItems.length > 0 && !submitted && (
            <div className="bg-white border border-[#D4DEEA] rounded-lg p-5">
              <h3 className="font-display text-sm font-semibold text-[#0B4C8C]">
                Items Attached from Quotation Basket ({quoteItems.length})
              </h3>
              <ul className="mt-3 divide-y divide-[#EDF1F7] text-xs">
                {quoteItems.map((item) => (
                  <li key={item.variantId} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <p className="font-medium text-[#182433]">{item.productName}</p>
                      <p className="text-[#556478] font-mono">{item.sku}</p>
                    </div>
                    <span className="font-mono text-[#0B4C8C] shrink-0">Qty {item.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Enquiry Form */}
        <div className="lg:col-span-8">
          {submitted ? (
            <div className="bg-white border border-[#C3E4D2] rounded-lg p-8">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#0E5132] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0B4C8C]">
                    Enquiry Received ({submitted.referenceCode})
                  </h2>
                  <p className="mt-2 text-sm text-[#3D4E63] leading-relaxed">
                    Thank you, {submitted.contactName}. Your enquiry has been logged under reference{' '}
                    <strong className="font-mono text-[#0B4C8C]">{submitted.referenceCode}</strong>.
                    Accrington Surgical will review your request and respond directly to{' '}
                    <strong>{submitted.email}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="mt-5 px-4 py-2 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B4C8C] hover:bg-[#F5F7FA]"
                  >
                    Submit another enquiry
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#D4DEEA] rounded-lg p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-type" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Enquiry Type
                  </label>
                  <CustomSelect
                    id="enq-type"
                    value={enquiryType}
                    onChange={(val) => setEnquiryType(val as Enquiry['enquiryType'])}
                    options={ENQUIRY_TYPE_OPTIONS}
                  />
                </div>

                <div>
                  <label htmlFor="enq-customer-type" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Organisation / Buyer Type
                  </label>
                  <CustomSelect
                    id="enq-customer-type"
                    value={customerType}
                    onChange={(val) => setCustomerType(val as CustomerType)}
                    options={BUYER_TYPE_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-name" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="enq-org" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Organisation / Trust / Practice
                  </label>
                  <input
                    id="enq-org"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="enq-email" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="enq-phone" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Telephone
                  </label>
                  <input
                    id="enq-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="enq-country" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Destination Country
                  </label>
                  <CustomSelect
                    id="enq-country"
                    value={countryCode}
                    onChange={setCountryCode}
                    align="right"
                    options={shippingZones.map((z) => ({
                      value: z.countryCode,
                      label: z.countryName,
                    }))}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="enq-message" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                  Enquiry Details (Instruments, Pattern Codes, Quantities, Delivery Needs) *
                </label>
                <textarea
                  id="enq-message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Include required instrument patterns, dimensions, single-use vs. reusable preference, estimated quantities, and destination postcode/country."
                  className="w-full p-3 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-md bg-[#0B4C8C] text-white text-sm font-medium hover:bg-[#0B4C8C] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Submitting enquiry...' : 'Submit Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
