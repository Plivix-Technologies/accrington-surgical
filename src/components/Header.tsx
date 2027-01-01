import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Heart, Menu, ShoppingCart, User, X } from 'lucide-react';
import type { DisplayCurrency } from '../shared/money.ts';
import type { AuthUser, Product } from '../shared/types.ts';
import { BrandMark } from './BrandMark.tsx';
import { CustomSelect } from './CustomSelect.tsx';
import { NavLink } from './NavLink.tsx';
import { SearchBox } from './SearchBox.tsx';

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
    <span
      key={count}
      className="count-pop absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#0A6AB8] px-1 text-xs font-semibold tabular-nums text-white"
    >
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
  const [tucked, setTucked] = useState(false);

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

  // One line under the menu slides to the page you are on. The browser moves it by
  // itself, so it stays smooth while the new page is being built.
  const navRef = useRef<HTMLElement | null>(null);
  const markerRef = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const marker = markerRef.current;
    if (!nav || !marker) return;
    const place = () => {
      const link = nav.querySelector<HTMLElement>('[aria-current="page"]');
      marker.style.opacity = link ? '1' : '0';
      if (link)
        marker.style.transform = `translate3d(${link.offsetLeft + 8}px, 0, 0) scaleX(${(link.offsetWidth - 16) / 100})`;
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(nav);
    return () => watch.disconnect();
  }, [currentView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const go = (view: AppView) => {
    setMenuOpen(false);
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
    'icon-btn relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#0A1E33] transition-colors hover:bg-[#EAF2FA]';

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
    <header
      style={{ viewTransitionName: 'site-header' }}
      className="pointer-events-none fixed inset-x-0 top-0 z-40"
    >
      <div className="pointer-events-auto relative bg-white">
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

          <SearchBox
            products={products}
            showPrices={Boolean(authUser)}
            displayCurrency={displayCurrency}
            onNavigate={go}
            onOpenChange={setResultsOpen}
            away={hideRow}
          />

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
      </div>

      <div
        data-away={hideRow}
        className="slide-under pointer-events-auto relative -z-10 hidden bg-[#0B4C8C] text-white lg:block"
      >
        <div className="mx-auto flex h-11 max-w-[var(--container-max)] items-center justify-between px-[var(--gutter)]">
          <nav
            ref={navRef}
            aria-label="Main navigation"
            className="relative flex h-full items-center gap-6 xl:gap-8"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.view}
                onNavigate={go}
                current={item.active}
                className={`nav-link -mx-2 flex h-full items-center whitespace-nowrap px-2 text-[14.5px] font-medium transition-colors focus-visible:outline-white ${
                  item.active ? '' : 'text-white/85 hover:text-white'
                }`}
              >
                {item.label}
              </NavLink>
            ))}
            <span ref={markerRef} aria-hidden="true" className="nav-marker" />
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

      <div
        data-away={!menuOpen}
        className="slide-under pointer-events-auto absolute inset-x-0 top-[112px] -z-20 max-h-[calc(100dvh-112px)] overflow-y-auto border-t border-[#D4DEEA] bg-white px-[var(--gutter)] pb-6 pt-2 shadow-[0_24px_40px_-20px_rgba(7,27,48,0.4)] lg:hidden"
      >
        <nav aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.view}
              onNavigate={go}
              current={item.active}
              className={`menu-row -mx-3 block border-b border-[#E3EBF4] px-3 py-3 text-[17px] font-medium ${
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
    </header>
  );
}
