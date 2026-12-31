import {
  Award,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Microscope,
  Newspaper,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  ACCRINGTON_BRAND_ASSETS,
  VERIFIED_COMPANY_INFO,
} from '../shared/verifiedCatalogue.ts';
import type { AppView } from './Header.tsx';
import {
  ArrowSwap,
  EXPO_EASE,
  SplitWordText,
  StaggerItem,
} from './MotionPrimitives.tsx';

export type InfoPageSlug =
  | 'about'
  | 'services'
  | 'quality'
  | 'news'
  | 'payment-options'
  | 'credit-account';

interface InfoPagesViewProps {
  page: InfoPageSlug;
  onNavigate: (view: AppView) => void;
}

export function InfoPagesView({ page, onNavigate }: InfoPagesViewProps) {
  if (page === 'about') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.56, ease: EXPO_EASE }}
            className="lg:col-span-6 space-y-5"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0A6AB8]">
              About Our Company
            </p>
            <SplitWordText
              as="h1"
              text="Accrington Surgical Instrument Suppliers Ltd"
              delay={0.05}
              stagger={0.045}
              className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#0A1E33] leading-[1.08] tracking-[-0.03em]"
            />
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.18, ease: EXPO_EASE }}
              className="text-[15px] text-[#485E75] leading-relaxed"
            >
              Based in Accrington, Lancashire, we supply reusable stainless steel, tungsten
              carbide, and sterile single-use surgical instruments across the UK and worldwide.
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.26, ease: EXPO_EASE }}
              className="text-[15px] text-[#485E75] leading-relaxed"
            >
              Direct online ordering for GP practices, private clinics, dental and podiatry
              surgeries, and individual buyers.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.34, ease: EXPO_EASE }}
              className="flex flex-wrap gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'catalogue' })}
                className="group/btn btn-curtain h-11 px-6 rounded-full bg-[#0B4C8C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Browse Online Shop</span>
                <ArrowSwap />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="btn-outline-curtain h-11 px-6 rounded-full border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold cursor-pointer"
              >
                Request a Quote
              </button>
            </motion.div>
          </motion.div>
          <motion.div
            initial={{ clipPath: 'inset(12% 0% 0% 0% round 24px)', opacity: 0, scale: 1.05 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 24px)', opacity: 1, scale: 1 }}
            transition={{ duration: 0.78, delay: 0.1, ease: EXPO_EASE }}
            className="lg:col-span-6 will-change-transform"
          >
            <div className="overflow-hidden rounded-3xl border border-[#D4DEEA] bg-white shadow-sm">
              <img
                src={ACCRINGTON_BRAND_ASSETS.tcSetShowcaseUrl}
                alt="Accrington Surgical tungsten carbide needle holders and dissecting scissors"
                referrerPolicy="no-referrer"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Building2,
              title: 'Private Healthcare Focus',
              text: 'Online ordering and multi-quantity discounts for GP practices, private surgery clinics, podiatrists, dentists, and individual clinical buyers.',
            },
            {
              icon: PackageCheck,
              title: 'Stocked in Lancashire',
              text: 'Dispatched straight from our warehouse in Clayton-le-Moors, Accrington (BB5 5JB) with fast UK courier delivery and export quotes.',
            },
            {
              icon: ShieldCheck,
              title: 'Clear Online Pricing',
              text: 'Transparent unit prices with automatic bulk discounts at 3+, 10+, and 25+ units.',
            },
          ].map((card, idx) => (
            <StaggerItem key={card.title} index={idx}>
              <div className="h-full rounded-2xl bg-white border border-[#D4DEEA] p-6 space-y-3 card-lift">
                <card.icon className="w-6 h-6 text-[#0A6AB8]" />
                <h2 className="font-display text-lg font-semibold text-[#0A1E33]">
                  {card.title}
                </h2>
                <p className="text-sm text-[#485E75] leading-relaxed">{card.text}</p>
              </div>
            </StaggerItem>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'services') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, ease: EXPO_EASE }}
          className="max-w-3xl space-y-3"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0A6AB8]">
            In-House Capabilities
          </p>
          <SplitWordText
            as="h1"
            text="Surgical Supply, Cleanroom Packing & ETO Sterilisation"
            delay={0.06}
            stagger={0.04}
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#0A1E33] leading-[1.08]"
          />
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.2, ease: EXPO_EASE }}
            className="text-[15px] text-[#485E75] leading-relaxed"
          >
            From individual reusable theatre steel to custom sterile procedure packs processed in
            our own facility, every service is handled directly by our Lancashire team.
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {VERIFIED_COMPANY_INFO.coreServices.map((svc, idx) => (
            <motion.div
              key={svc.title}
              initial={{
                opacity: 0,
                y: 28,
                clipPath: 'inset(12% 0% 0% 0% round 16px)',
              }}
              animate={{
                opacity: 1,
                y: 0,
                clipPath: 'inset(0% 0% 0% 0% round 16px)',
              }}
              transition={{
                duration: 0.68,
                delay: 0.14 + idx * 0.1,
                ease: EXPO_EASE,
              }}
              className="group rounded-2xl bg-white border border-[#D4DEEA] overflow-hidden flex flex-col card-lift will-change-transform"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E8EEF5]">
                <img
                  src={svc.imageUrl}
                  alt={svc.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
              </div>
              <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h2 className="font-display text-lg font-semibold text-[#0A1E33] leading-snug">
                    {svc.title}
                  </h2>
                  <p className="text-sm text-[#485E75] leading-relaxed">{svc.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="editorial-link text-xs font-semibold text-[#0B4C8C] self-start pt-3 cursor-pointer"
                >
                  <span>Enquire about this service</span>
                  <ArrowSwap />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'quality') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.56, ease: EXPO_EASE }}
            className="lg:col-span-6 space-y-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0A6AB8]">
              Quality &amp; Sterilisation Assurance
            </p>
            <SplitWordText
              as="h1"
              text="Checked, packed and sterilised in Accrington"
              delay={0.05}
              stagger={0.045}
              className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#0A1E33] leading-[1.08]"
            />
            <p className="text-[15px] text-[#485E75] leading-relaxed">
              Every reusable instrument and sterile single-use pack dispatched from Accrington
              passes structured inspection, cleanroom heat-sealing controls, and sterilisation
              verification before leaving our warehouse.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-[#0A1E33]">
              {[
                'On-site controlled cleanroom packing and validated heat-sealing',
                'Dedicated Ethylene Oxide (ETO) chamber with biological & chemical dosimeters',
                'Batch traceability across reusable AS-, AD-, PCT-, and single-use SU- lines',
                'Direct technical code-matching support from our UK sales desk',
              ].map((item, idx) => (
                <motion.li
                  key={item}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.44, delay: 0.18 + idx * 0.06, ease: EXPO_EASE }}
                  className="flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0A6AB8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
          <motion.div
            initial={{ clipPath: 'inset(12% 0% 0% 0% round 24px)', opacity: 0, scale: 1.05 }}
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 24px)', opacity: 1, scale: 1 }}
            transition={{ duration: 0.78, delay: 0.1, ease: EXPO_EASE }}
            className="lg:col-span-6 will-change-transform"
          >
            <div className="overflow-hidden rounded-3xl border border-[#D4DEEA] bg-white shadow-sm">
              <img
                src={ACCRINGTON_BRAND_ASSETS.etoSterilisationUrl}
                alt="Accrington Surgical Ethylene Oxide sterilisation chamber with dosimeter pouches"
                referrerPolicy="no-referrer"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Microscope,
              title: 'Material Inspection',
              text: 'Surgical stainless steel and gold-ringed tungsten carbide inserts verified for alignment, jaw tension, and smooth box-lock operation.',
            },
            {
              icon: Sparkles,
              title: 'Cleanroom Assembly',
              text: 'Custom procedure packs assembled and double-pouched in our controlled Lancashire cleanroom environment.',
            },
            {
              icon: Award,
              title: 'Framework Reference',
              text: VERIFIED_COMPANY_INFO.nhsFrameworkRefNote,
            },
          ].map((card, idx) => (
            <StaggerItem key={card.title} index={idx}>
              <div className="h-full rounded-2xl bg-white border border-[#D4DEEA] p-6 space-y-3 card-lift">
                <card.icon className="w-6 h-6 text-[#0A6AB8]" />
                <h2 className="font-display text-lg font-semibold text-[#0A1E33]">
                  {card.title}
                </h2>
                <p className="text-sm text-[#485E75] leading-relaxed">{card.text}</p>
              </div>
            </StaggerItem>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'news') {
    const items = [
      {
        date: 'Store Update',
        tag: 'Website Launch',
        title: 'New Online Shop & Accounts',
        summary:
          'Online ordering for GP practices, private surgery clinics, and individual buyers.',
      },
      {
        date: 'Trade Pricing',
        tag: 'Bulk Savings',
        title: 'Quantity Discounts Available',
        summary:
          'Automatic savings at 3+, 10+, and 25+ units for signed-in customers.',
      },
      {
        date: 'Checkout',
        tag: 'Payments',
        title: 'Card, PayPal, Klarna & Clearpay',
        summary:
          'Flexible checkout methods alongside standard debit and credit cards.',
      },
    ];
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-10 sm:py-14 space-y-8 overflow-x-clip">
        <div className="max-w-xl">
          <SplitWordText
            as="h1"
            text="News & Updates"
            delay={0.05}
            stagger={0.045}
            className="font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-semibold text-[#0A1E33] leading-[1.1]"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item, idx) => (
            <StaggerItem key={item.title} index={idx}>
              <article className="h-full rounded-2xl bg-white border border-[#D4DEEA] p-6 space-y-3 flex flex-col justify-between card-lift">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A6AB8]">
                      <Newspaper className="w-3.5 h-3.5" />
                      {item.tag}
                    </span>
                    <span className="font-mono text-[#485E75]">{item.date}</span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#0A1E33] leading-snug">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#485E75] leading-relaxed">{item.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="editorial-link text-xs font-semibold text-[#0B4C8C] self-start pt-2 cursor-pointer"
                >
                  <span>Explore the shop</span>
                  <ArrowSwap />
                </button>
              </article>
            </StaggerItem>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'payment-options') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-10">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0A6AB8]">
            Checkout &amp; Billing
          </p>
          <SplitWordText
            as="h1"
            text="Payment Options"
            delay={0.05}
            stagger={0.05}
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#0A1E33] leading-[1.08]"
          />
          <p className="text-[15px] text-[#485E75] leading-relaxed">
            Customers purchasing through our online shop can choose from multiple secure payment
            methods. All completed online payments settle directly into Accrington Surgical
            Instrument Suppliers Ltd’s main UK business account.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: 'Debit & Credit Card',
              badge: 'VISA / Mastercard / Amex',
              text: 'Instant encrypted online card payment at checkout for UK and international orders.',
            },
            {
              title: 'Klarna',
              badge: 'Flexible Instalments',
              text: 'Spread eligible clinic or individual purchases into convenient scheduled instalments.',
            },
            {
              title: 'Clearpay',
              badge: 'Pay in 4',
              text: 'Split eligible online shop orders into 4 interest-free payments subject to approval.',
            },
            {
              title: 'PayPal & Bank Transfer',
              badge: 'BACS / Proforma',
              text: 'Pay swiftly with PayPal or request an official proforma invoice / BACS transfer.',
            },
          ].map((m, idx) => (
            <StaggerItem key={m.title} index={idx}>
              <div className="h-full rounded-2xl bg-white border border-[#D4DEEA] p-6 space-y-2.5 card-lift">
                <CreditCard className="w-5 h-5 text-[#0A6AB8]" />
                <p className="font-mono text-[10.5px] font-medium text-[#0A6AB8]">{m.badge}</p>
                <h2 className="font-display text-lg font-semibold text-[#0A1E33]">{m.title}</h2>
                <p className="text-sm text-[#485E75] leading-relaxed">{m.text}</p>
              </div>
            </StaggerItem>
          ))}
        </div>

        <div className="rounded-2xl bg-[#EEF4FB] border border-[#D4DEEA] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#0A1E33]">
              Need a trade credit account or formal quotation?
            </h2>
            <p className="text-sm text-[#485E75]">
              Regular clinics, GP practices, and distributors can apply for invoiced terms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'credit-account' })}
            className="btn-curtain h-11 px-6 rounded-full bg-[#0B4C8C] text-white text-sm font-semibold shrink-0 cursor-pointer"
          >
            View Credit Account
          </button>
        </div>
      </div>
    );
  }

  // credit-account
  return (
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-10">
      <div className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0A6AB8]">
          Trade &amp; Practice Billing
        </p>
        <SplitWordText
          as="h1"
          text="Credit Account Applications"
          delay={0.05}
          stagger={0.045}
          className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#0A1E33] leading-[1.08]"
        />
        <p className="text-[15px] text-[#485E75] leading-relaxed">
          We offer straightforward account ordering for GP practices, private hospitals, dental
          surgeries, podiatry clinics, veterinary practices, and international distributors.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: FileCheck2,
            title: '1. Register Online',
            text: 'Create a free customer account to view trade prices, bulk discount brackets, and product specifications.',
          },
          {
            icon: ShieldCheck,
            title: '2. Submit Practice Details',
            text: 'Send your organisation name, company number, and estimated monthly instrument volume to our sales desk.',
          },
          {
            icon: Truck,
            title: '3. Order on Terms',
            text: 'Once approved, place recurring orders against a purchase order with fast Lancashire dispatch.',
          },
        ].map((step, idx) => (
          <StaggerItem key={step.title} index={idx}>
            <div className="h-full rounded-2xl bg-white border border-[#D4DEEA] p-6 space-y-2.5 card-lift">
              <step.icon className="w-6 h-6 text-[#0A6AB8]" />
              <h2 className="font-display text-lg font-semibold text-[#0A1E33]">{step.title}</h2>
              <p className="text-sm text-[#485E75] leading-relaxed">{step.text}</p>
            </div>
          </StaggerItem>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'contact' })}
          className="group/btn btn-curtain h-11 px-6 rounded-full bg-[#0B4C8C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Apply via Sales Desk</span>
          <ArrowSwap />
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'catalogue' })}
          className="btn-outline-curtain h-11 px-6 rounded-full border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold cursor-pointer"
        >
          Browse Online Shop
        </button>
      </div>
    </div>
  );
}
