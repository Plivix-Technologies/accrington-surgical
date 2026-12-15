import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { AuthUser, Product } from '../shared/types.ts';
import { BrandMark } from './BrandMark.tsx';

export type AppView =
  | { name: 'home' }
  | { name: 'catalogue'; category?: string; search?: string }
  | { name: 'product'; slug: string }
  | { name: 'checkout' }
  | { name: 'order-confirmed' }
  | { name: 'checkout-result'; status?: string; orderNumber?: string }
  | { name: 'track-order' }
  | { name: 'contact'; prefillProduct?: string }
  | { name: 'faq' }
  | { name: 'policy'; slug: string }
  | { name: 'account' }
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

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
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ name: 'catalogue', search: searchQuery.trim() });
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const navItems: Array<{ label: string; view: AppView; active: boolean }> = [
    {
      label: 'Catalogue',
      view: { name: 'catalogue' },
      active: currentView.name === 'catalogue' && !currentView.category,
    },
    {
      label: 'Theatre & Trays',
      view: { name: 'catalogue', category: 'trays-sterilisation' },
      active: currentView.name === 'catalogue' && currentView.category === 'trays-sterilisation',
    },
    {
      label: 'Packs',
      view: { name: 'catalogue', category: 'podiatry' },
      active: currentView.name === 'catalogue' && currentView.category === 'podiatry',
    },
    {
      label: 'Track Order',
      view: { name: 'track-order' },
      active: currentView.name === 'track-order',
    },
    {
      label: 'Contact',
      view: { name: 'contact' },
      active: currentView.name === 'contact',
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/97 backdrop-blur-md border-b border-[#DDE5F0] shadow-[0_1px_10px_rgba(11,42,82,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[72px] flex items-center justify-between gap-4">
          {/* Left Zone: Official Accrington Surgical Brand Mark */}
          <button
            type="button"
            onClick={() => {
              onNavigate({ name: 'home' });
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-3 text-left shrink-0 whitespace-nowrap group"
          >
            <BrandMark className="w-9 h-9" />
            <span className="flex flex-col leading-tight">
              <span className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[#0B2A52] group-hover:text-[#0E3B75] transition-colors">
                Accrington Surgical
              </span>
              <span className="hidden sm:block text-[11px] text-[#556478] font-medium">
                Instrument Suppliers Ltd · UK
              </span>
            </span>
          </button>

          {/* Center Zone: Clean Primary Navigation */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  item.active
                    ? 'text-[#0E3B75] border-[#0E3B75]'
                    : 'text-[#314258] border-transparent hover:text-[#0E3B75]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Zone: Currency, Live Search, Saved List, Account, Basket */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <label htmlFor="header-currency" className="sr-only">
              Display currency
            </label>
            <select
              id="header-currency"
              value={displayCurrency}
              onChange={(e) => onChangeCurrency(e.target.value as DisplayCurrency)}
              className="hidden sm:block h-9 px-2.5 rounded-md border border-[#D4DFED] bg-[#F8FAFD] text-xs font-mono font-medium text-[#0B2A52] whitespace-nowrap shrink-0 cursor-pointer hover:border-[#0E3B75]"
              title="Indicative display currency"
            >
              <option value="GBP">GBP £</option>
              <option value="EUR">EUR €</option>
              <option value="USD">USD $</option>
              <option value="AUD">AUD A$</option>
            </select>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search instruments"
              aria-expanded={searchOpen}
              className={`h-9 w-9 inline-flex items-center justify-center rounded-md transition-colors shrink-0 ${
                searchOpen
                  ? 'bg-[#EEF4FC] text-[#0E3B75]'
                  : 'text-[#2B3B50] hover:bg-[#F3F6FA] hover:text-[#0E3B75]'
              }`}
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved requisition list (${wishlistCount})`}
              className="relative h-9 w-9 inline-flex items-center justify-center rounded-md text-[#2B3B50] hover:bg-[#F3F6FA] hover:text-[#0E3B75] transition-colors shrink-0"
              title="Saved Requisition List"
            >
              <Bookmark className="w-[18px] h-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#0E3B75] text-white text-[10px] font-mono font-semibold inline-flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                onNavigate(
                  authUser && (authUser.role === 'admin' || authUser.role === 'staff')
                    ? { name: 'admin' }
                    : { name: 'account' }
                )
              }
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium text-[#2B3B50] hover:bg-[#F3F6FA] hover:text-[#0E3B75] transition-colors whitespace-nowrap shrink-0"
            >
              {authUser && (authUser.role === 'admin' || authUser.role === 'staff') ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#0E3B75]" />
                  <span>Admin</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  <span>{authUser ? authUser.fullName.split(' ')[0] : 'Account'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenBasket}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md bg-[#0E3B75] text-white text-sm font-medium hover:bg-[#0B2A52] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden xs:inline">Basket</span>
              {basketCount > 0 && (
                <span className="font-mono text-xs bg-white/20 px-1.5 py-0.5 rounded tabular-nums">
                  {basketCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md text-[#2B3B50] hover:bg-[#F3F6FA] shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Live Instant Search Bar + Autocomplete Dropdown */}
        {searchOpen && (
          <div ref={searchContainerRef} className="pb-4 pt-1 border-t border-[#EDF1F7] relative">
            <form onSubmit={submitSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B7A8F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by instrument name, SKU (e.g. AS-00734, Fig. 18, PCT-, SU-), or specialty..."
                  autoFocus
                  className="w-full h-10 pl-10 pr-3.5 rounded-md border border-[#C6D3E3] text-sm text-[#182433] placeholder:text-[#6B7A8F] focus:border-[#0E3B75]"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-5 rounded-md bg-[#0E3B75] text-white text-sm font-medium hover:bg-[#0B2A52] whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </form>

            {liveMatches.length > 0 && (
              <div className="mt-2 bg-white border border-[#D4DFED] rounded-lg shadow-xl overflow-hidden divide-y divide-[#EEF2F7]">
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
                      className="w-full px-4 py-2.5 flex items-center gap-3.5 hover:bg-[#F5F8FC] text-left transition-colors"
                    >
                      <div className="w-12 h-10 rounded border border-[#E3EAF3] bg-white flex items-center justify-center p-1 shrink-0 overflow-hidden">
                        {thumb ? (
                          <img src={thumb} alt={item.name} className="w-full h-full object-contain" />
                        ) : (
                          <span className="font-mono text-[10px] text-[#556478]">{item.sku}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#0B2A52] truncate">{item.name}</p>
                        <p className="text-xs text-[#556478] truncate">
                          <span className="font-mono">{item.sku}</span> · {item.categoryName}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#0E3B75] tabular-nums shrink-0">
                        {price !== null && price !== undefined
                          ? formatDisplayMoney(price, displayCurrency)
                          : 'Quote'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E2E9F2] bg-white px-4 py-4 space-y-1 shadow-lg">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onNavigate(item.view);
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                item.active ? 'bg-[#EEF4FC] text-[#0E3B75]' : 'text-[#2B3B50] hover:bg-[#F3F6FA]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 mt-2 border-t border-[#EDF1F7] flex items-center justify-between gap-3 px-3">
            <label htmlFor="mobile-currency" className="text-xs font-medium text-[#556478]">
              Display currency
            </label>
            <select
              id="mobile-currency"
              value={displayCurrency}
              onChange={(e) => onChangeCurrency(e.target.value as DisplayCurrency)}
              className="h-8 px-2.5 rounded border border-[#C6D3E3] text-xs font-mono text-[#0B2A52]"
            >
              <option value="GBP">GBP £</option>
              <option value="EUR">EUR €</option>
              <option value="USD">USD $</option>
              <option value="AUD">AUD A$</option>
            </select>
          </div>
          <div className="pt-2 space-y-1">
            <button
              type="button"
              onClick={() => {
                onNavigate({ name: 'account' });
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium text-[#2B3B50] hover:bg-[#F3F6FA]"
            >
              {authUser ? `Account (${authUser.email})` : 'Customer Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate({ name: 'admin' });
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium text-[#2B3B50] hover:bg-[#F3F6FA]"
            >
              Staff &amp; Admin Console
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
