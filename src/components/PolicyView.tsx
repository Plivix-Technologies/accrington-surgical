import type { CmsPage, ShippingZone } from '../shared/types.ts';
import { formatMinorMoney } from '../shared/money.ts';

interface PolicyViewProps {
  page: CmsPage | null;
  shippingZones: ShippingZone[];
  onNavigatePolicy: (slug: string) => void;
}

const POLICY_LINKS = [
  { slug: 'shipping', label: 'Shipping & Delivery' },
  { slug: 'returns', label: 'Returns & Refunds' },
  { slug: 'privacy', label: 'Privacy Policy' },
  { slug: 'cookies', label: 'Cookie Policy' },
  { slug: 'terms', label: 'Terms of Sale' },
];

export function PolicyView({ page, shippingZones, onNavigatePolicy }: PolicyViewProps) {
  if (!page) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#0B4C8C]">Policy page not found</h1>
      </div>
    );
  }

  const sections = page.contentMarkdown.replace(/^(##.*)\n/gm, '$1\n\n').split(/\n\n+/);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap gap-2 pb-6 border-b border-[#D4DEEA]">
        {POLICY_LINKS.map((link) => (
          <button
            key={link.slug}
            type="button"
            onClick={() => onNavigatePolicy(link.slug)}
            className={`min-h-11 px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              page.slug === link.slug
                ? 'bg-[#0B4C8C] text-white'
                : 'bg-[#F3F6FA] text-[#33455C] hover:bg-[#E7EEF7]'
            }`}
          >
            {link.label}
          </button>
        ))}
      </div>

      <div className="mt-8 max-w-3xl">
        <p className="text-xs text-[#556478]">
          {page.approvalStatus === 'approved_by_business'
            ? 'Last updated'
            : 'Draft, last updated'} {new Date(page.updatedAt).toLocaleDateString('en-GB')}
        </p>

        <h1 className="page-heading mt-2 font-display text-3xl font-bold text-[#0B4C8C]"><span>{page.title}</span></h1>

        {page.approvalStatus !== 'approved_by_business' && (
          <div className="mt-5 p-4 rounded-md bg-[#F6F8FB] border border-[#CFD9E7] text-sm text-[#3D4E63] leading-relaxed">
            This policy is a draft. Accrington Surgical is still reviewing it, so the final wording
            may change.
          </div>
        )}

        <div className="mt-7 space-y-4 text-sm sm:text-[15px] leading-relaxed text-[#2C3C50]">
          {sections.map((block, idx) => {
            if (block.startsWith('## ')) {
              return (
                <h2 key={idx} className="pt-3 font-display text-lg font-semibold text-[#0B4C8C]">
                  {block.replace(/^##\s+/, '')}
                </h2>
              );
            }
            if (block.includes('\n- ') || block.startsWith('- ')) {
              const items = block
                .split('\n')
                .filter((line) => line.startsWith('- '))
                .map((line) => line.replace(/^-\s+/, ''));
              return (
                <ul key={idx} className="list-disc pl-5 space-y-2">
                  {items.map((item, i) => (
                    <li key={i}>{item.replace(/\*\*/g, '')}</li>
                  ))}
                </ul>
              );
            }
            return <p key={idx}>{block}</p>;
          })}
        </div>
      </div>

      {/* Live Destination Rules Table on Shipping Page */}
      {page.slug === 'shipping' && (
        <div className="mt-12">
          <h2 className="font-display text-xl font-semibold text-[#0B4C8C] mb-4">
            Where we deliver
          </h2>
          <ul className="border-t border-[#C3D0DE]">
            {shippingZones.map((zone) => (
              <li
                key={zone.countryCode}
                className="grid gap-x-8 gap-y-1 border-b border-[#C3D0DE] py-4 text-[15px] sm:grid-cols-[13rem_9rem_1fr]"
              >
                <span className="font-semibold text-[#0A1E33]">{zone.countryName}</span>
                <span className="tabular-nums text-[#0A1E33]">
                  {zone.onlineCheckoutEnabled
                    ? formatMinorMoney(zone.baseShippingMinor, zone.currencyCode)
                    : 'By quote'}
                </span>
                <span className="text-[#485E75]">{zone.estimatedDeliveryText}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
