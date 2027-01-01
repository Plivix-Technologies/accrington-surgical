import { useEffect, useRef, useState } from 'react';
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
 * Refined scroll-linked circular iris transition showcasing Accrington Surgical's
 * tungsten carbide range, tray inspection, and cleanroom packing facility.
 * Kept intentionally clean and understated (no neon halos or dashed reticles).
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
    stiffness: 115,
    damping: 26,
    restDelta: 0.001,
  });

  // Stage 1 -> Stage 2: Split frame expands smoothly to full-bleed
  const frameClip = useTransform(
    smooth,
    [0.0, 0.12, 0.36],
    isDesktop
      ? [
          'inset(14% 50% 14% 4% round 16px)',
          'inset(12% 48% 12% 4% round 16px)',
          'inset(0% 0% 0% 0% round 0px)',
        ]
      : [
          'inset(8% 5% 54% 5% round 14px)',
          'inset(7% 5% 52% 5% round 14px)',
          'inset(0% 0% 0% 0% round 0px)',
        ]
  );

  const img1Scale = useTransform(smooth, [0, 0.38], [1.03, 1.12]);
  const img1Scrim = useTransform(smooth, [0.16, 0.38], [0.04, 0.45]);

  // Stage 1 copy fades out cleanly as frame expands
  const copyOpacity = useTransform(smooth, [0.0, 0.1, 0.22], [1, 1, 0]);
  const copyY = useTransform(smooth, [0.08, 0.24], [0, -24]);
  const stage1PointerEvents = useTransform(smooth, (v) =>
    v <= 0.2 ? 'auto' : 'none'
  );

  // Stage 2: Perforated tray crossfade
  const img2Opacity = useTransform(smooth, [0.3, 0.42], [0, 1]);
  const img2Scale = useTransform(smooth, [0.3, 0.66], [1.04, 1.14]);

  const midCaptionOpacity = useTransform(
    smooth,
    [0.37, 0.46, 0.56, 0.62],
    [0, 1, 1, 0]
  );
  const midCaptionY = useTransform(
    smooth,
    [0.37, 0.46, 0.56, 0.62],
    [22, 0, 0, -18]
  );

  // Stage 3: Clean circular iris reveal (circle(0%) -> circle(145%))
  const irisClip = useTransform(
    smooth,
    [0.54, 0.88],
    ['circle(0% at 50% 50%)', 'circle(145% at 50% 50%)']
  );
  const img3Scale = useTransform(smooth, [0.54, 0.92], [1.14, 1.0]);

  // Thin crisp ring tracing the opening circle (subtle, no glow/neon)
  const ringScale = useTransform(smooth, [0.54, 0.88], [0.1, 4.4]);
  const ringOpacity = useTransform(smooth, [0.54, 0.62, 0.84, 0.9], [0, 0.55, 0.3, 0]);

  // Final overlay content
  const finalOpacity = useTransform(smooth, [0.74, 0.9], [0, 1]);
  const finalY = useTransform(smooth, [0.74, 0.9], [24, 0]);
  const finalPointerEvents = useTransform(smooth, (v) =>
    v >= 0.76 ? 'auto' : 'none'
  );

  const chapterProgress = useTransform(smooth, [0, 1], [0, 1]);
  const chapterTextLight = useTransform(smooth, [0.28, 0.38], [0, 1]);

  if (prefersReducedMotion) {
    return (
      <section
        id="facility"
        aria-label="Accrington Surgical instruments and cleanroom facility"
        className="bg-white border-y border-[#D4DEEA] py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 overflow-hidden rounded-xl border border-[#D4DEEA] bg-[#F3F6FA]">
              <img
                src={ACCRINGTON_BRAND_ASSETS.tcSetShowcaseUrl}
                alt="Accrington Surgical tungsten carbide needle holder and dissecting scissors"
                referrerPolicy="no-referrer"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[13px] font-medium text-[#0A6AB8]">
                AS- Series · Reusable steel
              </p>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[#0A1E33]">
                Tungsten carbide instruments, inspected in Lancashire
              </h2>
              <p className="text-[15px] text-[#485E75] leading-relaxed max-w-[54ch]">
                {VERIFIED_COMPANY_INFO.confirmedAudienceNote}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="group/btn btn-curtain h-11 px-6 rounded-full bg-[#0B4C8C] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Browse Catalogue</span>
                  <ArrowSwap />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'services' })}
                  className="editorial-link text-sm font-medium text-[#0A1E33] cursor-pointer"
                >
                  <span>Cleanroom &amp; ETO services</span>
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
              className="aspect-[16/10] w-full rounded-xl object-cover border border-[#D4DEEA]"
            />
            <img
              src={ACCRINGTON_BRAND_ASSETS.cleanroomPackingUrl}
              alt="Accrington Surgical cleanroom sterile pack workstation in Lancashire"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] w-full rounded-xl object-cover border border-[#D4DEEA]"
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      id="facility"
      aria-label="Accrington Surgical instruments and cleanroom facility"
      className="relative h-[260vh] sm:h-[280vh] bg-white border-y border-[#D4DEEA]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-white">
        {/* Stage 1: Clean Right-Side Copy */}
        <motion.div
          style={{
            opacity: copyOpacity,
            y: copyY,
            pointerEvents: stage1PointerEvents,
          }}
          className="absolute inset-0 z-10 flex items-end lg:items-center pb-14 lg:pb-0 will-change-transform"
        >
          <div className="mx-auto w-full max-w-[var(--container-max)] px-[var(--gutter)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 lg:col-start-8 space-y-4 sm:space-y-5">
                <p className="text-[13px] font-medium text-[#0A6AB8]">
                  AS- Series · Reusable steel
                </p>
                <h2 className="font-display text-[clamp(1.75rem,3.1vw,2.6rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-[#0A1E33]">
                  Tungsten carbide instruments, inspected in Lancashire
                </h2>
                <p className="text-[14.5px] sm:text-[15px] text-[#485E75] leading-relaxed max-w-[44ch]">
                  Gold-ringed needle holders and dissecting scissors checked for alignment, jaw
                  tension, and smooth box-lock operation before dispatch.
                </p>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 pt-4 border-t border-[#E2E8F0] max-w-md">
                  <div>
                    <dt className="text-xs text-[#64748B]">Framework reference</dt>
                    <dd className="mt-0.5 font-mono text-sm font-medium text-[#0A1E33] tabular-nums">
                      NHS FAG16218
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Dispatch point</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#0A1E33]">
                      Accrington, BB5 5JB
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Free UK courier</dt>
                    <dd className="mt-0.5 font-mono text-sm font-medium text-[#0A1E33] tabular-nums">
                      Over {freeUkLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Online checkout</dt>
                    <dd className="mt-0.5 font-mono text-sm font-medium text-[#0A1E33] tabular-nums">
                      {enabledOnlineCount} regions
                    </dd>
                  </div>
                </dl>

                <p className="hidden sm:block pt-1 text-xs font-medium text-[#64748B]">
                  Scroll down to see inspection &amp; cleanroom packing
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stage 1 -> 2: Expanding Frame (Tungsten Carbide Set) */}
        <motion.div
          style={{ clipPath: frameClip }}
          className="absolute inset-0 z-20 bg-[#073566] will-change-[clip-path]"
        >
          <motion.img
            src={ACCRINGTON_BRAND_ASSETS.tcSetShowcaseUrl}
            alt="Accrington Surgical gold-handled tungsten carbide needle holder and dissecting scissors"
            referrerPolicy="no-referrer"
            style={{ scale: img1Scale }}
            className="h-full w-full object-cover will-change-transform"
          />
          <motion.div
            aria-hidden="true"
            style={{ opacity: img1Scrim }}
            className="pointer-events-none absolute inset-0 bg-[#073566]"
          />
        </motion.div>

        {/* Stage 2: Perforated Tray Full-Bleed View */}
        <motion.div
          style={{ opacity: img2Opacity }}
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden bg-[#073566] will-change-[opacity]"
        >
          <motion.img
            src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
            alt="Perforated stainless steel sterilisation tray with Accrington Surgical instruments"
            referrerPolicy="no-referrer"
            style={{ scale: img2Scale }}
            className="h-full w-full object-cover will-change-transform"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#073566]/50 via-[#073566]/46 to-[#073566]/72"
          />

          <motion.div
            style={{ opacity: midCaptionOpacity, y: midCaptionY }}
            className="absolute inset-0 flex items-center justify-center px-[var(--gutter)] text-center will-change-transform"
          >
            <div className="max-w-2xl space-y-2.5">
              <p className="text-[13px] font-medium text-[#CBE7FF]">
                Unit 6a Petre Court · Inspection
              </p>
              <h3 className="font-display text-[clamp(1.85rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-white">
                Prepared for repeated CSSD reprocessing
              </h3>
            </div>
          </motion.div>
        </motion.div>

        {/* Subtle Hairline Circle Ring Following the Iris Edge (no neon glow) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden"
        >
          <motion.div
            style={{ scale: ringScale, opacity: ringOpacity }}
            className="w-[34vmin] h-[34vmin] rounded-full border border-white/55 will-change-transform"
          />
        </div>

        {/* Stage 3: Clean Circular Iris Reveal (Cleanroom & ETO Sterilisation) */}
        <motion.div
          style={{ clipPath: irisClip }}
          className="absolute inset-0 z-50 overflow-hidden bg-[#073566] will-change-[clip-path]"
        >
          <motion.img
            src={ACCRINGTON_BRAND_ASSETS.cleanroomPackingUrl}
            alt="Accrington Surgical cleanroom sterile pack workstation in Lancashire"
            referrerPolicy="no-referrer"
            style={{ scale: img3Scale }}
            className="h-full w-full object-cover will-change-transform"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#073566]/88 via-[#073566]/52 to-[#073566]/40"
          />

          <motion.div
            style={{
              opacity: finalOpacity,
              y: finalY,
              pointerEvents: finalPointerEvents,
            }}
            className="absolute inset-0 flex items-center justify-center px-[var(--gutter)] will-change-transform"
          >
            <div className="max-w-2xl text-center space-y-5">
              <p className="text-[13px] font-medium text-[#CBE7FF]">
                Accrington, Lancashire BB5 5JB
              </p>
              <h2 className="font-display text-[clamp(1.85rem,4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-white">
                In-house cleanroom packing &amp; ETO sterilisation
              </h2>
              <p className="mx-auto max-w-[52ch] text-[14.5px] sm:text-[15.5px] text-[#DCEBFA] leading-relaxed">
                {VERIFIED_COMPANY_INFO.confirmedAudienceNote}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'catalogue' })}
                  className="group/btn btn-outline-curtain h-11 sm:h-12 px-7 rounded-full border border-white bg-white text-[#073566] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Browse Catalogue</span>
                  <ArrowSwap />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'contact' })}
                  className="btn-curtain-light h-11 sm:h-12 px-6 rounded-full border border-white/55 bg-[#073566]/45 text-white text-[13.5px] font-semibold cursor-pointer"
                >
                  Request a Quote
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Quiet Bottom Hairline Step Progress */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[60] px-[var(--gutter)] pb-5">
          <div className="mx-auto max-w-[var(--container-max)]">
            <div className="relative flex items-center justify-between text-[11px] font-medium mb-2">
              <div className="flex items-center gap-5 sm:gap-8">
                <span className="relative">
                  <span className="text-[#0A1E33]">01 Instruments</span>
                  <motion.span style={{ opacity: chapterTextLight }} className="absolute inset-0 text-white">
                    01 Instruments
                  </motion.span>
                </span>
                <span className="relative">
                  <span className="text-[#485E75]">02 Inspection</span>
                  <motion.span style={{ opacity: chapterTextLight }} className="absolute inset-0 text-white/90">
                    02 Inspection
                  </motion.span>
                </span>
                <span className="relative">
                  <span className="text-[#485E75]">03 Sterile packing</span>
                  <motion.span style={{ opacity: chapterTextLight }} className="absolute inset-0 text-white/90">
                    03 Sterile packing
                  </motion.span>
                </span>
              </div>
            </div>
            <div className="h-[1.5px] w-full bg-[#0A1E33]/12 overflow-hidden relative">
              <motion.div
                style={{ opacity: chapterTextLight }}
                className="absolute inset-0 bg-white/25"
              />
              <motion.div
                style={{ scaleX: chapterProgress, transformOrigin: 'left center' }}
                className="relative h-full w-full bg-[#0A6AB8]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
