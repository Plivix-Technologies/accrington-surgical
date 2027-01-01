import { Photo } from './Photo.tsx';
import { PaymentMarks, type PaymentMark } from './PaymentMarks.tsx';
import { CheckCircle2 } from 'lucide-react';
import {
  ACCRINGTON_BRAND_ASSETS,
  VERIFIED_COMPANY_INFO,
} from '../shared/verifiedCatalogue.ts';
import type { AppView } from './Header.tsx';
import {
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
          <div
            className="lg:col-span-6 space-y-5"
          >
            <SplitWordText
              as="h1"
              text="Accrington Surgical Instrument Suppliers Ltd"
              className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08] tracking-[-0.03em]"
            />
            <p
              className="text-[15px] text-[#485E75] leading-relaxed"
            >
              Based in Accrington, Lancashire, we supply reusable stainless steel, tungsten
              carbide, and sterile single-use surgical instruments across the UK and worldwide.
            </p>
            <p
              className="text-[15px] text-[#485E75] leading-relaxed"
            >
              Direct online ordering for GP practices, private clinics, dental and podiatry
              surgeries, and individual buyers.
            </p>
            <div
              className="flex flex-wrap gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'catalogue' })}
                className="group/btn btn-curtain h-11 px-6 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Browse Online Shop</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="btn-outline-curtain h-11 px-6 rounded-md border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold cursor-pointer"
              >
                Request a Quote
              </button>
            </div>
          </div>
          <div
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-lg bg-white">
              <Photo
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={ACCRINGTON_BRAND_ASSETS.premisesSignUrl}
                alt="Accrington Surgical sign on the company’s building in Lancashire"
                referrerPolicy="no-referrer"
                className="aspect-[6/5] w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Private Healthcare Focus',
              text: 'Online ordering and multi-quantity discounts for GP practices, private surgery clinics, podiatrists, dentists, and individual clinical buyers.',
            },
            {
              title: 'Stocked in Lancashire',
              text: 'Dispatched straight from our warehouse in Clayton-le-Moors, Accrington (BB5 5JB) with fast UK courier delivery and export quotes.',
            },
            {
              title: 'Clear Account Pricing',
              text: 'Log in for unit prices, with automatic bulk discounts at 3+, 10+, and 25+ units.',
            },
          ].map((card) => (
            <StaggerItem key={card.title}>
              <div className="h-full border-t-2 border-[#0B4C8C] pt-5 space-y-3">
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
        <div
          className="max-w-3xl space-y-3"
        >
          <SplitWordText
            as="h1"
            text="Surgical Supply, Cleanroom Packing & ETO Sterilisation"
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
          />
          <p
            className="text-[15px] text-[#485E75] leading-relaxed"
          >
            From individual reusable theatre steel to custom sterile procedure packs processed in
            our own facility, every service is handled directly by our Lancashire team.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {VERIFIED_COMPANY_INFO.coreServices.map((svc) => (
            <div
              key={svc.title}
              className="group rounded-2xl bg-white border border-[#D4DEEA] overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E8EEF5]">
                <Photo
                sizes="(min-width: 1024px) 50vw, 100vw"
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
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'quality') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div
            className="lg:col-span-6 space-y-4"
          >
            <SplitWordText
              as="h1"
              text="Checked, packed and sterilised in Accrington"
              className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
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
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0A6AB8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-lg bg-white">
              <Photo
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={ACCRINGTON_BRAND_ASSETS.cleanroomTeamUrl}
                alt="Two Accrington Surgical staff packing instruments in the cleanroom"
                referrerPolicy="no-referrer"
                className="aspect-[6/5] w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Material Inspection',
              text: 'Surgical stainless steel and gold-ringed tungsten carbide inserts verified for alignment, jaw tension, and smooth box-lock operation.',
            },
            {
              title: 'Cleanroom Assembly',
              text: 'Custom procedure packs assembled and double-pouched in our controlled Lancashire cleanroom.',
            },
            {
              title: 'Framework Reference',
              text: VERIFIED_COMPANY_INFO.nhsFrameworkRefNote,
            },
          ].map((card) => (
            <StaggerItem key={card.title}>
              <div className="h-full border-t-2 border-[#0B4C8C] pt-5 space-y-3">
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
        title: 'Direct Online Ordering Open',
        summary:
          'Create a free account to see prices and order online, for practices, clinics and individual buyers.',
      },
      {
        title: 'Quantity Discounts Available',
        summary:
          'Automatic savings at 3+, 10+, and 25+ units applied directly in your cart once you are logged in.',
      },
      {
        title: 'Card, Klarna & Clearpay',
        summary:
          'Flexible checkout options alongside trade bank transfer and proforma invoicing.',
      },
    ];
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-10 sm:py-14 space-y-8 overflow-x-clip">
        <div className="max-w-xl">
          <SplitWordText
            as="h1"
            text="News & Updates"
            className="font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-semibold text-[#0A1E33] leading-[1.1]"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item) => (
            <StaggerItem key={item.title}>
              <article className="h-full border-t-2 border-[#0B4C8C] pt-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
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
          <SplitWordText
            as="h1"
            text="Payment Options"
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
          />
          <p className="text-[15px] text-[#485E75] leading-relaxed">
            Customers purchasing through our online shop can choose from multiple secure payment
            methods. All completed online payments settle directly into Accrington Surgical
            Instrument Suppliers Ltd’s main UK business account.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(
            [
            {
              title: 'Debit & Credit Card',
              marks: ['visa', 'mastercard', 'amex'],
              text: 'Instant encrypted online card payment at checkout for UK and international orders.',
            },
            {
              title: 'Klarna',
              marks: ['klarna'],
              text: 'Spread eligible clinic or individual purchases into convenient scheduled instalments.',
            },
            {
              title: 'Clearpay',
              marks: ['clearpay'],
              text: 'Split eligible online shop orders into 4 interest-free payments subject to approval.',
            },
            {
              title: 'Bank Transfer',
              marks: [],
              text: 'Request a proforma invoice and pay by BACS transfer.',
            },
            ] as { title: string; marks: PaymentMark[]; text: string }[]
          ).map((m) => (
            <StaggerItem key={m.title}>
              <div className="h-full border-t-2 border-[#0B4C8C] pt-5 space-y-2.5">
                <h2 className="font-display text-lg font-semibold text-[#0A1E33]">{m.title}</h2>
                {m.marks.length > 0 && <PaymentMarks marks={m.marks} className="py-1" />}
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
            className="btn-curtain h-11 px-6 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold shrink-0 cursor-pointer"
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
        <SplitWordText
          as="h1"
          text="Credit Account Applications"
          className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
        />
        <p className="text-[15px] text-[#485E75] leading-relaxed">
          We offer straightforward account ordering for GP practices, private hospitals, dental
          surgeries, podiatry clinics, veterinary practices, and international distributors.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: '1. Browse & Select',
            text: 'Look through the range and specifications online. Log in to see prices and bulk discounts.',
          },
          {
            title: '2. Submit Practice Details',
            text: 'Send your organisation name, company number, and estimated monthly instrument volume to our sales desk.',
          },
          {
            title: '3. Order on Terms',
            text: 'Once approved, place recurring orders against a purchase order with fast Lancashire dispatch.',
          },
        ].map((step) => (
          <StaggerItem key={step.title}>
            <div className="h-full border-t-2 border-[#0B4C8C] pt-5 space-y-2.5">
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
          className="group/btn btn-curtain h-11 px-6 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Apply via Sales Desk</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'catalogue' })}
          className="btn-outline-curtain h-11 px-6 rounded-md border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold cursor-pointer"
        >
          Browse Online Shop
        </button>
      </div>
    </div>
  );
}
