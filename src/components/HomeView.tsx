import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import {
  ACCRINGTON_BRAND_ASSETS,
  CATEGORY_THUMBNAILS,
  VERIFIED_COMPANY_INFO,
} from '../shared/verifiedCatalogue.ts';
import { formatDisplayMoney, type DisplayCurrency } from '../shared/money.ts';
import type { Category, Product, ShippingZone } from '../shared/types.ts';
import type { AppView } from './Header.tsx';
import { ProductCard } from './ProductCard.tsx';
import {
  ArrowSwap,
  CurtainReveal,
  EXPO_EASE,
  Reveal,
  ScrollProgressBar,
  SplitWordText,
  StaggerItem,
  TiltSpotlightCard,
} from './MotionPrimitives.tsx';
import { SurgicalHeroBackdrop } from './SurgicalBackdrop.tsx';
import { SurgicalIrisStory } from './SurgicalIrisStory.tsx';

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  shippingZones: ShippingZone[];
  displayCurrency: DisplayCurrency;
  isAuthenticated?: boolean;
  wishlistIds: string[];
  compareIds: string[];
  recentlyViewedSlugs: string[];
  onNavigate: (view: AppView) => void;
  onBuyNow: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onRequireAuth?: () => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
  onToggleCompare: (productId: string) => void;
  introReady?: boolean;
}

const MARQUEE_ITEMS = [
  'Accrington, Lancashire',
  'Free UK courier over £150',
  'NHS Supply Chain Ref. FAG16218',
  'Reusable & single-use steel',
  'In-house cleanroom packing',
  'Dedicated ETO sterilisation',
  'Worldwide export quotes',
];

const HERO_DECK_SIZE = 4;

type UsageFilter = 'all' | 'reusable' | 'single_use_pack';

