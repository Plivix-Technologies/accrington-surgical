import { Photo } from './Photo.tsx';
import { PaymentMarks, type PaymentMark } from './PaymentMarks.tsx';
import {
  ACCRINGTON_BRAND_ASSETS,
  VERIFIED_COMPANY_INFO,
} from '../shared/verifiedCatalogue.ts';
import type { AppView } from './Header.tsx';
import { SplitWordText, UncoverPhoto } from './MotionPrimitives.tsx';

export type InfoPageSlug =
  | 'about'
  | 'services'
  | 'quality'
  | 'news'
  | 'payment-options'
  | 'credit-account';

/** Ruled rows: name on the left, what it means on the right. */
function Rows({ items }: { items: { title: string; text: string }[] }) {
  return (
    <dl className="border-t border-[#C3D0DE]">
      {items.map((item) => (
        <div
          key={item.title}
          className="grid gap-x-10 gap-y-1.5 border-b border-[#C3D0DE] py-5 sm:py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
        >
          <dt className="font-display text-lg font-semibold leading-snug text-[#0A1E33]">{item.title}</dt>
          <dd className="max-w-[62ch] text-[15px] leading-relaxed text-[#485E75]">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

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
                <span>Browse the shop</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="btn-outline-curtain h-11 px-6 rounded-md border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold cursor-pointer"
              >
                Ask for a quote
              </button>
            </div>
          </div>
          <div
            className="lg:col-span-6"
          >
            <UncoverPhoto from="right">
              <Photo
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={ACCRINGTON_BRAND_ASSETS.premisesSignUrl}
                alt="Accrington Surgical sign on the company’s building in Lancashire"
                referrerPolicy="no-referrer"
                className="aspect-[6/5] w-full object-cover"
              />
            </UncoverPhoto>
          </div>
        </div>

        <Rows
          items={[
            {
              title: 'Who we supply',
              text: 'GP practices, private surgery clinics, podiatrists, dentists and individual clinical buyers.',
            },
            {
              title: 'Where it comes from',
              text: 'Orders leave our own warehouse in Clayton-le-Moors, Accrington. UK orders go by tracked courier, and we quote for export.',
            },
            {
              title: 'How pricing works',
              text: 'Log in to see unit prices. Buy 3 or more of an item and save 10%, 10 or more 15%, 25 or more 20%.',
            },
          ]}
        />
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
            text="Instruments, procedure packs and sterilisation"
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
          />
          <p
            className="text-[15px] text-[#485E75] leading-relaxed"
          >
            We do all three from our own building in Accrington, so you deal with one team.
          </p>
        </div>

        <div className="space-y-12 sm:space-y-16">
          {VERIFIED_COMPANY_INFO.coreServices.map((svc, idx) => (
            <section key={svc.title} className="grid items-center gap-5 md:grid-cols-2 md:gap-12">
              <UncoverPhoto from={idx % 2 ? 'right' : 'left'} className={idx % 2 ? 'md:order-2' : ''}>
                <Photo
                  sizes="(min-width: 768px) 50vw, 100vw"
                  src={svc.imageUrl}
                  alt={svc.imageAlt}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full bg-white object-cover"
                />
              </UncoverPhoto>
              <div className="max-w-[30rem]">
                <h2 className="font-display text-[clamp(1.45rem,2.3vw,2rem)] font-medium leading-tight text-[#0A1E33]">
                  {svc.title}
                </h2>
                <p className="mt-3 text-[16px] leading-relaxed text-[#485E75]">{svc.summary}</p>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="editorial-link mt-2 min-h-11 cursor-pointer text-[15px] font-semibold text-[#0B4C8C]"
                >
                  Ask about this service
                </button>
              </div>
            </section>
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
              We inspect reusable instruments and seal and sterilise single-use packs here before
              they leave the warehouse.
            </p>
          </div>
          <div
            className="lg:col-span-6"
          >
            <UncoverPhoto from="right">
              <Photo
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={ACCRINGTON_BRAND_ASSETS.cleanroomTeamUrl}
                alt="Two Accrington Surgical staff packing instruments in the cleanroom"
                referrerPolicy="no-referrer"
                className="aspect-[6/5] w-full object-cover"
              />
            </UncoverPhoto>
          </div>
        </div>

        <Rows
          items={[
            {
              title: 'Instruments',
              text: 'Stainless steel and gold-ringed tungsten carbide instruments are checked for alignment, jaw tension and smooth joints.',
            },
            {
              title: 'Procedure packs',
              text: 'Packs are put together and double-pouched in our cleanroom, then heat-sealed.',
            },
            {
              title: 'Sterilisation',
              text: 'We run our own ethylene oxide (ETO) chamber and check each load with biological and chemical dosimeters.',
            },
            {
              title: 'Traceability',
              text: 'Batches can be traced across our reusable (AS, AD, PCT) and single-use (SU) lines.',
            },
            { title: 'NHS Supply Chain', text: VERIFIED_COMPANY_INFO.nhsFrameworkRefNote },
          ]}
        />
      </div>
    );
  }

  if (page === 'news') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-10 sm:py-14 space-y-8 overflow-x-clip">
        <SplitWordText
          as="h1"
          text="News"
          className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
        />
        <Rows
          items={[
            {
              title: 'You can now order online',
              text: 'Practices, clinics and individual buyers can create a free account, see prices and order from the shop.',
            },
            {
              title: 'Savings on larger quantities',
              text: 'Buy 3 or more of an item and save 10%, 10 or more 15%, 25 or more 20%. The discount shows in your cart.',
            },
            {
              title: 'Card, Klarna and Clearpay',
              text: 'These sit alongside bank transfer and proforma invoices at checkout.',
            },
          ]}
        />
        <button
          type="button"
          onClick={() => onNavigate({ name: 'catalogue' })}
          className="editorial-link min-h-11 cursor-pointer text-[15px] font-semibold text-[#0B4C8C]"
        >
          Go to the online shop
        </button>
      </div>
    );
  }

  if (page === 'payment-options') {
    return (
      <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-12 sm:py-16 space-y-10">
        <div className="max-w-3xl space-y-3">
          <SplitWordText
            as="h1"
            text="Payment options"
            className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
          />
          <p className="text-[15px] text-[#485E75] leading-relaxed">
            Choose how to pay at checkout. All payments go to Accrington Surgical Instrument
            Suppliers Ltd.
          </p>
        </div>

        <ul className="border-t border-[#C3D0DE]">
          {(
            [
            {
              title: 'Debit or credit card',
              marks: ['visa', 'mastercard', 'amex'],
              text: 'Pay by card at checkout, for UK and international orders.',
            },
            {
              title: 'Klarna',
              marks: ['klarna'],
              text: 'Spread the cost of an eligible order over instalments.',
            },
            {
              title: 'Clearpay',
              marks: ['clearpay'],
              text: 'Split an eligible order into 4 interest-free payments, subject to approval.',
            },
            {
              title: 'Bank transfer',
              marks: [],
              text: 'Request a proforma invoice and pay by BACS transfer.',
            },
            ] as { title: string; marks: PaymentMark[]; text: string }[]
          ).map((m) => (
            <li
              key={m.title}
              className="grid items-center gap-x-10 gap-y-2 border-b border-[#C3D0DE] py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_9rem]"
            >
              <h2 className="font-display text-lg font-semibold text-[#0A1E33]">{m.title}</h2>
              <p className="text-[15px] leading-relaxed text-[#485E75]">{m.text}</p>
              {m.marks.length > 0 && <PaymentMarks marks={m.marks} className="py-1" />}
            </li>
          ))}
        </ul>

        <div className="rounded-lg bg-[#E3ECF6] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-[#0A1E33]">
              Want to pay on invoice?
            </h2>
            <p className="text-sm text-[#485E75]">
              Clinics, GP practices and distributors who order regularly can apply for a credit account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'credit-account' })}
            className="btn-curtain h-11 px-6 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold shrink-0 cursor-pointer"
          >
            About credit accounts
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
          text="Credit account"
          className="font-display text-[clamp(2rem,3.6vw,3rem)] font-medium text-[#0A1E33] leading-[1.08]"
        />
        <p className="text-[15px] text-[#485E75] leading-relaxed">
          Order on a purchase order and pay by invoice. Open to GP practices, private hospitals,
          dental, podiatry and veterinary practices, and distributors abroad.
        </p>
      </div>

      <ol className="max-w-3xl space-y-5">
        {[
          'Send us your organisation name, company number and roughly how much you order each month.',
          'Our sales desk reviews it and replies to you.',
          'Once approved, order against a purchase order whenever you need to.',
        ].map((text, idx) => (
          <li key={text} className="flex gap-4 text-[16px] leading-relaxed text-[#33485E]">
            <span className="w-6 shrink-0 font-display text-xl font-semibold leading-snug text-[#0A6AB8]">{idx + 1}</span>
            <span>{text}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'contact' })}
          className="group/btn btn-curtain h-11 px-6 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Apply for an account</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'catalogue' })}
          className="btn-outline-curtain h-11 px-6 rounded-md border border-[#0B4C8C]/35 bg-white text-[#0B4C8C] text-sm font-semibold cursor-pointer"
        >
          Browse the shop
        </button>
      </div>
    </div>
  );
}
