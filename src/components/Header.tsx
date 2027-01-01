import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Menu, Search, ShoppingCart, User, X } from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { AuthUser, Product } from '../shared/types.ts';
import { BrandMark } from './BrandMark.tsx';
import { CustomSelect } from './CustomSelect.tsx';
import { EXPO_EASE } from './MotionPrimitives.tsx';
import { NavLink } from './NavLink.tsx';
import { Photo } from './Photo.tsx';

const CURRENCY_OPTIONS = [
  { value: 'GBP', label: 'GBP £' },
  { value: 'EUR', label: 'EUR €' },
  { value: 'USD', label: 'USD $' },
  { value: 'AUD', label: 'AUD A$' },
];

export type AppView =
  | { name: 'not-found'; path: string }
  | { name: 'home' }
  | { name: 'about' }
  | { name: 'services' }
  | { name: 'quality' }
  | { name: 'news' }
  | { name: 'payment-options' }
  | { name: 'credit-account' }
  | { name: 'catalogue'; category?: string; search?: string }
  | { name: 'product'; slug: string }
  | { name: 'checkout' }
  | { name: 'order-confirmed' }
  | { name: 'checkout-result'; status?: string; orderNumber?: string }
  | { name: 'track-order' }
  | { name: 'contact'; prefillProduct?: string }
  | { name: 'faq' }
  | { name: 'policy'; slug: string }
  | { name: 'account'; mode?: 'login' | 'register' }
  | { name: 'admin' };

interface HeaderProps {
  currentView: AppView;
  products: Product[];
  displayCurrency: DisplayCurrency;
  onChangeCurrency: (currency: DisplayCurrency) => void;
  onNavigate: (view: AppView) => void;
  basketCount: number;
  wishlistCount: number;
  onOpenBasket: () => void;
  onOpenWishlist: () => void;
  authUser: AuthUser | null;
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span key={count} className="count-pop absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#0A6AB8] px-1 text-xs font-semibold tabular-nums text-white">
      {count}
    </span>
  );
}

