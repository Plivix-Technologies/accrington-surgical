import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';
import type { AuthUser, BasketItem, CustomerType, Enquiry, ShippingZone } from '../shared/types.ts';
import { api } from '../lib/api.ts';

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
        ? 'Please provide a formal quotation, confirmed pack sizes, regulatory documentation, and delivery estimate for the attached basket items.'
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-medium text-[#0E3B75]">Direct Sales &amp; Procurement Support</p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#0B2A52]">
          Contact Accrington Surgical
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#4A5B70] leading-relaxed">
          Request formal quotations, confirm UK or international shipping eligibility, enquire about
          NHS Supply Chain ordering, or request approved product documentation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Verified Company Contact Panel */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#F6F8FB] border border-[#DCE4EF] rounded-lg p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-[#0B2A52]">
              {VERIFIED_COMPANY_INFO.legalName}
            </h2>

            <div className="flex items-start gap-3 text-sm text-[#3D4E63]">
              <MapPin className="w-4 h-4 text-[#0E3B75] shrink-0 mt-1" />
              <address className="not-italic space-y-0.5 leading-relaxed">
                {VERIFIED_COMPANY_INFO.addressLines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </address>
            </div>

            <div className="flex items-start gap-3 text-sm text-[#3D4E63]">
              <Phone className="w-4 h-4 text-[#0E3B75] shrink-0 mt-1" />
              <div>
                <p>
                  Tel:{' '}
                  <a
                    href={VERIFIED_COMPANY_INFO.phoneHref}
                    className="font-mono text-[#0B2A52] hover:underline"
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
              <Mail className="w-4 h-4 text-[#0E3B75] shrink-0 mt-1" />
              <a
                href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
                className="text-[#0B2A52] hover:underline"
              >
                {VERIFIED_COMPANY_INFO.email}
              </a>
            </div>
          </div>

          {quoteItems.length > 0 && !submitted && (
            <div className="bg-white border border-[#DCE4EF] rounded-lg p-5">
              <h3 className="font-display text-sm font-semibold text-[#0B2A52]">
                Items Attached from Quotation Basket ({quoteItems.length})
              </h3>
              <ul className="mt-3 divide-y divide-[#EDF1F7] text-xs">
                {quoteItems.map((item) => (
                  <li key={item.variantId} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <p className="font-medium text-[#182433]">{item.productName}</p>
                      <p className="text-[#556478] font-mono">{item.sku}</p>
                    </div>
                    <span className="font-mono text-[#0B2A52] shrink-0">Qty {item.quantity}</span>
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
                  <h2 className="font-display text-xl font-semibold text-[#0B2A52]">
                    Enquiry Received — {submitted.referenceCode}
                  </h2>
                  <p className="mt-2 text-sm text-[#3D4E63] leading-relaxed">
                    Thank you, {submitted.contactName}. Your enquiry has been logged under reference{' '}
                    <strong className="font-mono text-[#0B2A52]">{submitted.referenceCode}</strong>.
                    Accrington Surgical will review your request and respond directly to{' '}
                    <strong>{submitted.email}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="mt-5 px-4 py-2 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B2A52] hover:bg-[#F5F7FA]"
                  >
                    Submit another enquiry
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#DCE4EF] rounded-lg p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-type" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Enquiry Type
                  </label>
                  <select
                    id="enq-type"
                    value={enquiryType}
                    onChange={(e) => setEnquiryType(e.target.value as Enquiry['enquiryType'])}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    <option value="quote">Formal Product Quotation</option>
                    <option value="international_shipping">International Delivery &amp; Export</option>
                    <option value="b2b_account">NHS / Trade Account Setup</option>
                    <option value="regulatory_docs">Approved Product Documentation / IFU</option>
                    <option value="general">General Enquiry</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="enq-customer-type" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Organisation / Buyer Type
                  </label>
                  <select
                    id="enq-customer-type"
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    <option value="nhs_trust">NHS Trust / Public Healthcare</option>
                    <option value="private_hospital">Private Hospital</option>
                    <option value="clinic_practice">GP / Clinical Practice</option>
                    <option value="dental_surgery">Dental Surgery</option>
                    <option value="podiatry_clinic">Podiatry Clinic</option>
                    <option value="veterinary">Veterinary Practice</option>
                    <option value="distributor">Medical Distributor</option>
                    <option value="other_unconfirmed">Other (Please specify)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-name" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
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
                  <label htmlFor="enq-org" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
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
                  <label htmlFor="enq-email" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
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
                  <label htmlFor="enq-phone" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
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
                  <label htmlFor="enq-country" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                    Destination Country
                  </label>
                  <select
                    id="enq-country"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    {shippingZones.map((z) => (
                      <option key={z.countryCode} value={z.countryCode}>
                        {z.countryName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="enq-message" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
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
                className="px-6 py-3 rounded-md bg-[#0E3B75] text-white text-sm font-medium hover:bg-[#0B2A52] disabled:opacity-60 transition-colors"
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
