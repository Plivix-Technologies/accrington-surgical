import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ACCRINGTON_BRAND_ASSETS,
  VERIFIED_COMPANY_INFO,
} from '../shared/verifiedCatalogue.ts';
import type { AppView } from './Header.tsx';
import { ArrowSwap } from './MotionPrimitives.tsx';

interface SurgicalIrisStoryProps {
  enabledOnlineCount: number;
  freeUkLabel: string;
  onNavigate: (view: AppView) => void;
}

/**
 * Scroll-linked pinned story section inspired by Grove & Kiln's featured
 * specimen circular iris transition, tailored to Accrington Surgical's
 * verified tungsten carbide, tray, and cleanroom photography.
 *
 * IMPORTANT: No ancestor of this sticky stage may use `overflow: hidden`
 * (use `overflow-x: clip` on html/body).
 */
export function SurgicalIrisStory({
  enabledOnlineCount,
  freeUkLabel,
  onNavigate,
}: SurgicalIrisStoryProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  // Stage 1 -> Stage 2: Split rounded frame expands to full-bleed
  const frameClip = useTransform(
    smooth,
    [0.0, 0.12, 0.36],
    isDesktop
      ? [
          'inset(14% 48% 14% 4% round 24px)',
          'inset(13% 47% 13% 4% round 24px)',
          'inset(0% 0% 0% 0% round 0px)',
        ]
      : [
          'inset(8% 5% 53% 5% round 18px)',
          'inset(7% 5% 52% 5% round 18px)',
          'inset(0% 0% 0% 0% round 0px)',
        ]
  );

  const img1Scale = useTransform(smooth, [0, 0.12, 0.42], [1.05, 1.1, 2.05]);
  const img1Rotate = useTransform(smooth, [0, 0.12, 0.42], [0, -1.5, 20]);
  const img1Scrim = useTransform(smooth, [0.16, 0.38], [0.06, 0.48]);

  // Stage 1 right-side copy block exits smoothly as frame expands
  const copyOpacity = useTransform(smooth, [0.0, 0.1, 0.22], [1, 1, 0]);
  const copyX = useTransform(
    smooth,
    [0.08, 0.24],
    isDesktop ? [0, 64] : [0, 0]
  );
  const copyY = useTransform(
    smooth,
    [0.08, 0.24],
    isDesktop ? [0, 0] : [0, 28]
  );
  const scrollHintOpacity = useTransform(smooth, [0, 0.08], [1, 0]);

  // Stage 3: Secondary detail crossfade (perforated tray close-up)
  const img2Opacity = useTransform(smooth, [0.3, 0.42], [0, 1]);
  const img2Scale = useTransform(smooth, [0.3, 0.68], [1.08, 1.44]);
  const img2Rotate = useTransform(smooth, [0.3, 0.68], [-5, 3]);

  const midCaptionOpacity = useTransform(
    smooth,
    [0.37, 0.46, 0.56, 0.63],
    [0, 1, 1, 0]
  );
  const midCaptionY = useTransform(
    smooth,
    [0.37, 0.46, 0.56, 0.63],
    [28, 0, 0, -20]
  );

  // Subtle concentric surgical reticule ring leading into the circular iris
  const reticleScale = useTransform(smooth, [0.34, 0.58], [0.72, 1.24]);
  const reticleOpacity = useTransform(smooth, [0.34, 0.46, 0.6], [0, 0.42, 0]);

  // Stage 4a: Expanding luminous circular halo ring
  const haloScale = useTransform(smooth, [0.58, 0.72, 0.9], [0, 2.5, 8.8]);
  const haloOpacity = useTransform(smooth, [0.58, 0.68, 0.9], [0, 0.78, 0]);

  // Stage 4b: Signature circular iris reveal (circle(0%) -> circle(145%))
  const irisClip = useTransform(
    smooth,
    [0.58, 0.9],
    ['circle(0% at 50% 50%)', 'circle(145% at 50% 50%)']
  );
  const irisBorderRing = useTransform(smooth, [0.58, 0.9], [0.85, 0]);
  const img3Scale = useTransform(smooth, [0.58, 0.94], [1.24, 1.0]);
  const img3Rotate = useTransform(smooth, [0.58, 0.94], [3.5, 0]);

  // Stage 4 final overlay copy & CTAs
  const finalOpacity = useTransform(smooth, [0.76, 0.91], [0, 1]);
  const finalY = useTransform(smooth, [0.76, 0.91], [30, 0]);
  const finalScale = useTransform(smooth, [0.76, 0.91], [0.96, 1]);
  const finalPointerEvents = useTransform(smooth, (v) =>
    v >= 0.78 ? 'auto' : 'none'
  );
  const stage1PointerEvents = useTransform(smooth, (v) =>
    v <= 0.2 ? 'auto' : 'none'
  );

  // Subtle chapter progress bar
  const chapterProgress = useTransform(smooth, [0, 1], [0, 1]);
  const ch1Opacity = useTransform(smooth, [0, 0.26, 0.34], [1, 1, 0.45]);
  const ch2Opacity = useTransform(smooth, [0.28, 0.42, 0.56, 0.64], [0.45, 1, 1, 0.45]);
  const ch3Opacity = useTransform(smooth, [0.6, 0.76, 1], [0.45, 1, 1]);
  const chapterTextLight = useTransform(smooth, [0.28, 0.38], [0, 1]);

  if (prefersReducedMotion) {
    return (
      <section className="bg-white border-y border-[#D4DEEA] py-16 sm:py-24">
        <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 overflow-hidden rounded-3xl border border-[#D4DEEA] shadow-sm">
              <img
                src={ACCRINGTON_BRAND_ASSETS.tcSetShowcaseUrl}
                alt="Accrington Surgical tungsten carbide needle holder and dissecting scissors"
                referrerPolicy="no-referrer"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-medium tracking-[0.06em] text-[#0A6AB8]">
                Featured Instrument · AS- Series
              </p>
              <h2 className="font-display text-[clamp(1.85rem,3.3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A1E33]">
                Tungsten carbide steel,{' '}
                <span className="text-[#0A6AB8]">balanced for theatre.</span>
              </h2>
              <p className="text-[15px] text-[#485E75] leading-relaxed">
                {VERIFIED_COMPANY_INFO.confirmedAudienceNote}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="group/btn btn-curtain h-11 px-6 rounded-full bg-[#0B4C8C] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Explore Catalogue</span>
                  <ArrowSwap />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="editorial-link text-sm font-medium text-[#0A1E33] cursor-pointer"
                >
                  <span>Request a Quote</span>
                  <ArrowSwap />
                </button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <img
              src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
              alt="Perforated stainless steel tray holding Accrington Surgical instruments"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] w-full rounded-2xl object-cover border border-[#D4DEEA]"
            />
            <img
              src={ACCRINGTON_BRAND_ASSETS.cleanroomPackingUrl}
              alt="Accrington Surgical cleanroom sterile pack workstation in Lancashire"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] w-full rounded-2xl object-cover border border-[#D4DEEA]"
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      id="story"
      aria-label="Surgical instrument craft and cleanroom story"
      className="relative h-[280vh] sm:h-[300vh] bg-[#F3F6FA] border-y border-[#D4DEEA]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#F3F6FA]">
        {/* Subtle Drafting Grid Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 surgical-grid-light opacity-75"
        />

        {/* Layer 1: Right-Side Editorial Copy (Stage 1 Split) */}
        <motion.div
          style={{
            opacity: copyOpacity,
            x: copyX,
            y: copyY,
            pointerEvents: stage1PointerEvents,
          }}
          className="absolute inset-0 z-10 flex items-end lg:items-center pb-12 lg:pb-0 will-change-transform"
        >
          <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--gutter)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 lg:col-start-8 space-y-4 sm:space-y-5">
                <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#0A6AB8]">
                  Featured Instrument · AS- Series
                </p>
                <h2 className="font-display text-[clamp(1.8rem,3.3vw,2.85rem)] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A1E33]">
                  Tungsten carbide steel,{' '}
                  <span className="text-[#0A6AB8]">
                    balanced for theatre.
                  </span>
                </h2>
                <p className="text-[14px] sm:text-[15px] text-[#485E75] leading-relaxed max-w-[44ch]">
                  Gold-ringed needle holders and dissecting scissors precision-ground for repeated
                  CSSD reprocessing and reliable grip inside every tray.
                </p>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 pt-4 border-t border-[#D4DEEA] max-w-md">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#485E75]">
                      Series
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#0A1E33]">
                      AS- Reusable
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#485E75]">
                      Inserts
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#0A1E33]">
                      Tungsten carbide
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#485E75]">
                      Dispatch
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#0A1E33]">
                      Direct Lancashire
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#485E75]">
                      Reference
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-medium text-[#0A1E33] tabular-nums">
                      NHS FAG16218
                    </dd>
                  </div>
                </dl>

                <motion.div
                  style={{ opacity: scrollHintOpacity }}
                  className="hidden sm:inline-flex items-center gap-2 pt-2 text-xs font-medium text-[#0A6AB8]"
                >
                  <span>Scroll to explore inside</span>
                  <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Layer 2: Expanding Rounded Split Frame -> Full-Bleed Zoom/Rotate (Image 1) */}
        <motion.div
          style={{ clipPath: frameClip }}
          className="absolute inset-0 z-20 bg-[#073566] will-change-[clip-path]"
        >
          <motion.img
            src={ACCRINGTON_BRAND_ASSETS.tcSetShowcaseUrl}
            alt="Accrington Surgical gold-handled tungsten carbide needle holder and dissecting scissors"
            referrerPolicy="no-referrer"
            style={{ scale: img1Scale, rotate: img1Rotate }}
            className="h-full w-full object-cover will-change-transform"
          />
          <motion.div
            aria-hidden="true"
            style={{ opacity: img1Scrim }}
            className="pointer-events-none absolute inset-0 bg-[#073566]"
          />
        </motion.div>

        {/* Layer 3: Detail Rotation Crossfade (Image 2 - Perforated Sterilisation Tray) */}
        <motion.div
          style={{ opacity: img2Opacity }}
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden bg-[#073566] will-change-[opacity]"
        >
          <motion.img
            src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
            alt="Perforated stainless steel sterilisation tray with Accrington Surgical instruments"
            referrerPolicy="no-referrer"
            style={{ scale: img2Scale, rotate: img2Rotate }}
            className="h-full w-full object-cover will-change-transform"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#073566]/48 via-[#073566]/54 to-[#073566]/72"
          />

          {/* Subtle Optical Reticule Ring Previewing the Circular Iris */}
          <motion.div
            aria-hidden="true"
            style={{ scale: reticleScale, opacity: reticleOpacity }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[52vmin] h-[52vmin] rounded-full border border-[#9ED0FF]/70 shadow-[0_0_50px_rgba(142,197,252,0.22)] will-change-transform"
          >
            <div className="absolute inset-5 rounded-full border border-dashed border-white/30" />
          </motion.div>

          {/* Mid-Scroll Centered Caption */}
          <motion.div
            style={{ opacity: midCaptionOpacity, y: midCaptionY }}
            className="absolute inset-0 flex items-center justify-center px-[var(--gutter)] text-center will-change-transform"
          >
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#CBE7FF]">
                Tray Inspection · Unit 6a Petre Court
              </p>
              <h3 className="font-display text-[clamp(1.95rem,4.2vw,3.65rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white drop-shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
                Precision-ground steel,{' '}
                <span className="text-[#9ED0FF]">
                  inspected before dispatch.
                </span>
              </h3>
            </div>
          </motion.div>
        </motion.div>

        {/* Layer 4a: Expanding Luminous Halo Ring Synchronized to Iris Center */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden"
        >
          <motion.div
            style={{ scale: haloScale, opacity: haloOpacity }}
            className="w-[24vmin] h-[24vmin] rounded-full border-2 border-[#9ED0FF] bg-[#9ED0FF]/10 shadow-[0_0_80px_12px_rgba(142,197,252,0.5)] will-change-transform"
          />
        </div>

        {/* Layer 4b: Signature Grove & Kiln CIRCULAR IRIS REVEAL (circle 0% -> 145%) */}
        <motion.div
          style={{ clipPath: irisClip }}
          className="absolute inset-0 z-50 overflow-hidden bg-[#073566] will-change-[clip-path]"
        >
          <motion.img
            src={ACCRINGTON_BRAND_ASSETS.cleanroomPackingUrl}
            alt="Accrington Surgical cleanroom sterile pack workstation in Lancashire"
            referrerPolicy="no-referrer"
            style={{ scale: img3Scale, rotate: img3Rotate }}
            className="h-full w-full object-cover will-change-transform"
          />
          <div aria-hidden="true" className="navy-photo-sheen absolute inset-0" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#073566]/88 via-[#073566]/46 to-[#073566]/38"
          />
          {/* Subtle inner glow rim along the iris opening */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: irisBorderRing }}
            className="pointer-events-none absolute inset-0 ring-inset ring-2 ring-[#9ED0FF]/40"
          />

          {/* Final Editorial Reveal Inside the Expanded Circle */}
          <motion.div
            style={{
              opacity: finalOpacity,
              y: finalY,
              scale: finalScale,
              pointerEvents: finalPointerEvents,
            }}
            className="absolute inset-0 flex items-center justify-center px-[var(--gutter)] will-change-transform"
          >
            <div className="max-w-3xl text-center space-y-5 sm:space-y-6">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#CBE7FF]">
                Unit 6a Petre Court · Accrington BB5 5JB
              </p>
              <h2 className="font-display text-[clamp(1.95rem,4.2vw,3.65rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
                Controlled cleanroom packing &amp;{' '}
                <span className="text-[#9ED0FF]">
                  ETO sterilisation.
                </span>
              </h2>
              <p className="mx-auto max-w-[54ch] text-[14.5px] sm:text-[16px] text-[#DCEBFA] leading-relaxed">
                {VERIFIED_COMPANY_INFO.confirmedAudienceNote}
              </p>

              <div className="flex items-center justify-center gap-8 sm:gap-12 pt-2">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                    {enabledOnlineCount}
                  </p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.06em] text-[#CBE7FF]">
                    Online checkout destinations
                  </p>
                </div>
                <span aria-hidden="true" className="h-9 w-px bg-white/25" />
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                    {freeUkLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.06em] text-[#CBE7FF]">
                    Free UK courier threshold
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="group/btn btn-outline-curtain h-12 px-7 rounded-full border border-white bg-white text-[#073566] text-[13.5px] font-semibold inline-flex items-center gap-2.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)] cursor-pointer"
                >
                  <span>Explore Catalogue</span>
                  <ArrowSwap />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="btn-curtain-light h-12 px-6 rounded-full border border-white/40 bg-[#073566]/40 backdrop-blur-xs text-white text-[13.5px] font-medium cursor-pointer"
                >
                  Request a Quote
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Bottom Hairline Chapter Progress Indicator */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[60] px-[var(--gutter)] pb-5">
          <div className="mx-auto max-w-[var(--container-max)]">
            <div className="relative flex items-center justify-between text-[10.5px] sm:text-[11px] uppercase tracking-[0.09em] font-medium mb-2">
              <div className="flex items-center gap-5 sm:gap-8">
                <motion.span style={{ opacity: ch1Opacity }} className="relative">
                  <span className="text-[#0A1E33]">01 Instrument</span>
                  <motion.span
                    style={{ opacity: chapterTextLight }}
                    className="absolute inset-0 text-white"
                  >
                    01 Instrument
                  </motion.span>
                </motion.span>
                <motion.span style={{ opacity: ch2Opacity }} className="relative">
                  <span className="text-[#0A1E33]">02 Inspection</span>
                  <motion.span
                    style={{ opacity: chapterTextLight }}
                    className="absolute inset-0 text-white"
                  >
                    02 Inspection
                  </motion.span>
                </motion.span>
                <motion.span style={{ opacity: ch3Opacity }} className="relative">
                  <span className="text-[#0A1E33]">03 Sterile Pack</span>
                  <motion.span
                    style={{ opacity: chapterTextLight }}
                    className="absolute inset-0 text-white"
                  >
                    03 Sterile Pack
                  </motion.span>
                </motion.span>
              </div>
              <motion.span
                style={{ opacity: chapterTextLight }}
                className="hidden sm:inline text-[#CBE7FF]"
              >
                Accrington, Lancashire
              </motion.span>
            </div>
            <div className="h-[2px] w-full rounded-full bg-[#0A1E33]/14 overflow-hidden relative">
              <motion.div
                style={{ opacity: chapterTextLight }}
                className="absolute inset-0 bg-white/25"
              />
              <motion.div
                style={{ scaleX: chapterProgress, transformOrigin: 'left center' }}
                className="relative h-full w-full bg-[#9ED0FF]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