export function HomeView({
  categories,
  products,
  shippingZones,
  displayCurrency,
  isAuthenticated = false,
  wishlistIds,
  compareIds,
  recentlyViewedSlugs,
  onNavigate,
  onBuyNow,
  onAddToCart,
  onRequireAuth,
  onToggleSave,
  onQuickView,
  onToggleCompare,
  introReady = true,
}: HomeViewProps) {
  const [deckPage, setDeckPage] = useState(0);
  const [deckDirection, setDeckDirection] = useState(1);
  const [isDeckPaused, setIsDeckPaused] = useState(false);

  // Categorization controls for homepage product showcase
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [usageFilter, setUsageFilter] = useState<UsageFilter>('all');

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(heroScroll, [0, 1], ['0%', '10%']);
  const bgScale = useTransform(heroScroll, [0, 1], [1, 1.06]);
  const copyParallaxY = useTransform(heroScroll, [0, 1], ['0px', '-36px']);
  const copyOpacity = useTransform(heroScroll, [0, 0.78], [1, 0.35]);

  const totalDeckPages = Math.max(1, Math.ceil(products.length / HERO_DECK_SIZE));

  useEffect(() => {
    if (isDeckPaused || totalDeckPages <= 1) return;
    const timer = window.setInterval(() => {
      setDeckDirection(1);
      setDeckPage((prev) => (prev + 1) % totalDeckPages);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isDeckPaused, totalDeckPages]);

  const activeDeckProducts = useMemo(() => {
    if (products.length === 0) return [];
    const safePage = deckPage % totalDeckPages;
    const start = safePage * HERO_DECK_SIZE;
    const slice = products.slice(start, start + HERO_DECK_SIZE);
    // Keep all 4 slots filled evenly when wrapping the final page
    if (slice.length < HERO_DECK_SIZE && products.length >= HERO_DECK_SIZE) {
      const needed = HERO_DECK_SIZE - slice.length;
      return [...slice, ...products.slice(0, needed)];
    }
    return slice;
  }, [products, deckPage, totalDeckPages]);

  const stepDeck = (delta: number) => {
    setDeckDirection(delta);
    setDeckPage((prev) => (prev + delta + totalDeckPages) % totalDeckPages);
  };

  const goToDeckPage = (idx: number) => {
    if (idx === deckPage) return;
    setDeckDirection(idx > deckPage ? 1 : -1);
    setDeckPage(idx);
  };

  // Filtered products for the categorized showcase below the hero
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (usageFilter === 'reusable') {
        return p.instrumentUsageType === 'reusable';
      }
      if (usageFilter === 'single_use_pack') {
        return p.instrumentUsageType === 'single_use' || p.instrumentUsageType === 'pack';
      }
      return true;
    });
  }, [products, selectedCategory, usageFilter]);

  // Grouped view when "All Categories" is selected
  const categorizedGroups = useMemo(() => {
    return categories
      .map((cat) => ({
        category: cat,
        items: filteredProducts.filter((p) => p.categorySlug === cat.slug),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, filteredProducts]);

  const recentlyViewedProducts = recentlyViewedSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  const enabledOnlineCount = shippingZones.filter((z) => z.onlineCheckoutEnabled).length;
  const ukZone = shippingZones.find((z) => z.countryCode === 'GB');
  const freeUkLabel =
    ukZone?.freeShippingThresholdMinor != null
      ? `£${Math.round(ukZone.freeShippingThresholdMinor / 100)}`
      : '£150';

  const heroWallpapers = [
    { url: ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl, baseScale: 1.04, position: 'object-center' },
    { url: ACCRINGTON_BRAND_ASSETS.meshTrayShowcaseUrl, baseScale: 1.42, position: 'object-center' },
  ];
  const currentWallpaper = heroWallpapers[deckPage % heroWallpapers.length];

  return (
    <div className="bg-[#F3F6FA]">
      <ScrollProgressBar />

      {/* 1. Full-Bleed Surgical Instruments Wallpaper Hero with Text & Live Instrument Deck Directly On Top */}
      <section
        id="top"
        ref={heroSectionRef}
        aria-labelledby="hero-heading"
        className="relative overflow-hidden bg-[#073566] text-white"
      >
        {/* Vivid Full-Bleed Rotating Real Surgical Instruments Wallpaper */}
        <motion.div
          aria-hidden="true"
          style={{ y: bgParallaxY, scale: bgScale }}
          className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
        >
          <AnimatePresence mode="sync" initial={false}>
            <motion.img
              key={`hero-wallpaper-${deckPage % heroWallpapers.length}`}
              src={currentWallpaper.url}
              alt=""
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: currentWallpaper.baseScale + 0.08 }}
              animate={{ opacity: 0.94, scale: currentWallpaper.baseScale }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.05, ease: EXPO_EASE }}
              className={`absolute inset-0 h-full w-full object-cover ${currentWallpaper.position} contrast-[1.1] brightness-[0.82] saturate-[1.08]`}
              loading="eager"
            />
          </AnimatePresence>

          {/* Subtle Blue-Navy Brand Tint + Edge Vignette (keeps instruments crisp & clear!) */}
          <div className="absolute inset-0 bg-[#073566]/32 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#073566]/72 via-[#073566]/20 to-[#073566]/82" />
          {/* Soft radial feather behind centered headline for razor-sharp text legibility */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_46%_at_50%_38%,rgba(7,53,102,0.62)_0%,rgba(7,53,102,0.22)_58%,transparent_100%)]" />
        </motion.div>

        <SurgicalHeroBackdrop />

        <div className="relative z-10 mx-auto max-w-[var(--container-max)] px-[var(--gutter)] pt-24 sm:pt-28 lg:pt-30 pb-9 sm:pb-11 flex flex-col justify-between min-h-[min(100svh,880px)]">
          {/* Clean, Focused Hero Copy Over Sharp Surgical Instruments Wallpaper */}
          <motion.div
            style={{ y: copyParallaxY, opacity: copyOpacity }}
            className="mx-auto max-w-3xl text-center space-y-4 sm:space-y-5 pt-4 sm:pt-8 will-change-transform drop-shadow-[0_4px_24px_rgba(4,24,48,0.65)]"
          >
            <h1
              id="hero-heading"
              className="font-display text-[clamp(2.15rem,4.6vw,3.9rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-white"
            >
              <span className="line-mask">
                <motion.span
                  initial={{ y: '112%', opacity: 0 }}
                  animate={introReady ? { y: '0%', opacity: 1 } : { y: '112%', opacity: 0 }}
                  transition={{ duration: 0.78, delay: 0.08, ease: EXPO_EASE }}
                  className="block"
                >
                  Surgical instruments for
                </motion.span>
              </span>
              <span className="line-mask">
                <motion.span
                  initial={{ y: '112%', opacity: 0 }}
                  animate={introReady ? { y: '0%', opacity: 1 } : { y: '112%', opacity: 0 }}
                  transition={{ duration: 0.84, delay: 0.16, ease: EXPO_EASE }}
                  className="block text-[#CBE7FF]"
                >
                  clinic &amp; theatre.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={introReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.58, delay: 0.24, ease: EXPO_EASE }}
              className="mx-auto max-w-[46ch] text-[15px] sm:text-[16.5px] text-white/92 font-medium leading-relaxed"
            >
              Reusable steel, tungsten carbide &amp; sterile packs from Accrington.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={introReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.56, delay: 0.3, ease: EXPO_EASE }}
              className="flex flex-wrap items-center justify-center gap-3 pt-1"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'catalogue' })}
                className="group/btn btn-outline-curtain h-11 sm:h-12 px-7 rounded-full border border-white bg-white text-[#073566] text-[13.5px] font-semibold inline-flex items-center gap-2.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.52)] cursor-pointer"
              >
                <span>Browse Shop</span>
                <ArrowSwap />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="btn-curtain-light h-11 sm:h-12 px-6 rounded-full border border-white/60 bg-[#073566]/55 backdrop-blur-md text-white text-[13.5px] font-semibold shadow-[0_10px_24px_-12px_rgba(0,0,0,0.45)] cursor-pointer"
              >
                Request a Quote
              </button>
            </motion.div>
          </motion.div>

          {/* DIRECTLY UNDERNEATH THE TEXT: Live Rotating Real Instruments Deck */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={introReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: 0.78, delay: 0.32, ease: EXPO_EASE }}
            onMouseEnter={() => setIsDeckPaused(true)}
            onMouseLeave={() => setIsDeckPaused(false)}
            className="mt-8 sm:mt-10 space-y-3.5"
          >
            {/* Header & Controls for the Changing Instruments Row */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9ED0FF] shrink-0">
                    Featured Range
                  </span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span className="font-mono text-[11px] text-[#CBE7FF]/90 tabular-nums shrink-0">
                    {String((deckPage % totalDeckPages) + 1).padStart(2, '0')} /{' '}
                    {String(totalDeckPages).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline text-white/30">·</span>
                  <span className="hidden sm:inline-grid overflow-hidden align-bottom text-[11.5px] font-medium text-white/85">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={`deck-label-${deckPage % totalDeckPages}`}
                        initial={{ y: '105%', opacity: 0 }}
                        animate={{ y: '0%', opacity: 1 }}
                        exit={{ y: '-105%', opacity: 0 }}
                        transition={{ duration: 0.36, ease: EXPO_EASE }}
                        className="col-start-1 row-start-1 truncate"
                      >
                        {activeDeckProducts[0]?.categoryName || 'Surgical Instruments'}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden sm:flex items-center gap-1.5 mr-2">
                    {Array.from({ length: totalDeckPages }).map((_, idx) => {
                      const active = idx === deckPage % totalDeckPages;
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Show instrument group ${idx + 1}`}
                          onClick={() => goToDeckPage(idx)}
                          className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                            active
                              ? 'w-8 bg-white/30'
                              : 'w-2.5 bg-white/25 hover:bg-white/45'
                          }`}
                        >
                          {active && (
                            <motion.span
                              key={`dot-progress-${deckPage}-${isDeckPaused}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: isDeckPaused ? 0.35 : 1 }}
                              transition={{
                                duration: isDeckPaused ? 0.25 : 4.2,
                                ease: 'linear',
                              }}
                              style={{ transformOrigin: '0% 50%' }}
                              className="absolute inset-0 bg-[#9ED0FF] rounded-full"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepDeck(-1)}
                    aria-label="Previous instruments"
                    className="w-8 h-8 rounded-full border border-white/24 bg-white/8 hover:bg-white hover:text-[#073566] text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepDeck(1)}
                    aria-label="Next instruments"
                    className="w-8 h-8 rounded-full border border-white/24 bg-white/8 hover:bg-white hover:text-[#073566] text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Live Auto-Advance Progress Line */}
              <div className="h-[1.5px] w-full bg-white/14 overflow-hidden rounded-full">
                <motion.div
                  key={`deck-bar-${deckPage}-${isDeckPaused}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: isDeckPaused ? 0 : 1 }}
                  transition={{
                    duration: isDeckPaused ? 0.2 : 4.2,
                    ease: 'linear',
                  }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-gradient-to-r from-[#9ED0FF]/70 via-white to-[#9ED0FF]"
                />
              </div>
            </div>

            {/* 4 Live-Changing Instrument Photo Cards with Staggered Grove & Kiln Curtain + Rise Transitions */}
            <div className="relative min-h-[212px] sm:min-h-[228px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`deck-page-${deckPage % totalDeckPages}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.26, ease: EXPO_EASE }}
                  className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
                >
                  {activeDeckProducts.map((item, idx) => {
                    const img = item.images.find((i) => i.isPrimary) || item.images[0];
                    const priceMinor = item.variants[0]?.priceMinor;
                    const hasPrice =
                      item.onlineSaleEnabled &&
                      item.pricingMode === 'fixed_price' &&
                      priceMinor != null;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        initial={{
                          opacity: 0,
                          y: 28,
                          x: deckDirection > 0 ? 18 : -18,
                          clipPath: 'inset(14% 0% 0% 0% round 16px)',
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          x: 0,
                          clipPath: 'inset(0% 0% 0% 0% round 16px)',
                        }}
                        transition={{
                          duration: 0.56,
                          delay: idx * 0.065,
                          ease: EXPO_EASE,
                        }}
                        whileHover={{ y: -5 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => onNavigate({ name: 'product', slug: item.slug })}
                        className="group flex flex-col overflow-hidden rounded-2xl bg-white text-[#0A1E33] border border-white/40 shadow-[0_20px_42px_-20px_rgba(0,0,0,0.52)] hover:shadow-[0_28px_52px_-20px_rgba(0,0,0,0.62)] transition-shadow duration-300 text-left cursor-pointer will-change-transform"
                      >
                        <div className="relative h-28 sm:h-32 w-full bg-[#F8FAFD] border-b border-[#E8EEF5] p-3 flex items-center justify-center overflow-hidden">
                          {img?.url ? (
                            <motion.img
                              src={img.url}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              initial={{ scale: 1.12, opacity: 0.6 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                duration: 0.68,
                                delay: idx * 0.065 + 0.04,
                                ease: EXPO_EASE,
                              }}
                              className="w-full h-full object-contain group-hover:scale-108 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                              loading="eager"
                            />
                          ) : null}
                          <span className="absolute top-2 left-2 rounded-md bg-[#0B4C8C]/90 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white">
                            {item.sku}
                          </span>
                        </div>
                        <div className="p-3 sm:p-3.5 flex flex-col gap-1 flex-1 justify-between">
                          <div>
                            <p className="text-[10.5px] font-medium text-[#0A6AB8] truncate">
                              {item.categoryName}
                            </p>
                            <h3 className="mt-0.5 text-[12.5px] sm:text-[13px] font-semibold text-[#0A1E33] group-hover:text-[#0A6AB8] leading-snug line-clamp-1 transition-colors">
                              {item.name}
                            </h3>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="font-mono text-xs font-medium text-[#0A1E33] tabular-nums">
                              {hasPrice
                                ? formatDisplayMoney(priceMinor, displayCurrency)
                                : 'Quote on request'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0A6AB8] opacity-85 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                              View →
                            </span>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Slim Deep-Navy Credential Ticker Bar */}
      <div
        className="marquee-wrap overflow-hidden bg-[#073566] py-3.5 text-[#EAF3FF] border-y border-white/10"
        aria-label="Accrington Surgical highlights"
      >
        <div className="marquee-track items-center gap-10 pr-10 whitespace-nowrap will-change-transform">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-10 text-[13.5px] font-medium tracking-[-0.01em]"
            >
              <span className={idx % 2 === 1 ? 'font-semibold text-[#9ED0FF]' : 'text-[#EAF3FF]'}>
                {item}
              </span>
              <span aria-hidden="true" className="text-xs text-[#9ED0FF]/70">
                ·
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* 3. Properly Categorized Instrument Showcase (Tabs + Type Filter + Grouped Categories) */}
      <section
        id="catalogue-preview"
        className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-16 sm:py-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
          <div className="space-y-1.5">
            <h2 className="font-display text-[clamp(1.8rem,3vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.028em] text-[#0A1E33]">
              Instruments by <span className="text-[#0A6AB8]">category</span>
            </h2>
          </div>
          <Reveal delay={0.08} y={10}>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'catalogue' })}
              className="editorial-link text-sm font-semibold text-[#0A1E33] self-start sm:self-auto cursor-pointer"
            >
              <span>View full catalogue ({products.length})</span>
              <ArrowSwap />
            </button>
          </Reveal>
        </div>

        {/* Interactive Category Tabs & Usage Type Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-10 border-b border-[#D4DEEA]">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filter instruments by specialty category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#0B4C8C] text-white shadow-xs'
                  : 'bg-white border border-[#D4DEEA] text-[#0A1E33] hover:border-[#0A6AB8]/50 hover:text-[#0A6AB8]'
              }`}
            >
              All Categories{' '}
              <span className="ml-1 font-mono text-[10.5px] opacity-75">{products.length}</span>
            </button>

            {categories.map((cat) => {
              const count = products.filter((p) => p.categorySlug === cat.slug).length;
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B4C8C] text-white shadow-xs'
                      : 'bg-white border border-[#D4DEEA] text-[#0A1E33] hover:border-[#0A6AB8]/50 hover:text-[#0A6AB8]'
                  }`}
                >
                  {cat.name}{' '}
                  <span className="ml-1 font-mono text-[10.5px] opacity-75">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Usage Type Toggle */}
          <div className="inline-flex items-center p-1 rounded-full bg-[#E8EEF5] border border-[#D4DEEA] self-start lg:self-auto shrink-0">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'reusable', label: 'Reusable' },
                { id: 'single_use_pack', label: 'Single-Use & Packs' },
              ] as Array<{ id: UsageFilter; label: string }>
            ).map((opt) => {
              const active = usageFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setUsageFilter(opt.id)}
                  className={`h-7 px-3 rounded-full text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#0A1E33] shadow-xs'
                      : 'text-[#485E75] hover:text-[#0A1E33]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Categorized Output */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#D4DEEA] p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0A1E33]">
              No instruments match that category and type filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setUsageFilter('all');
              }}
              className="btn-curtain h-10 px-5 rounded-full bg-[#0B4C8C] text-white text-xs font-semibold cursor-pointer"
            >
              Show all categories
            </button>
          </div>
        ) : selectedCategory === 'all' ? (
          <div className="space-y-12">
            {categorizedGroups.map(({ category, items }) => (
              <div key={category.id} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#DCE5F0]">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0A1E33] tracking-[-0.02em]">
                        {category.name}
                      </h3>
                      <span className="font-mono text-[11px] font-medium text-[#0A6AB8] bg-[#0A6AB8]/8 px-2 py-0.5 rounded-md tabular-nums">
                        {items.length}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'catalogue', category: category.slug })}
                    className="editorial-link text-xs font-semibold text-[#0A1E33] self-start sm:self-auto shrink-0 cursor-pointer"
                  >
                    <span>Browse {category.name}</span>
                    <ArrowSwap />
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {items.map((product, index) => (
                    <StaggerItem key={product.id} index={index}>
                      <ProductCard
                        product={product}
                        displayCurrency={displayCurrency}
                        isAuthenticated={isAuthenticated}
                        onRequireAuth={onRequireAuth}
                        isSaved={wishlistIds.includes(product.id)}
                        isCompared={compareIds.includes(product.id)}
                        onSelect={(slug) => onNavigate({ name: 'product', slug })}
                        onBuyNow={onBuyNow}
                        onAddToCart={onAddToCart}
                        onToggleSave={onToggleSave}
                        onQuickView={onQuickView}
                        onToggleCompare={onToggleCompare}
                      />
                    </StaggerItem>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product, index) => (
              <StaggerItem key={product.id} index={index}>
                <ProductCard
                  product={product}
                  displayCurrency={displayCurrency}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
                  isSaved={wishlistIds.includes(product.id)}
                  isCompared={compareIds.includes(product.id)}
                  onSelect={(slug) => onNavigate({ name: 'product', slug })}
                  onBuyNow={onBuyNow}
                  onAddToCart={onAddToCart}
                  onToggleSave={onToggleSave}
                  onQuickView={onQuickView}
                  onToggleCompare={onToggleCompare}
                />
              </StaggerItem>
            ))}
          </div>
        )}
      </section>

      {/* 4. Signature Grove & Kiln Scroll-Linked Circular Iris Transition Story */}
      <SurgicalIrisStory
        enabledOnlineCount={enabledOnlineCount}
        freeUkLabel={freeUkLabel}
        onNavigate={onNavigate}
      />

      {/* 5. Sculpted Architectural Navy Wave Department Showcase */}
      <section className="relative py-16 sm:py-24 overflow-hidden bg-[#F3F6FA]">
        <div className="relative mx-auto max-w-[var(--container-max)] px-[var(--gutter)]">
          <div className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.75rem] bg-gradient-to-br from-[#073566] via-[#0B4C8C] to-[#0A6AB8] px-6 sm:px-10 lg:px-14 py-14 sm:py-20 text-white shadow-[0_32px_70px_-30px_rgba(7,27,48,0.55)]">
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 640"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
            >
              <path
                d="M -100 120 Q 380 260 720 120 T 1540 160"
                fill="none"
                stroke="#9ED0FF"
                strokeWidth="1.2"
              />
              <path
                d="M -100 320 Q 380 460 720 310 T 1540 340"
                fill="none"
                stroke="#9ED0FF"
                strokeWidth="1"
              />
              <path
                d="M -100 500 Q 380 610 720 480 T 1540 520"
                fill="none"
                stroke="#CBE7FF"
                strokeWidth="0.8"
              />
            </svg>

            <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10 sm:mb-12">
              <div className="space-y-1.5 max-w-xl">
                <p className="text-xs font-medium text-[#CBE7FF]">
                  Departments
                </p>
                <SplitWordText
                  text="Browse by specialty"
                  inView
                  className="font-display text-[clamp(1.8rem,3.1vw,2.65rem)] font-semibold leading-[1.1] tracking-[-0.028em] text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'catalogue' })}
                className="group/btn btn-curtain-light h-10 px-5 rounded-full border border-white/30 bg-white/8 text-white text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
              >
                <span>See full catalogue</span>
                <ArrowSwap />
              </button>
            </div>

            <div className="relative grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5 sm:gap-4">
              {categories.map((cat, index) => {
                const thumb = CATEGORY_THUMBNAILS[cat.slug];
                const count = products.filter((p) => p.categorySlug === cat.slug).length;
                const isLastOrphan = index === categories.length - 1 && categories.length === 7;
                return (
                  <StaggerItem
                    key={cat.id}
                    index={index}
                    className={isLastOrphan ? 'col-span-2 sm:col-span-2 lg:col-span-1' : ''}
                  >
                    <motion.button
                      type="button"
                      whileHover={{ y: -6 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.32, ease: EXPO_EASE }}
                      onClick={() => onNavigate({ name: 'catalogue', category: cat.slug })}
                      className={`group w-full h-full text-left bg-white/95 hover:bg-white rounded-2xl overflow-hidden flex shadow-[0_14px_30px_-18px_rgba(0,0,0,0.45)] cursor-pointer transition-colors ${
                        isLastOrphan ? 'flex-row sm:flex-row lg:flex-col items-center lg:items-stretch' : 'flex-col'
                      }`}
                    >
                      <div
                        className={`bg-white p-3.5 flex items-center justify-center overflow-hidden border-[#E8EEF5] shrink-0 ${
                          isLastOrphan
                            ? 'w-28 sm:w-32 lg:w-full aspect-square border-r lg:border-r-0 lg:border-b'
                            : 'aspect-square w-full border-b'
                        }`}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="cutout-zoom w-full h-full object-contain"
                            loading="lazy"
                          />
                        ) : null}
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-1">
                        <h3 className="text-[12.5px] font-semibold text-[#0A1E33] group-hover:text-[#0A6AB8] leading-snug transition-colors">
                          {cat.name}
                        </h3>
                        <span className="font-mono text-[11px] text-[#485E75] tabular-nums">
                          {count} {count === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                    </motion.button>
                  </StaggerItem>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recently Viewed (if shopper has inspected instruments) */}
      {recentlyViewedProducts.length > 0 && (
        <section className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] pb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#0A1E33] mb-8">
            Recently <span className="text-[#0A6AB8]">viewed</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {recentlyViewedProducts.map((product, index) => (
              <StaggerItem key={product.id} index={index}>
                <ProductCard
                  product={product}
                  displayCurrency={displayCurrency}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
                  isSaved={wishlistIds.includes(product.id)}
                  isCompared={compareIds.includes(product.id)}
                  onSelect={(slug) => onNavigate({ name: 'product', slug })}
                  onBuyNow={onBuyNow}
                  onAddToCart={onAddToCart}
                  onToggleSave={onToggleSave}
                  onQuickView={onQuickView}
                  onToggleCompare={onToggleCompare}
                />
              </StaggerItem>
            ))}
          </div>
        </section>
      )}

      {/* 6. Direct Facility Capabilities */}
      <section className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-[clamp(1.8rem,3.1vw,2.6rem)] font-semibold leading-[1.1] tracking-[-0.028em] text-[#0A1E33]">
              From our <span className="text-[#0A6AB8]">Lancashire</span> facility
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
          {VERIFIED_COMPANY_INFO.coreServices.map((service, index) => (
            <div key={service.title} className="group space-y-4">
              <CurtainReveal delay={index * 0.12} className="rounded-2xl">
                <TiltSpotlightCard maxTiltDeg={3} className="rounded-2xl">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white border border-[#D4DEEA] shadow-xs group-hover:shadow-[0_24px_48px_-24px_rgba(9,34,59,0.28)] transition-shadow duration-500">
                    <img
                      src={service.imageUrl}
                      alt={service.imageAlt}
                      referrerPolicy="no-referrer"
                      className="photo-soft-zoom w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                </TiltSpotlightCard>
              </CurtainReveal>
              <Reveal delay={index * 0.1 + 0.08} y={14} className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-[#0A1E33] group-hover:text-[#0A6AB8] leading-snug tracking-[-0.015em] transition-colors">
                  {service.title}
                </h3>
                <p className="text-sm text-[#485E75] leading-relaxed">{service.summary}</p>
              </Reveal>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Trade Desk Card */}
      <Reveal className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] pb-16 sm:pb-24">
        <div className="relative rounded-3xl bg-white border border-[#D4DEEA] px-7 py-10 sm:px-12 sm:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-[0_14px_38px_-28px_rgba(9,34,59,0.22)]">
          <div className="relative space-y-2 max-w-xl">
            <h2 className="font-display text-[clamp(1.55rem,2.5vw,2.1rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[#0A1E33]">
              Need a part code match or{' '}
              <span className="text-[#0A6AB8]">bulk quote?</span>
            </h2>
            <p className="text-sm text-[#485E75]">
              Send your tray list or part number to our Accrington sales desk.
            </p>
          </div>

          <div className="relative flex flex-col items-start lg:items-end gap-3.5 shrink-0">
            <a
              href={VERIFIED_COMPANY_INFO.phoneHref}
              className="group inline-flex items-center gap-2 font-mono text-lg font-medium text-[#0A1E33] hover:text-[#0A6AB8] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#0A6AB8] transition-transform duration-300 group-hover:rotate-12" />
              {VERIFIED_COMPANY_INFO.phoneDisplay}
            </a>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#485E75]">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'contact' })}
                className="editorial-link font-semibold text-[#0A1E33] cursor-pointer"
              >
                <span>Ask our team</span>
                <ArrowSwap />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'track-order' })}
                className="hover:text-[#0A1E33] transition-colors cursor-pointer"
              >
                Track order
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'policy', slug: 'shipping' })}
                className="hover:text-[#0A1E33] transition-colors cursor-pointer"
              >
                Delivery info
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'faq' })}
                className="hover:text-[#0A1E33] transition-colors cursor-pointer"
              >
                FAQ
              </button>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
