import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { CATEGORY_THUMBNAILS, VERIFIED_COMPANY_INFO } from '../shared/verifiedCatalogue.ts';
import type { DisplayCurrency } from '../shared/money.ts';
import type { Category, Product } from '../shared/types.ts';
import type { AppView } from './Header.tsx';
import { HOME_HERO } from '../shared/pageMeta.ts';
import { EXPO_EASE, RisingHeading } from './MotionPrimitives.tsx';
import { NavLink } from './NavLink.tsx';
import { Photo } from './Photo.tsx';
import { ProductCard } from './ProductCard.tsx';

const PHOTOS = '/src/assets/images/accrington/';

/** One product from each of four different ranges, so the home page shows breadth, not the whole shop. */
const HOME_PRODUCT_SLUGS = [
  'as-00734-tungsten-carbide-surgical-scissors',
  'pct-heavy-duty-podiatry-nail-nipper',
  'insulated-bipolar-electrosurgery-forceps',
  'ad-0018-dental-extraction-forceps-fig-18',
];

interface HomeViewProps {
  categories: Category[];
  products: Product[];
  displayCurrency: DisplayCurrency;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  wishlistIds: string[];
  onNavigate: (view: AppView) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onToggleSave: (productId: string) => void;
  onQuickView: (product: Product) => void;
}

interface InstrumentProps {
  file: string;
  className: string;
  /** Where it slides in from when the page opens, in px. */
  from: number;
  delay: number;
  drift: MotionValue<number>;
  /** Pointer position over the hero, -1 to 1, and how far this piece follows it in px. */
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
  depth: number;
  tilt?: number;
  width: number;
  height: number;
}

function Instrument({ file, className, from, delay, drift, pointer, depth, tilt = 0, width, height }: InstrumentProps) {
  const x = useTransform(() => drift.get() + pointer.x.get() * depth);
  const y = useTransform(() => pointer.y.get() * depth * 0.7);
  return (
    <motion.div style={{ x, y }} className={`absolute ${className}`}>
      <motion.img
        src={`${PHOTOS}web/${file}.webp`}
        alt=""
        width={width}
        height={height}
        decoding="async"
        initial={{ x: from }}
        animate={{ x: 0 }}
        transition={{ duration: 1.1, delay, ease: EXPO_EASE }}
        style={{ rotate: tilt }}
        className="on-drape h-auto w-full"
      />
    </motion.div>
  );
}

function Hero({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const ref = useRef<HTMLElement | null>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const toLeft = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : -220]);
  const toLeftSlow = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : -110]);
  const toRight = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 220]);
  const toRightSlow = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 110]);

  const spring = { stiffness: 60, damping: 18, mass: 0.8 };
  const pointer = { x: useSpring(useMotionValue(0), spring), y: useSpring(useMotionValue(0), spring) };
  const followPointer = (e: PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    pointer.x.set(((e.clientX - box.left) / box.width) * 2 - 1);
    pointer.y.set(((e.clientY - box.top) / box.height) * 2 - 1);
  };

  return (
    <section
      ref={ref}
      onPointerMove={followPointer}
      onPointerLeave={() => {
        pointer.x.set(0);
        pointer.y.set(0);
      }}
      className="drape relative flex min-h-[680px] flex-col items-center overflow-hidden px-[var(--gutter)] text-center text-white lg:h-[calc(100svh-116px)] lg:max-h-[860px] lg:min-h-[600px] lg:justify-center"
    >
      <div aria-hidden="true" className="absolute inset-0">
        <Instrument
          file="cut-scissors"
          width={640}
          height={619}
          from={-260}
          delay={0}
          tilt={8}
          drift={toLeft}
          pointer={pointer}
          depth={-26}
          className="-left-[16%] top-[61%] w-[54%] sm:-left-[6%] sm:top-[56%] sm:w-[38%] lg:-left-[3%] lg:top-[3%] lg:w-[27%]"
        />
        <Instrument
          file="cut-nipper"
          width={760}
          height={399}
          from={-320}
          delay={0.1}
          drift={toLeftSlow}
          pointer={pointer}
          depth={16}
          className="-left-6 bottom-[5%] hidden w-[27%] lg:block"
        />
        <Instrument
          file="cut-needle-holder"
          width={769}
          height={355}
          from={280}
          delay={0.06}
          tilt={-24}
          drift={toRightSlow}
          pointer={pointer}
          depth={20}
          className="-right-[14%] top-[59%] w-[56%] sm:hidden lg:block lg:-right-[6%] lg:top-[4%] lg:w-[29%]"
        />
        <Instrument
          file="cut-bipolar"
          width={702}
          height={395}
          from={320}
          delay={0.16}
          drift={toRight}
          pointer={pointer}
          depth={-20}
          className="-right-6 bottom-[3%] w-[52%] sm:w-[40%] lg:bottom-[5%] lg:w-[27%]"
        />
      </div>

      <div className="relative z-10 max-w-[46rem] pt-14 sm:pt-20 lg:-mt-6 lg:pt-0">
        <h1 className="font-display text-[clamp(2.6rem,5.6vw,5rem)] font-medium leading-[1.02] tracking-[-0.035em]">
          {HOME_HERO.title}
        </h1>
        <p className="mx-auto mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/90 sm:text-lg">
          {HOME_HERO.text}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <NavLink
            to={{ name: 'catalogue' }}
            onNavigate={onNavigate}
            className="inline-flex h-12 items-center rounded-md bg-white px-7 text-[15px] font-semibold text-[#073566] transition-colors hover:bg-[#DCEBFA] focus-visible:outline-white"
          >
            Shop instruments
          </NavLink>
          <NavLink
            to={{ name: 'contact' }}
            onNavigate={onNavigate}
            className="text-[15px] font-medium text-white underline decoration-white/50 underline-offset-[6px] hover:decoration-white focus-visible:outline-white"
          >
            Ask for a quote
          </NavLink>
        </div>
      </div>
    </section>
  );
}

