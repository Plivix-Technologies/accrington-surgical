import { motion } from 'motion/react';
import { VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';
import { BrandMark } from './BrandMark.tsx';
import type { AppView } from './Header.tsx';
import { EXPO_EASE } from './MotionPrimitives.tsx';
import { NavLink } from './NavLink.tsx';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenCookieSettings: () => void;
}

const COLUMNS: Array<{ title: string; links: Array<{ label: string; view: AppView }> }> = [
  {
    title: 'Company',
    links: [
      { label: 'Home', view: { name: 'home' } },
      { label: 'About us', view: { name: 'about' } },
      { label: 'Services', view: { name: 'services' } },
      { label: 'News', view: { name: 'news' } },
      { label: 'Quality', view: { name: 'quality' } },
    ],
  },
  {
    title: 'Shopping',
    links: [
      { label: 'Online shop', view: { name: 'catalogue' } },
      { label: 'Product category', view: { name: 'catalogue', category: 'general-surgical' } },
      { label: 'Payment options', view: { name: 'payment-options' } },
      { label: 'Delivery information', view: { name: 'policy', slug: 'shipping' } },
      { label: 'Returns and refunds policy', view: { name: 'policy', slug: 'returns' } },
    ],
  },
  {
    title: 'Your account',
    links: [
      { label: 'Login', view: { name: 'account', mode: 'login' } },
      { label: 'Register', view: { name: 'account', mode: 'register' } },
      { label: 'Credit account', view: { name: 'credit-account' } },
      { label: 'Track order', view: { name: 'track-order' } },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Contact us', view: { name: 'contact' } },
      { label: "FAQ's", view: { name: 'faq' } },
      { label: 'Privacy policy', view: { name: 'policy', slug: 'privacy' } },
      { label: 'Cookie policy', view: { name: 'policy', slug: 'cookies' } },
    ],
  },
];

/** Contact details stay bottom left, with nothing repeated bottom right, as the client asked. */
export function Footer({ onNavigate, onOpenCookieSettings }: FooterProps) {
  const link = 'text-white/80 underline-offset-4 hover:text-white hover:underline focus-visible:outline-white';
  return (
    <footer className="overflow-hidden bg-[#073566] text-white">
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] pt-14 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
          <div>
            <BrandMark className="h-14 w-auto" />
            <address className="mt-4 text-[15px] not-italic leading-relaxed text-white/80">
              <span className="block font-semibold text-white">{VERIFIED_COMPANY_INFO.legalName}</span>
              {VERIFIED_COMPANY_INFO.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-4 text-[15px] leading-relaxed">
              <a href={VERIFIED_COMPANY_INFO.phoneHref} className="block font-semibold hover:underline">
                {VERIFIED_COMPANY_INFO.phoneDisplay}
              </a>
              <a href={`mailto:${VERIFIED_COMPANY_INFO.email}`} className="block font-semibold hover:underline">
                {VERIFIED_COMPANY_INFO.email}
              </a>
              <span className="block text-white/80">Monday to Friday, 8:30 to 17:00</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-[15px] font-semibold tracking-normal">{col.title}</h2>
                <ul className="mt-3.5 space-y-2.5 text-[15px]">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      <NavLink to={item.view} onNavigate={onNavigate} className={link}>
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                  {col.title === 'Help' && (
                    <li>
                      <button
                        type="button"
                        onClick={onOpenCookieSettings}
                        className={`${link} cursor-pointer text-left`}
                      >
                        Cookie settings
                      </button>
                    </li>
                  )}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/20 pt-6 text-sm text-white/80 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2027 {VERIFIED_COMPANY_INFO.legalName}</p>
          <ul aria-label="Accepted payment methods" className="flex flex-wrap gap-2">
            {['Visa', 'Mastercard', 'PayPal', 'Klarna', 'Clearpay'].map((name) => (
              <li key={name} className="rounded bg-white px-2.5 py-1 text-[13px] font-semibold text-[#0A1E33]">
                {name}
              </li>
            ))}
          </ul>
        </div>

        <motion.p
          aria-hidden="true"
          initial="below"
          whileInView="in"
          viewport={{ once: true, amount: 0.3 }}
          transition={{ staggerChildren: 0.025 }}
          className="-mb-[0.2em] mt-8 overflow-hidden whitespace-nowrap text-center font-display text-[min(10.6vw,9.1rem)] font-medium leading-none tracking-[-0.045em] text-white/[0.14]"
        >
          {'Accrington Surgical'.split('').map((letter, i) => (
            <motion.span
              key={i}
              variants={{ below: { y: '100%' }, in: { y: 0 } }}
              transition={{ duration: 0.9, ease: EXPO_EASE }}
              className="inline-block whitespace-pre"
            >
              {letter}
            </motion.span>
          ))}
        </motion.p>
      </div>
    </footer>
  );
}
