import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { searchProducts } from '../lib/productSearch.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Product } from '../shared/types.ts';
import type { AppView } from './Header.tsx';
import { NavLink } from './NavLink.tsx';
import { Photo } from './Photo.tsx';

/** Shown before anything is typed, and when nothing matches: one from each of four ranges. */
const SUGGESTED_SLUGS = [
  'as-00734-tungsten-carbide-surgical-scissors',
  'ad-0018-dental-extraction-forceps-fig-18',
  'pct-heavy-duty-podiatry-nail-nipper',
  'insulated-bipolar-electrosurgery-forceps',
];

interface SearchBoxProps {
  products: Product[];
  showPrices: boolean;
  displayCurrency: DisplayCurrency;
  onNavigate: (view: AppView) => void;
  /** Tells the header to keep the row in place while the list is open. */
  onOpenChange: (open: boolean) => void;
  away: boolean;
}

/** The typed letters in bold where they appear in a name. */
function Marked({ text, query }: { text: string; query: string }): ReactNode {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <b className="font-bold text-[#0A6AB8]">{text.slice(at, at + query.length)}</b>
      {text.slice(at + query.length)}
    </>
  );
}

export function SearchBox({ products, showPrices, displayCurrency, onNavigate, onOpenChange, away }: SearchBoxProps) {
  const [query, setQuery] = useState('');
  const [open, setOpenState] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listId = useId();
  const typed = query.trim();

  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange(next);
  };

  const matches = useMemo(() => searchProducts(products, typed), [products, typed]);
  const suggested = useMemo(() => {
    const picked = SUGGESTED_SLUGS.map((slug) => products.find((p) => p.slug === slug)).filter(
      (p): p is Product => Boolean(p)
    );
    return [...picked, ...products.filter((p) => !picked.includes(p))].slice(0, 4);
  }, [products]);
  const categories = useMemo(
    () => Array.from(new Map(products.map((p) => [p.categorySlug, p.categoryName])), ([slug, name]) => ({ slug, name })),
    [products]
  );

  const nothing = typed !== '' && matches.length === 0;
  const shown = matches.length > 0 ? matches.slice(0, 5) : suggested;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!formRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  });

  const go = (view: AppView) => {
    setOpen(false);
    inputRef.current?.blur();
    if (view.name === 'product') setQuery('');
    onNavigate(view);
  };

  // Arrow keys walk through the list; Escape closes it
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Escape') {
      // The browser would clear the box, which opens the list again
      e.preventDefault();
      inputRef.current?.focus();
      setOpen(false);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-suggestion]') ?? []);
    if (links.length === 0) return;
    e.preventDefault();
    const now = links.indexOf(document.activeElement as HTMLElement);
    const next = now + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) inputRef.current?.focus();
    else links[Math.min(next, links.length - 1)].focus();
  };

  return (
    <form
      ref={formRef}
      role="search"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        // Tabbing out of the box closes the list
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        go({ name: 'catalogue', search: typed || undefined });
      }}
      data-away={away}
      className="slide-under absolute inset-x-0 top-[60px] -z-10 bg-white px-[var(--gutter)] pb-2.5 lg:visible! lg:relative lg:top-0 lg:z-auto lg:col-start-2 lg:row-start-1 lg:transform-none! lg:px-0 lg:pb-0"
    >
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        aria-label="Search by instrument name or code"
        aria-controls={open ? listId : undefined}
        aria-expanded={open}
        autoComplete="off"
        placeholder="Search by name or code"
        className="h-[42px] w-full rounded-md border border-[#B9C8D8] bg-white pl-4 pr-12 text-base text-[#0A1E33] placeholder:text-[#5A6E82] focus:border-[#0A6AB8] focus:outline-none lg:h-11 lg:text-[15px]"
      />
      <button
        type="submit"
        aria-label="Search"
        className="icon-btn absolute right-[calc(var(--gutter)+3px)] top-[3px] flex h-9 w-10 cursor-pointer items-center justify-center rounded text-[#0B4C8C] lg:right-[3px] lg:h-[38px]"
      >
        <Search className="h-5 w-5" />
      </button>

      {open && products.length > 0 && (
        <div
          id={listId}
          className="search-list absolute inset-x-[var(--gutter)] top-[calc(100%-4px)] max-h-[calc(100dvh-130px)] overflow-y-auto rounded-md border border-[#D4DEEA] bg-white py-2 shadow-[0_18px_40px_-16px_rgba(7,27,48,0.35)] lg:inset-x-0 lg:top-[calc(100%+4px)]"
        >
          <p className="px-4 pb-1.5 pt-1 text-[13px] text-[#5A6E82]" role="status">
            {nothing ? (
              `No product called “${typed}”. People often look for these.`
            ) : typed ? (
              `${matches.length} ${matches.length === 1 ? 'product' : 'products'}`
            ) : (
              'Suggested products'
            )}
          </p>
          {shown.map((item) => {
            const price = item.variants[0]?.priceMinor;
            return (
              <NavLink
                key={item.id}
                to={{ name: 'product', slug: item.slug }}
                onNavigate={go}
                suggestion
                className="menu-row flex items-center gap-3 px-4 py-2 hover:bg-[#F0F5FA] focus-visible:bg-[#F0F5FA] focus-visible:-outline-offset-2"
              >
                <Photo
                  src={(item.images.find((i) => i.isPrimary) || item.images[0])?.url || undefined}
                  alt=""
                  className="h-11 w-11 shrink-0 object-contain"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-[#0A1E33]">
                    <Marked text={item.name} query={typed} />
                  </span>
                  <span className="block text-[13px] text-[#5A6E82]">{item.sku}</span>
                </span>
                {showPrices && price != null && (
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-[#0A1E33]">
                    {formatDisplayMoney(price, displayCurrency)}
                  </span>
                )}
              </NavLink>
            );
          })}

          {matches.length > shown.length ? (
            <NavLink
              to={{ name: 'catalogue', search: typed }}
              onNavigate={go}
              suggestion
              className="menu-row mt-1 block border-t border-[#E3EBF4] px-4 pb-1.5 pt-3 text-sm font-semibold text-[#0B4C8C] hover:underline"
            >
              See all {matches.length} products
            </NavLink>
          ) : (
            matches.length === 0 && (
              <div className="mt-1 border-t border-[#E3EBF4] px-4 pb-1.5 pt-3">
                <ul className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <li key={cat.slug}>
                      <NavLink
                        to={{ name: 'catalogue', category: cat.slug }}
                        onNavigate={go}
                        suggestion
                        className="block rounded-md bg-[#EAF2FA] px-3 py-2 text-[13px] font-medium text-[#0B4C8C] hover:bg-[#D6E6F5]"
                      >
                        {cat.name}
                      </NavLink>
                    </li>
                  ))}
                </ul>
                {nothing && (
                  <NavLink
                    to={{ name: 'contact', prefillProduct: typed }}
                    onNavigate={go}
                    suggestion
                    className="mt-3 inline-block text-sm font-semibold text-[#0B4C8C] underline underline-offset-4"
                  >
                    Ask us to find it for you
                  </NavLink>
                )}
              </div>
            )
          )}
        </div>
      )}
    </form>
  );
}
