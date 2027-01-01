import type { AppView } from './Header.tsx';
import { NavLink } from './NavLink.tsx';

export function NotFoundView({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  return (
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-20 sm:py-28">
      <h1 className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">
        We can’t find that page
      </h1>
      <p className="mt-3 max-w-[36rem] text-[15px] leading-relaxed text-[#485E75]">
        It may have moved. Try the online shop, or contact us with the code you need.
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
        <NavLink
          to={{ name: 'catalogue' }}
          onNavigate={onNavigate}
          className="btn-curtain inline-flex h-12 items-center rounded-md bg-[#0B4C8C] px-7 text-[15px] font-semibold text-white"
        >
          Go to the online shop
        </NavLink>
        <NavLink
          to={{ name: 'contact' }}
          onNavigate={onNavigate}
          className="editorial-link text-[15px] font-semibold text-[#0B4C8C]"
        >
          Contact us
        </NavLink>
      </div>
    </div>
  );
}
