import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { AuthUser, Product } from '../shared/types.ts';
import { BrandMark } from './BrandMark.tsx';
import { CustomSelect } from './CustomSelect.tsx';
import { EXPO_EASE } from './MotionPrimitives.tsx';
import { viewToPath } from '../lib/seo.ts';

const CURRENCY_OPTIONS = [
  { value: 'GBP', label: 'GBP £' },
  { value: 'EUR', label: 'EUR €' },
  { value: 'USD', label: 'USD $' },
  { value: 'AUD', label: 'AUD A$' },
];

export type AppView =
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
  introReady?: boolean;
}

const BRAND_LABEL = 'Accrington Surgical';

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
  introReady = true,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const liveMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
  }, [products, searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        searchOpen &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node) &&
        !(e.target as HTMLElement)?.closest('[data-search-toggle="true"]')
      ) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ name: 'catalogue', search: searchQuery.trim() });
    setSearchOpen(false);
    setMobileMenuOpen(false);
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

  const brandChars = useMemo(() => BRAND_LABEL.split(''), []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 px-[var(--gutter)] pointer-events-none transition-[padding] duration-300 ${
        scrolled ? 'pt-2.5 sm:pt-3' : 'pt-3.5 sm:pt-5'
      }`}
    >
      <div className="mx-auto max-w-[var(--container-max)] flex items-center justify-between gap-3 sm:gap-4">
        {/* Zone 1: Official Logo & Full Company Name Lockup */}
        <button
          type="button"
          onClick={() => {
            onNavigate({ name: 'home' });
            setMobileMenuOpen(false);
          }}
          aria-label="Accrington Surgical Instrument Suppliers Ltd home"
          className={`header-capsule ${
            scrolled ? 'header-capsule-scrolled py-1.5' : 'py-1.5'
          } pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full pl-1.5 pr-2.5 sm:pl-2 sm:pr-4 max-w-[60vw] sm:max-w-none text-white whitespace-nowrap shrink-0 transition-all duration-300 hover:scale-[1.01] cursor-pointer`}
        >
          <motion.span
            initial={{ rotate: -90, scale: 0.65, opacity: 0 }}
            animate={
              introReady
                ? { rotate: 0, scale: 1, opacity: 1 }
                : { rotate: -90, scale: 0.65, opacity: 0 }
            }
            transition={{ duration: 0.78, delay: 0.1, ease: EXPO_EASE }}
            className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white p-0.5 shrink-0 brand-mark-tilt"
          >
            <BrandMark className="w-full h-full rounded-full" />
          </motion.span>
          <span className="flex flex-col items-start leading-tight text-left min-w-0">
            <span aria-hidden="true" className="inline-flex items-center text-[11.5px] sm:text-[13.5px] font-semibold tracking-[-0.015em]">
              {brandChars.map((ch, idx) => (
                <motion.span
                  key={`${ch}-${idx}`}
                  initial={{ y: '118%', opacity: 0 }}
                  animate={
                    introReady
                      ? { y: '0%', opacity: 1 }
                      : { y: '118%', opacity: 0 }
                  }
                  transition={{
                    duration: 0.68,
                    delay: 0.16 + idx * 0.022,
                    ease: EXPO_EASE,
                  }}
                  className="brand-char-roll"
                  style={{ ['--char-delay' as string]: `${idx * 18}ms` }}
                >
                  <span className="brand-shimmer">{ch === ' ' ? '\u00A0' : ch}</span>
                  <span className="text-[#CBE7FF]">{ch === ' ' ? '\u00A0' : ch}</span>
                </motion.span>
              ))}
            </span>
            <span className="text-[8.5px] sm:text-[9.5px] font-medium tracking-[0.03em] text-[#CBE7FF]/90 truncate max-w-full">
              Instrument Suppliers Ltd
            </span>
          </span>
        </button>

        {/* Zone 2: Floating Center Navigation Capsule — Exact Client Header Columns */}
        <motion.nav
          aria-label="Main navigation"
          initial={{ y: 12, opacity: 0 }}
          animate={introReady ? { y: 0, opacity: 1 } : { y: 12, opacity: 0 }}
          transition={{ duration: 0.68, delay: 0.24, ease: EXPO_EASE }}
          className={`header-capsule ${
            scrolled ? 'header-capsule-scrolled py-1.5' : 'py-2'
          } pointer-events-auto hidden xl:flex items-center gap-3.5 2xl:gap-5 rounded-full px-4 2xl:px-5 text-[12px] 2xl:text-[12.5px] font-medium transition-all duration-300`}
        >
          {navItems.map((item) => (
            <a
              key={item.label}
              href={viewToPath(item.view)}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.view);
              }}
              aria-current={item.active ? 'page' : undefined}
              className={`nav-link whitespace-nowrap shrink-0 cursor-pointer ${
                item.active ? 'text-white font-semibold' : 'text-[#D6E6F7] hover:text-white'
              }`}
            >
              <span className="text-roll">
                <span>{item.label}</span>
                <span aria-hidden="true" className="text-white">
                  {item.label}
                </span>
              </span>
            </a>
          ))}
        </motion.nav>

        {/* Zone 3: Floating Action Capsule — Currency, Search, Saved, Account & Cart */}
        <div
          className={`header-capsule ${
            scrolled ? 'header-capsule-scrolled py-1' : 'py-1.5'
          } pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-full pl-2 pr-1.5 transition-all duration-300 shrink-0`}
        >
          <div className="hidden sm:block shrink-0">
            <CustomSelect
              id="header-currency"
              ariaLabel="Display currency"
              value={displayCurrency}
              onChange={(val) => onChangeCurrency(val as DisplayCurrency)}
              options={CURRENCY_OPTIONS}
              variant="dark"
              align="right"
              className="w-[82px]"
              menuClassName="min-w-[8rem]"
            />
          </div>

          <motion.button
            type="button"
            data-search-toggle="true"
            whileTap={{ scale: 0.9 }}
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search instruments"
            aria-expanded={searchOpen}
            className={`h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors shrink-0 cursor-pointer ${
              searchOpen ? 'bg-white/20 text-white' : 'text-[#D6E6F7] hover:bg-white/12 hover:text-white'
            }`}
          >
            <Search className="w-[15px] h-[15px]" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onOpenWishlist}
            aria-label={`Saved list (${wishlistCount})`}
            className="relative h-8 w-8 inline-flex items-center justify-center rounded-full text-[#D6E6F7] hover:bg-white/12 hover:text-white transition-colors shrink-0 cursor-pointer"
            title="Saved Instruments"
          >
            <Bookmark className="w-[15px] h-[15px]" />
            <AnimatePresence mode="popLayout">
              {wishlistCount > 0 && (
                <motion.span
                  key={wishlistCount}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#9ED0FF] text-[#073566] text-[9.5px] font-mono font-semibold inline-flex items-center justify-center tabular-nums"
                >
                  {wishlistCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {authUser && (authUser.role === 'admin' || authUser.role === 'staff') && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'admin' })}
              aria-label="Open staff console"
              className="hidden sm:inline-flex items-center justify-center h-8 w-8 rounded-full text-[#9ED0FF] hover:bg-white/12 hover:text-white transition-colors shrink-0 cursor-pointer"
              title="Staff Console"
            >
              <ShieldCheck className="w-[15px] h-[15px]" />
            </button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onOpenBasket}
            aria-label={`Open cart (${basketCount})`}
            className="group/btn inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3.5 rounded-full bg-[#9ED0FF] hover:bg-white text-[#073566] text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cart</span>
            <AnimatePresence mode="popLayout">
              {basketCount > 0 && (
                <motion.span
                  key={basketCount}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="font-mono text-[11px] font-semibold tabular-nums"
                >
                  ({basketCount})
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="xl:hidden h-8 w-8 inline-flex items-center justify-center rounded-full text-[#D6E6F7] hover:bg-white/12 hover:text-white shrink-0 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Floating Instant Search Panel */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            ref={searchContainerRef}
            initial={{ opacity: 0, y: -12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: EXPO_EASE }}
            className="pointer-events-auto mx-auto mt-3 w-full max-w-2xl bg-white/98 backdrop-blur-xl border border-[#D4DEEA] rounded-2xl shadow-[0_24px_60px_-20px_rgba(7,27,48,0.35)] p-2.5 sm:p-3.5"
          >
            <form onSubmit={submitSearch} className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#485E75] absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search instruments or code..."
                  autoFocus
                  className="w-full h-10 pl-9 sm:pl-10 pr-3 rounded-full border border-[#D4DEEA] bg-[#F3F6FA] text-sm text-[#0A1E33] placeholder:text-[#64748B] focus:border-[#0A6AB8] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              <button
                type="submit"
                className="btn-curtain h-10 px-4 sm:px-5 rounded-full bg-[#0B4C8C] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="h-9 w-9 inline-flex items-center justify-center rounded-full text-[#64748B] hover:bg-[#EEF2F6] hover:text-[#0A1E33] shrink-0 cursor-pointer sm:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            <AnimatePresence>
              {liveMatches.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2, ease: EXPO_EASE }}
                  className="mt-2.5 border-t border-[#E8EEF5] pt-2 divide-y divide-[#F0F4F8]"
                >
                  {liveMatches.map((item) => {
                    const thumb = item.images.find((i) => i.isPrimary)?.url || item.images[0]?.url;
                    const price = item.variants[0]?.priceMinor;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate({ name: 'product', slug: item.slug });
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full px-3 py-2 flex items-center gap-3 hover:bg-[#F3F6FA] rounded-xl text-left transition-colors cursor-pointer"
                      >
                        <div className="w-11 h-10 rounded-lg border border-[#E8EEF5] bg-white flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="font-mono text-[10px] text-[#64748B]">{item.sku}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#0A1E33] truncate">{item.name}</p>
                          <p className="text-[11px] text-[#485E75] truncate">
                            <span className="font-mono">{item.sku}</span> · {item.categoryName}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#0A6AB8] tabular-nums shrink-0">
                          {price !== null && price !== undefined
                            ? formatDisplayMoney(price, displayCurrency)
                            : 'Quote'}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: 0.34, ease: EXPO_EASE }}
            className="pointer-events-auto xl:hidden mx-auto mt-2.5 max-w-[var(--container-max)] rounded-2xl bg-[#084078]/96 backdrop-blur-xl border border-white/15 px-5 py-5 space-y-1.5 shadow-2xl text-white max-h-[82vh] overflow-y-auto"
          >
            {navItems.map((item) => (
              <a
                key={item.label}
                href={viewToPath(item.view)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.view);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 rounded-xl font-display text-lg font-medium tracking-[-0.015em] transition-colors ${
                  item.active ? 'bg-white/12 text-[#9ED0FF] font-semibold' : 'text-white hover:bg-white/8'
                }`}
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 mt-3 border-t border-white/12 flex items-center justify-between gap-3 px-3">
              <label htmlFor="mobile-currency" className="text-xs text-[#CBE7FF]">
                Currency
              </label>
              <CustomSelect
                id="mobile-currency"
                ariaLabel="Currency"
                value={displayCurrency}
                onChange={(val) => onChangeCurrency(val as DisplayCurrency)}
                options={CURRENCY_OPTIONS}
                variant="dark"
                align="right"
                className="w-[100px] border border-white/20 rounded-full"
                menuClassName="min-w-[8rem]"
              />
            </div>
            <div className="pt-2 px-3">
              <a
                href={viewToPath({ name: 'catalogue' })}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ name: 'catalogue' });
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-center py-2.5 rounded-full bg-white text-[#073566] text-xs font-semibold hover:bg-[#CBE7FF] transition-colors cursor-pointer"
              >
                Browse Online Shop
              </a>
              <a
                href={viewToPath({ name: 'track-order' })}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ name: 'track-order' });
                  setMobileMenuOpen(false);
                }}
                className="mt-2 block w-full text-center py-2 rounded-full border border-white/25 text-xs font-medium text-[#D6E6F7] hover:bg-white/10 cursor-pointer"
              >
                Track Order
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
