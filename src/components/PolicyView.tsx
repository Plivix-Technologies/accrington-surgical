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
        <h1 className="font-display text-2xl font-semibold text-[#0B2A52]">Policy page not found</h1>
      </div>
    );
  }

  const sections = page.contentMarkdown.split(/\n\n+/);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-wrap gap-2 pb-6 border-b border-[#DCE4EF]">
        {POLICY_LINKS.map((link) => (
          <button
            key={link.slug}
            type="button"
            onClick={() => onNavigatePolicy(link.slug)}
            className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              page.slug === link.slug
                ? 'bg-[#0E3B75] text-white'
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
            ? 'Business-approved policy'
            : 'Draft template — pending Accrington Surgical legal review and sign-off before launch'}{' '}
          &middot; Updated {new Date(page.updatedAt).toLocaleDateString('en-GB')}
        </p>

        <h1 className="mt-2 font-display text-3xl font-bold text-[#0B2A52]">{page.title}</h1>

        {page.approvalStatus !== 'approved_by_business' && (
          <div className="mt-5 p-4 rounded-md bg-[#F6F8FB] border border-[#CFD9E7] text-xs text-[#3D4E63] leading-relaxed">
            <strong className="text-[#0B2A52]">Pre-launch review notice:</strong> This editable
            policy page contains structured placeholder wording only. Accrington Surgical must review
            and approve final UK and international destination wording with qualified legal advisers
            in the Admin Console before accepting live orders.
          </div>
        )}

        <div className="mt-7 space-y-4 text-sm sm:text-[15px] leading-relaxed text-[#2C3C50]">
          {sections.map((block, idx) => {
            if (block.startsWith('## ')) {
              return (
                <h2 key={idx} className="pt-3 font-display text-lg font-semibold text-[#0B2A52]">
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
          <h2 className="font-display text-xl font-semibold text-[#0B2A52] mb-4">
            Configured Destination Controls
          </h2>
          <div className="overflow-x-auto border border-[#DCE4EF] rounded-lg bg-white">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#F6F8FB] border-b border-[#DCE4EF] text-xs text-[#3B4C62]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Destination</th>
                  <th className="py-3 px-4 font-semibold">Online Checkout</th>
                  <th className="py-3 px-4 font-semibold">Currency</th>
                  <th className="py-3 px-4 font-semibold">Base Delivery</th>
                  <th className="py-3 px-4 font-semibold">Delivery &amp; Tax Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F7]">
                {shippingZones.map((zone) => (
                  <tr key={zone.countryCode}>
                    <td className="py-3.5 px-4 font-medium text-[#0B2A52] whitespace-nowrap">
                      {zone.countryName} ({zone.countryCode})
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {zone.onlineCheckoutEnabled ? (
                        <span className="font-medium text-[#0E5132]">Enabled</span>
                      ) : (
                        <span className="text-[#556478]">Enquiry / Quote Only</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">{zone.currencyCode}</td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                      {zone.onlineCheckoutEnabled
                        ? formatMinorMoney(zone.baseShippingMinor, zone.currencyCode)
                        : 'Confirmed on quote'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A5B70] max-w-md">
                      {zone.estimatedDeliveryText}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
