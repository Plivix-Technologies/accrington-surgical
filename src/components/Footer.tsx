import { VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';
import { BrandMark } from './BrandMark.tsx';
import type { AppView } from './Header.tsx';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenCookieSettings: () => void;
}

export function Footer({ onNavigate, onOpenCookieSettings }: FooterProps) {
  return (
    <footer className="bg-[#071A34] text-[#D7E1EE] border-t border-[#16345E] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Verified Company Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark className="w-9 h-9" onDark />
              <span className="font-display text-base font-bold text-white">
                {VERIFIED_COMPANY_INFO.tradingName}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#B6C7DC]">
              {VERIFIED_COMPANY_INFO.legalName}
            </p>
            <address className="not-italic text-sm leading-relaxed text-[#B6C7DC] space-y-0.5">
              {VERIFIED_COMPANY_INFO.addressLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </address>
          </div>

          {/* Column 2: Surgical Catalogue */}
          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-4">
              Surgical Catalogue
            </h2>
            <ul className="space-y-2.5 text-sm text-[#B6C7DC]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="hover:text-white transition-colors"
                >
                  All Instruments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue', category: 'general-surgical' })}
                  className="hover:text-white transition-colors"
                >
                  Theatre &amp; General Surgery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue', category: 'trays-sterilisation' })}
                  className="hover:text-white transition-colors"
                >
                  Trays &amp; Sterilisation
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue', category: 'ophthalmic-micro' })}
                  className="hover:text-white transition-colors"
                >
                  Ophthalmic &amp; Micro-Surgery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue', category: 'dental' })}
                  className="hover:text-white transition-colors"
                >
                  Dental Instruments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue', category: 'podiatry' })}
                  className="hover:text-white transition-colors"
                >
                  Podiatry &amp; Procedure Packs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue', category: 'ent' })}
                  className="hover:text-white transition-colors"
                >
                  ENT &amp; Rhinoplasty
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Service & Policies */}
          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-4">
              Customer Service &amp; Policies
            </h2>
            <ul className="space-y-2.5 text-sm text-[#B6C7DC]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'track-order' })}
                  className="hover:text-white transition-colors"
                >
                  Track an Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'faq' })}
                  className="hover:text-white transition-colors"
                >
                  Frequently Asked Questions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'policy', slug: 'shipping' })}
                  className="hover:text-white transition-colors"
                >
                  Shipping &amp; International Delivery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'policy', slug: 'returns' })}
                  className="hover:text-white transition-colors"
                >
                  Returns &amp; Refunds
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'policy', slug: 'privacy' })}
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'policy', slug: 'cookies' })}
                  className="hover:text-white transition-colors"
                >
                  Cookie Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'policy', slug: 'terms' })}
                  className="hover:text-white transition-colors"
                >
                  Terms of Sale
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Direct Enquiries & Operations */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-white mb-4">
              Direct Contact
            </h2>
            <p className="text-sm text-[#B6C7DC]">
              Telephone:{' '}
              <a
                href={VERIFIED_COMPANY_INFO.phoneHref}
                className="text-white hover:underline font-mono text-[13px]"
              >
                {VERIFIED_COMPANY_INFO.phoneDisplay}
              </a>
            </p>
            <p className="text-sm text-[#B6C7DC]">
              Fax:{' '}
              <span className="font-mono text-[13px] text-[#D7E1EE]">
                {VERIFIED_COMPANY_INFO.faxDisplay}
              </span>
            </p>
            <p className="text-sm text-[#B6C7DC]">
              Email:{' '}
              <a
                href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
                className="text-white hover:underline"
              >
                {VERIFIED_COMPANY_INFO.email}
              </a>
            </p>
            <div className="pt-3 flex flex-col items-start gap-2 text-sm">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="text-white underline underline-offset-4 hover:text-[#9FC2EE]"
              >
                Submit a quotation enquiry
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'admin' })}
                className="text-[#9CB3CF] hover:text-white transition-colors"
              >
                Staff &amp; Admin Console
              </button>
              <button
                type="button"
                onClick={onOpenCookieSettings}
                className="text-[#9CB3CF] hover:text-white transition-colors"
              >
                Cookie Preferences
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1A3966] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#9CB3CF]">
          <p>
            &copy; {new Date().getFullYear()} {VERIFIED_COMPANY_INFO.legalName}. All rights reserved.
          </p>
          <p>
            Online pricing, trade tariffs, and export compliance are verified by Accrington Surgical prior to dispatch.
          </p>
        </div>
      </div>
    </footer>
  );
}
