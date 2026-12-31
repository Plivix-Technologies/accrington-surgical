import { VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';
import { BrandMark } from './BrandMark.tsx';
import type { AppView } from './Header.tsx';
import { viewToPath } from '../lib/seo.ts';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenCookieSettings: () => void;
}

/**
 * Footer modelled on the client's F2 Medical Supplies reference layout (PDF Page 2):
 * - All company contact details (logo, full legal name, address, phone, email, hours, social)
 *   placed on the bottom LEFT column (NO contact block on the bottom right).
 * - Information, Customer Service, and Account columns containing all requested links.
 * - Bottom bar with copyright on left and payment method badges (incl. Klarna & Clearpay) on right.
 */
export function Footer({ onNavigate, onOpenCookieSettings }: FooterProps) {
  return (
    <footer className="bg-[#073566] text-[#D8E7F7] border-t border-white/12">
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/12">
          {/* Bottom-Left Column: Official Logo, Full Legal Name, Address, Phone, Email, Hours & Social */}
          <div className="lg:col-span-4 space-y-3.5">
            <div className="flex items-center gap-3">
              <BrandMark className="w-10 h-10 rounded-lg" onDark />
              <div className="leading-tight">
                <span className="font-display text-lg font-semibold text-white block tracking-[-0.015em]">
                  {VERIFIED_COMPANY_INFO.tradingName}
                </span>
                <span className="text-[11px] font-medium text-[#CBE7FF]/90">
                  Instrument Suppliers Ltd
                </span>
              </div>
            </div>

            <address className="not-italic text-xs leading-relaxed text-[#CBE7FF]/85 space-y-0.5 pt-1">
              <div className="text-white font-semibold">{VERIFIED_COMPANY_INFO.legalName}</div>
              {VERIFIED_COMPANY_INFO.addressLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </address>

            <div className="pt-1 space-y-1 text-xs text-[#CBE7FF]/90">
              <p>
                <a
                  href={VERIFIED_COMPANY_INFO.phoneHref}
                  className="font-mono text-white hover:text-[#9ED0FF] transition-colors"
                >
                  {VERIFIED_COMPANY_INFO.phoneDisplay}
                </a>
                <span className="mx-1.5 text-white/40">·</span>
                <a
                  href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
                  className="text-[#9ED0FF] hover:text-white transition-colors"
                >
                  {VERIFIED_COMPANY_INFO.email}
                </a>
              </p>
              <p className="text-[#B5D0EA]">Monday–Friday: 8:30–17:00</p>
            </div>

            {/* Subtle Social Icons matching F2 Medical reference */}
            <div className="flex items-center gap-2 pt-1.5">
              {[
                { label: 'Facebook', glyph: 'f' },
                { label: 'X', glyph: '𝕏' },
                { label: 'LinkedIn', glyph: 'in' },
              ].map((soc) => (
                <button
                  key={soc.label}
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  aria-label={`${soc.label} — Contact Accrington Surgical`}
                  className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white text-[11px] font-semibold inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  {soc.glyph}
                </button>
              ))}
            </div>
          </div>

          {/* Column 2: Information */}
          <div className="lg:col-span-3">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white mb-4">
              Information
            </h2>
            <ul className="space-y-2.5 text-[13px] text-[#CBE7FF]/85">
              {[
                { label: 'Home', view: { name: 'home' } as AppView },
                { label: 'About Us', view: { name: 'about' } as AppView },
                { label: 'Services', view: { name: 'services' } as AppView },
                { label: 'Product Category', view: { name: 'catalogue', category: 'general-surgical' } as AppView },
                { label: 'News', view: { name: 'news' } as AppView },
                { label: 'Quality', view: { name: 'quality' } as AppView },
                { label: 'Privacy Policy', view: { name: 'policy', slug: 'privacy' } as AppView },
                { label: 'Cookie Policy', view: { name: 'policy', slug: 'cookies' } as AppView },
              ].map((link) => (
                <li key={link.label}>
                  <a
                    href={viewToPath(link.view)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.view);
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Customer Service */}
          <div className="lg:col-span-3">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white mb-4">
              Customer Service
            </h2>
            <ul className="space-y-2.5 text-[13px] text-[#CBE7FF]/85">
              {[
                { label: 'Online Shop', view: { name: 'catalogue' } as AppView },
                { label: 'Contact Us', view: { name: 'contact' } as AppView },
                { label: "FAQ's", view: { name: 'faq' } as AppView },
                { label: 'Payment Options', view: { name: 'payment-options' } as AppView },
                { label: 'Returns and Refunds Policy', view: { name: 'policy', slug: 'returns' } as AppView },
                { label: 'Delivery Information', view: { name: 'policy', slug: 'shipping' } as AppView },
                { label: 'Credit Account', view: { name: 'credit-account' } as AppView },
              ].map((link) => (
                <li key={link.label}>
                  <a
                    href={viewToPath(link.view)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.view);
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Orders & Utility */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-white mb-4">
              Orders
            </h2>
            <ul className="space-y-2.5 text-[13px] text-[#CBE7FF]/85">
              <li>
                <a
                  href={viewToPath({ name: 'catalogue' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ name: 'catalogue' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Online Shop
                </a>
              </li>
              <li>
                <a
                  href={viewToPath({ name: 'track-order' })}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ name: 'track-order' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Track Order
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Cookie Preferences
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Payment Method Badges */}
        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#B5D0EA]">
          <p>
            &copy; 2027 {VERIFIED_COMPANY_INFO.legalName} · Accrington, Lancashire, UK
          </p>

          <div className="flex flex-wrap items-center gap-2" aria-label="Accepted payment methods">
            {[
              { name: 'VISA', style: 'bg-white text-[#1434CB]' },
              { name: 'Mastercard', style: 'bg-white text-[#EB001B]' },
              { name: 'PayPal', style: 'bg-white text-[#003087]' },
              { name: 'Klarna', style: 'bg-[#FFB3C7] text-[#0B051D]' },
              { name: 'Clearpay', style: 'bg-[#B2FCE4] text-[#0B051D]' },
            ].map((pm) => (
              <span
                key={pm.name}
                className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold tracking-tight ${pm.style}`}
              >
                {pm.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