function CategoryGrid({
  categories,
  onNavigate,
}: {
  categories: Category[];
  onNavigate: (view: AppView) => void;
}) {
  const still = useReducedMotion();
  return (
    <section className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-16 sm:py-24">
      <RisingHeading className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">
        Shop by category
      </RisingHeading>
      <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
        {(categories.length ? categories : Array.from({ length: 7 }, () => null)).map((cat, i) => {
          const wide = i === 0;
          if (!cat) {
            return (
              <li key={i} className={wide ? 'col-span-2' : ''}>
                <div
                  className={`${wide ? 'aspect-[2/1]' : 'aspect-square'} rounded-lg bg-[#E3EBF4]`}
                />
              </li>
            );
          }
          // The first tile is a wide one and uses the three-instrument photo.
          const src = wide ? `${PHOTOS}tray-instruments-3.jpg` : CATEGORY_THUMBNAILS[cat.slug];
          return (
            <motion.li
              key={cat.id}
              // Watched here because a fully covered tile never counts as visible itself
              initial={still ? false : 'covered'}
              whileInView="open"
              viewport={{ once: true, amount: 0.25 }}
              className={wide ? 'col-span-2' : ''}
            >
              <NavLink
                to={{ name: 'catalogue', category: cat.slug }}
                onNavigate={onNavigate}
                className="group block"
              >
                <motion.span
                  // Tiles uncover from left to right, one after another
                  variants={{
                    covered: { '--cover': '100%' },
                    open: { '--cover': '0%' },
                  }}
                  transition={{ duration: 0.9, delay: (i < 3 ? i : i - 3) * 0.09, ease: EXPO_EASE }}
                  className={`tile flex items-center justify-center overflow-hidden rounded-lg bg-white ${
                    wide ? 'aspect-[2/1] lg:aspect-[2.06/1]' : 'aspect-square p-5 sm:p-8'
                  }`}
                >
                  <Photo
                    src={src}
                    alt=""
                    sizes={wide ? '(min-width: 1024px) 660px, 100vw' : '(min-width: 1024px) 320px, 50vw'}
                    className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                </motion.span>
                <span className="mt-3 block text-[15px] font-semibold leading-snug text-[#0A1E33] underline-offset-4 group-hover:text-[#0A6AB8] group-hover:underline sm:text-[17px]">
                  {cat.name}
                </span>
              </NavLink>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

/** 0 before `from`, 1 after `to`. Used as a function so the value holds once the scene scrolls away. */
const ramp = (v: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (v - from) / (to - from)));

/** The one scroll moment on the page: the tray photo opens into the packing room. */
function TrayToCleanroom({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const ref = useRef<HTMLElement | null>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const trayScale = useTransform(scrollYProgress, [0, 0.75], [1, 1.45]);
  const firstLine = useTransform(scrollYProgress, (v) => 1 - ramp(v, 0.05, 0.25));
  const opening = useTransform(scrollYProgress, [0.15, 0.75], [0, 78]);
  const clipPath = useTransform(opening, (r) => `circle(${r}% at 50% 50%)`);
  const secondLine = useTransform(scrollYProgress, (v) => ramp(v, 0.6, 0.76));

  const closing = (
    <div className="max-w-[44rem]">
      <h2 className="font-display text-[clamp(2.1rem,4.8vw,4.25rem)] font-medium leading-[1.05] tracking-[-0.03em]">
        Packed and sterilised by our own team
      </h2>
      <p className="mx-auto mt-5 max-w-[32rem] text-[17px] leading-relaxed text-white/90">
        Our cleanroom and ethylene oxide steriliser are both on site in Accrington, so we can build
        procedure packs to your own list.
      </p>
      <NavLink
        to={{ name: 'services' }}
        onNavigate={onNavigate}
        className="mt-7 inline-flex h-12 items-center rounded-md bg-white px-7 text-[15px] font-semibold text-[#073566] transition-colors hover:bg-[#DCEBFA] focus-visible:outline-white"
      >
        See our services
      </NavLink>
    </div>
  );

  if (still) {
    return (
      <section className="relative flex min-h-[70vh] items-center justify-center overflow-hidden bg-[#073566] px-[var(--gutter)] py-20 text-center text-white">
        <Photo
          src={`${PHOTOS}hero-slider.jpg`}
          alt=""
          sizes="100vw"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="relative">{closing}</div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative h-[230vh] bg-[#073566]">
      <div className="sticky top-0 h-screen overflow-hidden text-center text-white">
        <motion.div style={{ scale: trayScale }} className="absolute inset-0">
          <Photo
            src={`${PHOTOS}hero-instruments.jpg`}
            alt="Needle holder and retractor in a steel mesh tray"
            sizes="100vw"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#052A52]/50" />
        </motion.div>
        <motion.p
          style={{ opacity: firstLine }}
          className="absolute inset-0 flex items-center justify-center px-[var(--gutter)] font-display text-[clamp(2.1rem,4.8vw,4.25rem)] font-medium leading-[1.05] tracking-[-0.03em]"
        >
          It starts on the tray
        </motion.p>
        <motion.div style={{ clipPath }} className="absolute inset-0">
          <Photo
            src={`${PHOTOS}hero-slider.jpg`}
            alt="Gloved technician heat-sealing instrument pouches in the packing room"
            sizes="100vw"
            className="h-full w-full object-cover"
          />
          <motion.div style={{ opacity: secondLine }} className="absolute inset-0 bg-[#052A52]/70" />
        </motion.div>
        <motion.div
          style={{ opacity: secondLine }}
          className="absolute inset-0 flex items-center justify-center px-[var(--gutter)]"
        >
          {closing}
        </motion.div>
      </div>
    </section>
  );
}

function Services({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const services = VERIFIED_COMPANY_INFO.coreServices;
  const still = useReducedMotion();
  // The open service, and the one it replaced (kept underneath while the photo wipes)
  const [[active, previous], setShown] = useState([0, 0]);
  const shown = [active, previous];
  const open = (i: number) => setShown(([current, before]) => (i === current ? [current, before] : [i, current]));

  return (
    <section className="bg-white">
      <div className="mx-auto grid max-w-[var(--container-max)] items-center gap-10 px-[var(--gutter)] py-16 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div>
          <RisingHeading className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">
            What we do
          </RisingHeading>
          <ul className="mt-6 divide-y divide-[#D4DEEA] border-y border-[#D4DEEA]">
            {services.map((svc, i) => (
              <li key={svc.title}>
                <button
                  type="button"
                  aria-expanded={active === i}
                  onClick={() => open(i)}
                  className="w-full cursor-pointer py-5 text-left"
                >
                  <span
                    className={`block font-display text-lg font-semibold leading-snug sm:text-xl ${
                      active === i ? 'text-[#0A1E33]' : 'text-[#4E6479] hover:text-[#0A6AB8]'
                    }`}
                  >
                    {svc.title}
                  </span>
                  <span
                    className="grid transition-[grid-template-rows] duration-300 ease-out"
                    style={{ gridTemplateRows: active === i ? '1fr' : '0fr' } as CSSProperties}
                  >
                    <span className="overflow-hidden" aria-hidden={active !== i}>
                      <span className="block max-w-[34rem] pt-2 text-[15px] leading-relaxed text-[#485E75]">
                        {svc.summary}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <NavLink
            to={{ name: 'services' }}
            onNavigate={onNavigate}
            className="editorial-link mt-6 text-[15px] font-semibold text-[#0B4C8C]"
          >
            More about our services
          </NavLink>
        </div>
        <div className="relative aspect-[5/4] overflow-hidden rounded-lg bg-[#E3EBF4]">
          {services.map((svc, i) => (
            <motion.div
              key={svc.title}
              initial={false}
              // The new photo wipes up over the one before it
              animate={{ clipPath: shown.includes(i) ? 'inset(0% 0 0 0)' : 'inset(100% 0 0 0)' }}
              transition={{ duration: still || !shown.includes(i) ? 0 : 0.7, ease: EXPO_EASE }}
              style={{ zIndex: active === i ? 2 : shown.includes(i) ? 1 : 0 }}
              className="absolute inset-0"
            >
              <Photo
                src={svc.imageUrl}
                alt={active === i ? svc.imageAlt : ''}
                sizes="(min-width: 1024px) 640px, 100vw"
                className="h-full w-full object-cover"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeView({
  categories,
  products,
  displayCurrency,
  isAuthenticated,
  onRequireAuth,
  wishlistIds,
  onNavigate,
  onAddToCart,
  onBuyNow,
  onToggleSave,
  onQuickView,
}: HomeViewProps) {
  const picked = HOME_PRODUCT_SLUGS.map((slug) => products.find((p) => p.slug === slug)).filter(
    (p): p is Product => Boolean(p)
  );
  // If the shop owner removes one of them, fill the row from the rest of the shop.
  const shown = [...picked, ...products.filter((p) => !picked.includes(p))].slice(0, 4);

  return (
    <div>
      <Hero onNavigate={onNavigate} />
      <CategoryGrid categories={categories} onNavigate={onNavigate} />
      <TrayToCleanroom onNavigate={onNavigate} />

      {shown.length > 0 && (
        <section className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-16 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <RisingHeading className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">
                From the online shop
              </RisingHeading>
              <p className="mt-2 text-[15px] text-[#485E75]">
                Buy 3 or more of an item and save 10%, 10 or more 15%, 25 or more 20%.
              </p>
            </div>
            <NavLink
              to={{ name: 'catalogue' }}
              onNavigate={onNavigate}
              className="editorial-link text-[15px] font-semibold text-[#0B4C8C]"
            >
              See all {products.length} products
            </NavLink>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {shown.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                displayCurrency={displayCurrency}
                isAuthenticated={isAuthenticated}
                onRequireAuth={onRequireAuth}
                isSaved={wishlistIds.includes(product.id)}
                onSelect={(slug) => onNavigate({ name: 'product', slug })}
                onBuyNow={onBuyNow}
                onAddToCart={onAddToCart}
                onToggleSave={onToggleSave}
                onQuickView={onQuickView}
              />
            ))}
          </div>
        </section>
      )}

      <Services onNavigate={onNavigate} />

      <section className="mx-auto flex max-w-[var(--container-max)] flex-col gap-6 px-[var(--gutter)] py-16 sm:py-20 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <RisingHeading className="font-display text-[clamp(1.7rem,2.8vw,2.5rem)] font-medium leading-tight">
            Can’t find the instrument you need?
          </RisingHeading>
          <p className="mt-2 max-w-[36rem] text-[15px] leading-relaxed text-[#485E75]">
            Send us the code or a photo and our sales team will look for a match.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
          <NavLink
            to={{ name: 'contact' }}
            onNavigate={onNavigate}
            className="btn-curtain inline-flex h-12 items-center rounded-md bg-[#0B4C8C] px-7 text-[15px] font-semibold text-white"
          >
            Contact us
          </NavLink>
          <a
            href={VERIFIED_COMPANY_INFO.phoneHref}
            className="editorial-link text-[15px] font-semibold text-[#0B4C8C]"
          >
            {VERIFIED_COMPANY_INFO.phoneDisplay}
          </a>
        </div>
      </section>
    </div>
  );
}