export function Header({
  currentView,
  products,
  displayCurrency,
  onChangeCurrency,
  onNavigate,
  basketCount,
  wishlistCount,
  onOpenBasket,
  onOpenWishlist,
  authUser,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [tucked, setTucked] = useState(false);
  const searchRef = useRef<HTMLFormElement | null>(null);

  // The second row tucks away while reading down the page and returns on the way up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 160) setTucked(false);
      else if (Math.abs(y - last) > 6) setTucked(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.label.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [products, query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setResultsOpen(false);
      setMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!searchRef.current?.contains(e.target as Node)) setResultsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const go = (view: AppView) => {
    setMenuOpen(false);
    setResultsOpen(false);
    onNavigate(view);
  };

  const navItems: Array<{ label: string; view: AppView; active: boolean }> = [
    {
      label: 'Home',
      view: { name: 'home' },
      active: currentView.name === 'home',
    },
    {
      label: 'About',
      view: { name: 'about' },
      active: currentView.name === 'about',
    },
    {
      label: 'Services',
      view: { name: 'services' },
      active: currentView.name === 'services',
    },
    {
      label: 'Product Category',
      view: { name: 'catalogue', category: 'general-surgical' },
      active: currentView.name === 'catalogue' && Boolean(currentView.category),
    },
    {
      label: 'Online Shop',
      view: { name: 'catalogue' },
      active: currentView.name === 'catalogue' && !currentView.category,
    },
    {
      label: 'News',
      view: { name: 'news' },
      active: currentView.name === 'news',
    },
    {
      label: 'Quality',
      view: { name: 'quality' },
      active: currentView.name === 'quality',
    },
    {
      label: "FAQ's",
      view: { name: 'faq' },
      active: currentView.name === 'faq',
    },
    {
      label: 'Contact',
      view: { name: 'contact' },
      active: currentView.name === 'contact',
    },
  ];

  const isStaff = authUser?.role === 'admin' || authUser?.role === 'staff';
  const hideRow = tucked && !menuOpen && !resultsOpen;
  const iconButton =
    'relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#0A1E33] transition-colors hover:bg-[#EAF2FA]';

  const accountLinks = authUser ? (
    <>
      {isStaff && (
        <NavLink to={{ name: 'admin' }} onNavigate={go} className="hover:underline">
          Staff
        </NavLink>
      )}
      <NavLink to={{ name: 'account' }} onNavigate={go} className="hover:underline">
        My account
      </NavLink>
    </>
  ) : (
    <>
      <NavLink to={{ name: 'account', mode: 'login' }} onNavigate={go} className="hover:underline">
        Login
      </NavLink>
      <NavLink to={{ name: 'account', mode: 'register' }} onNavigate={go} className="hover:underline">
        Register
      </NavLink>
    </>
  );

  return (
    <header style={{ viewTransitionName: 'site-header' }} className="fixed inset-x-0 top-0 z-40 bg-white">
      <div className="mx-auto grid max-w-[var(--container-max)] grid-cols-[1fr_auto] items-center gap-x-4 px-[var(--gutter)] lg:grid-cols-[auto_1fr_auto] lg:gap-x-10">
        <NavLink
          to={{ name: 'home' }}
          onNavigate={go}
          label="Accrington Surgical Instrument Suppliers Ltd, home"
          className="flex h-[60px] min-w-0 items-center gap-2.5 lg:h-[72px] lg:gap-3"
        >
          <BrandMark className="h-10 w-auto lg:h-12" />
          <span className="min-w-0 whitespace-nowrap leading-[1.15] text-[#0B4C8C]">
            <span className="block text-[15px] font-semibold tracking-[-0.01em] lg:text-[19px]">
              Accrington Surgical
            </span>
            <span className="block text-[11.5px] font-medium lg:text-[13.5px]">
              Instrument Suppliers Ltd
            </span>
          </span>
        </NavLink>

        <form
          ref={searchRef}
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go({ name: 'catalogue', search: query.trim() });
          }}
          className={`relative col-span-2 row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:block ${
            hideRow ? 'hidden' : 'pb-2.5 lg:pb-0'
          }`}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setResultsOpen(true);
            }}
            onFocus={() => setResultsOpen(true)}
            aria-label="Search by instrument name or code"
            placeholder="Search by name or code"
            className="h-[42px] w-full rounded-md border border-[#B9C8D8] bg-white pl-4 pr-12 text-base text-[#0A1E33] placeholder:text-[#5A6E82] focus:border-[#0A6AB8] focus:outline-none lg:h-11 lg:text-[15px]"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-0 top-0 flex h-[42px] w-12 cursor-pointer items-center justify-center text-[#0B4C8C] lg:h-11"
          >
            <Search className="h-5 w-5" />
          </button>

          {resultsOpen && query.trim().length >= 2 && (
            <div className="absolute inset-x-0 top-[calc(100%+4px)] overflow-hidden rounded-md border border-[#D4DEEA] bg-white shadow-[0_18px_40px_-16px_rgba(7,27,48,0.35)]">
              {matches.length === 0 ? (
                <p className="px-4 py-3 text-sm text-[#485E75]">
                  Nothing matches “{query.trim()}”. Try part of the name or code.
                </p>
              ) : (
                matches.map((item) => {
                  const price = item.variants[0]?.priceMinor;
                  return (
                    <NavLink
                      key={item.id}
                      to={{ name: 'product', slug: item.slug }}
                      onNavigate={(view) => {
                        setQuery('');
                        go(view);
                      }}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F3F6FA]"
                    >
                      <Photo
                        src={(item.images.find((i) => i.isPrimary) || item.images[0])?.url || undefined}
                        alt=""
                        className="h-11 w-11 shrink-0 object-contain"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-[#0A1E33]">
                          {item.name}
                        </span>
                        <span className="block text-[13px] text-[#5A6E82]">{item.sku}</span>
                      </span>
                      {authUser && price != null && (
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-[#0A1E33]">
                          {formatDisplayMoney(price, displayCurrency)}
                        </span>
                      )}
                    </NavLink>
                  );
                })
              )}
            </div>
          )}
        </form>

        <div className="flex items-center gap-0.5 lg:gap-1">
          <div className="mr-3 hidden items-center gap-5 text-[15px] font-medium text-[#0A1E33] lg:flex">
            {accountLinks}
          </div>
          <NavLink
            to={{ name: 'account' }}
            onNavigate={go}
            label={authUser ? 'My account' : 'Login or register'}
            className={`${iconButton} lg:hidden`}
          >
            <User className="h-[21px] w-[21px]" />
          </NavLink>
          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label={`Saved list, ${wishlistCount} items`}
            title="Saved list"
            className={`${iconButton} max-sm:hidden`}
          >
            <Heart className="h-[21px] w-[21px]" />
            <CountBadge count={wishlistCount} />
          </button>
          <button
            type="button"
            data-cart-button
            onClick={onOpenBasket}
            aria-label={`Cart, ${basketCount} items`}
            title="Cart"
            className={iconButton}
          >
            <ShoppingCart className="h-[21px] w-[21px]" />
            <CountBadge count={basketCount} />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className={`${iconButton} lg:hidden`}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      <div className={`bg-[#0B4C8C] text-white ${hideRow ? 'hidden' : 'hidden lg:block'}`}>
        <div className="mx-auto flex h-11 max-w-[var(--container-max)] items-center justify-between px-[var(--gutter)]">
          <nav aria-label="Main navigation" className="flex h-full items-center gap-6 xl:gap-8">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.view}
                onNavigate={go}
                current={item.active}
                className={`relative flex h-full items-center whitespace-nowrap text-[14.5px] font-medium transition-colors focus-visible:outline-white ${
                  item.active ? '' : 'text-white/85 hover:text-white'
                }`}
              >
                {item.label}
                {item.active && (
                  <motion.span
                    layoutId="nav-marker"
                    transition={{ duration: 0.5, ease: EXPO_EASE }}
                    className="absolute inset-x-0 bottom-0 h-[3px] bg-white"
                  />
                )}
              </NavLink>
            ))}
          </nav>
          <CustomSelect
            id="header-currency"
            ariaLabel="Display currency"
            value={displayCurrency}
            onChange={(val) => onChangeCurrency(val as DisplayCurrency)}
            options={CURRENCY_OPTIONS}
            variant="dark"
            align="right"
            className="w-[88px]"
            menuClassName="min-w-[8rem]"
          />
        </div>
      </div>

      {menuOpen && (
        <div className="menu-open max-h-[calc(100dvh-112px)] overflow-y-auto border-t border-[#D4DEEA] bg-white px-[var(--gutter)] pb-6 pt-2 shadow-[0_24px_40px_-20px_rgba(7,27,48,0.4)] lg:hidden">
          <nav aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.view}
                onNavigate={go}
                current={item.active}
                className={`block border-b border-[#E3EBF4] py-3 text-[17px] font-medium ${
                  item.active ? 'text-[#0A6AB8]' : 'text-[#0A1E33]'
                }`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px] font-semibold text-[#0B4C8C]">
            {accountLinks}
            <NavLink to={{ name: 'track-order' }} onNavigate={go} className="hover:underline">
              Track order
            </NavLink>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenWishlist();
              }}
              className="cursor-pointer hover:underline"
            >
              Saved list ({wishlistCount})
            </button>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <label htmlFor="mobile-currency" className="text-[15px] text-[#485E75]">
              Currency
            </label>
            <CustomSelect
              id="mobile-currency"
              ariaLabel="Currency"
              value={displayCurrency}
              onChange={(val) => onChangeCurrency(val as DisplayCurrency)}
              options={CURRENCY_OPTIONS}
              variant="compact"
              className="w-[120px]"
            />
          </div>
        </div>
      )}
    </header>
  );
}
