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
 * Full-screen Grove & Kiln-style page curtain wipe triggered on page/product navigation:
 * 1. Sweeps up from the bottom in Accrington Surgical blue-navy, displaying the destination title.
 * 2. Swaps the view cleanly underneath at midpoint (scroll snaps to top while covered).
 * 3. Sweeps up and off the screen to reveal the new page and its staggered cards/content.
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
    }, 340);

    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
    }, 440);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 920);

    return () => {
      window.clearTimeout(swapTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [transition.id, onMidpoint, onComplete]);

  return (
    <motion.div
      aria-hidden="true"
      initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
      animate={{
        clipPath:
          phase === 'exit'
            ? 'inset(0% 0% 100% 0%)'
            : 'inset(0% 0% 0% 0%)',
      }}
      transition={{
        duration: phase === 'exit' ? 0.48 : 0.36,
        ease: EXPO_EASE,
      }}
      className={`fixed inset-0 z-[85] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#062B54] via-[#073566] to-[#0B4C8C] px-6 will-change-[clip-path] ${
        phase === 'exit' ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Subtle real surgical instrument texture matching the brand hero */}
      <img
        src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-14 scale-105"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#062B54]/78 via-[#073566]/68 to-[#0B4C8C]/82"
      />

      {/* Centered Emblem + Destination Title + Hairline Rule */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={
          phase === 'exit'
            ? { opacity: 0, y: -24, scale: 1.03 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: 0.36, ease: EXPO_EASE }}
        className="relative z-10 flex flex-col items-center text-center max-w-2xl will-change-transform"
      >
        <div className="mb-4 inline-flex items-center gap-2.5">
          <BrandMark className="w-7 h-7 rounded-md" onDark />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#CBE7FF]/90">
            Accrington Surgical
          </span>
        </div>

        <div className="line-mask">
          <motion.p
            initial={{ y: '112%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.38, delay: 0.04, ease: EXPO_EASE }}
            className="font-display text-[clamp(1.75rem,4.4vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.028em] text-white"
          >
            {transition.label}
          </motion.p>
        </div>

        {transition.subtitle && (
          <p className="mt-2 text-xs sm:text-sm text-[#CBE7FF]/85 font-medium">
            {transition.subtitle}
          </p>
        )}

        <div className="mt-5 h-[1.5px] w-28 sm:w-36 overflow-hidden rounded-full bg-white/20">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.42, ease: EXPO_EASE }}
            style={{ transformOrigin: '0% 50%' }}
            className="h-full w-full bg-[#9ED0FF]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
