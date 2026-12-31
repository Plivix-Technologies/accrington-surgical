import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { VERIFIED_FAQS } from '../shared/verifiedCatalogue.ts';

interface FaqViewProps {
  onContact: () => void;
}

export function FaqView({ onContact }: FaqViewProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <p className="text-xs font-medium text-[#0B4C8C]">Customer Information</p>
      <h1 className="mt-1.5 font-display text-3xl font-bold text-[#0B4C8C]">
        Frequently Asked Questions
      </h1>
      <p className="mt-2.5 text-sm sm:text-base text-[#4A5B70] leading-relaxed">
        Clear guidance on catalogue quotations, UK and international ordering, genuine product
        imagery, and payment security.
      </p>

      <div className="mt-8 divide-y divide-[#D4DEEA] border-y border-[#D4DEEA]">
        {VERIFIED_FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className="py-5">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-4 text-left"
              >
                <span className="font-display text-base font-semibold text-[#0B4C8C]">
                  {item.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#0B4C8C] shrink-0 transition-transform duration-150 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-sm text-[#3D4E63] leading-relaxed pr-8">{item.answer}</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 bg-[#F6F8FB] border border-[#D4DEEA] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0B4C8C]">
            Need specific instrument documentation or international export advice?
          </h2>
          <p className="mt-1 text-sm text-[#4A5B70]">
            Speak directly with Accrington Surgical in Lancashire, UK.
          </p>
        </div>
        <button
          type="button"
          onClick={onContact}
          className="px-4 py-2.5 rounded-md bg-[#0B4C8C] text-white text-sm font-medium hover:bg-[#0B4C8C] whitespace-nowrap shrink-0"
        >
          Contact us
        </button>
      </div>
    </div>
  );
}
