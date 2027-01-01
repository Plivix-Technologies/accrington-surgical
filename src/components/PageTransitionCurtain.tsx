import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ACCRINGTON_BRAND_ASSETS } from '../shared/verifiedCatalogue.ts';
import { BrandMark } from './BrandMark.tsx';
import { EXPO_EASE } from './MotionPrimitives.tsx';

export interface PageTransitionState {
  id: number;
  label: string;
  subtitle?: string;
}

interface PageTransitionCurtainProps {
  transition: PageTransitionState;
  onMidpoint: () => void;
  onComplete: () => void;
}

/**
 * Clean circular iris page transition triggered when navigating between views:
 * 1. Expands smoothly as a circle from the center in Accrington Surgical navy.
 * 2. Swaps the destination view underneath at midpoint (snapping scroll to top).
 * 3. Smoothly retracts as a circle to reveal the new page cleanly.
 */
export function PageTransitionCurtain({
  transition,
  onMidpoint,
  onComplete,
}: PageTransitionCurtainProps) {
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onMidpoint();
      onComplete();
      return;
    }

    const swapTimer = window.setTimeout(() => {
      onMidpoint();
    }, 360);

    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
    }, 450);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 960);

    return () => {
      window.clearTimeout(swapTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [transition.id, onMidpoint, onComplete]);

  return (
    <motion.div
      aria-hidden="true"
      initial={{ clipPath: 'circle(0% at 50% 50%)' }}
      animate={{
        clipPath:
          phase === 'exit'
            ? 'circle(0% at 50% 50%)'
            : 'circle(150% at 50% 50%)',
      }}
      transition={{
        duration: phase === 'exit' ? 0.5 : 0.4,
        ease: EXPO_EASE,
      }}
      className={`fixed inset-0 z-[85] flex flex-col items-center justify-center overflow-hidden bg-[#073566] px-6 will-change-[clip-path] ${
        phase === 'exit' ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      <img
        src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-14"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#073566]/80"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={
          phase === 'exit'
            ? { opacity: 0, scale: 0.94 }
            : { opacity: 1, scale: 1 }
        }
        transition={{ duration: 0.32, ease: EXPO_EASE }}
        className="relative z-10 flex flex-col items-center text-center max-w-xl will-change-transform"
      >
        <div className="mb-3.5 inline-flex items-center gap-2.5">
          <BrandMark className="w-7 h-7 rounded-md" onDark />
          <span className="text-xs font-medium text-[#CBE7FF]">
            Accrington Surgical
          </span>
        </div>

        <p className="font-display text-[clamp(1.75rem,4.2vw,3rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-white">
          {transition.label}
        </p>

        {transition.subtitle && (
          <p className="mt-2 text-xs sm:text-sm text-[#CBE7FF]/85 font-normal">
            {transition.subtitle}
          </p>
        )}
      </motion.div>
    </motion.div>
  );
}
