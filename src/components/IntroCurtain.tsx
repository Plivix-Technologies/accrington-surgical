import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ACCRINGTON_BRAND_ASSETS } from '../shared/verifiedCatalogue.ts';
import { EXPO_EASE } from './MotionPrimitives.tsx';

interface IntroCurtainProps {
  onRevealStart: () => void;
  onComplete: () => void;
}

const BRAND_NAME = 'Accrington Surgical';

/**
 * Brief editorial brand-name intro curtain modeled on Grove & Kiln:
 * letter-by-letter tilted masked reveal with expanding hairline progress rule,
 * followed by a smooth upward clip-path wipe revealing the storefront hero.
 */
export function IntroCurtain({ onRevealStart, onComplete }: IntroCurtainProps) {
  const [phase, setPhase] = useState<'enter' | 'exit' | 'done'>('enter');
  const [pct, setPct] = useState(0);
  const chars = useMemo(() => BRAND_NAME.split(''), []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onRevealStart();
      setPhase('done');
      onComplete();
      return;
    }

    // Smooth numeric counter (0 -> 100 over ~1.05s)
    const start = performance.now();
    const duration = 1050;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeInOutQuad
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setPct(Math.round(eased * 100));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
      onRevealStart();
    }, 1220);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 2060);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, onRevealStart]);

  if (phase === 'done') return null;

  return (
    <motion.div
      aria-hidden="true"
      initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      animate={{
        clipPath:
          phase === 'exit' ? 'inset(0% 0% 100% 0%)' : 'inset(0% 0% 0% 0%)',
      }}
      transition={{ duration: 0.82, ease: EXPO_EASE }}
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden bg-[#073566] px-4 sm:px-6 will-change-[clip-path]"
    >
      {/* Atmospheric Real Accrington Backdrop */}
      <img
        src={ACCRINGTON_BRAND_ASSETS.heroInstrumentsUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22 scale-105"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#062B54]/82 via-[#073566]/72 to-[#0B4C8C]/85"
      />

      {/* Centered Character-by-Character Brand Wordmark Reveal */}
      <motion.div
        animate={
          phase === 'exit'
            ? { y: '-22%', scale: 1.04, opacity: 0.1 }
            : { y: '0%', scale: 1, opacity: 1 }
        }
        transition={{ duration: 0.72, ease: EXPO_EASE }}
        className="relative z-10 flex flex-col items-center will-change-transform max-w-full"
      >
        <p className="text-[11px] sm:text-xs font-medium tracking-[0.18em] text-[#CBE7FF]/80 mb-4">
          Lancashire · United Kingdom
        </p>

        <div className="line-mask select-none text-center font-display text-[clamp(1.75rem,6.4vw,4.9rem)] font-semibold leading-[1.06] tracking-[-0.035em] whitespace-nowrap">
          {chars.map((ch, idx) => (
            <motion.span
              key={`${ch}-${idx}`}
              initial={{ y: '122%', rotate: 4.5, opacity: 0 }}
              animate={{ y: '0%', rotate: 0, opacity: 1 }}
              transition={{
                duration: 0.74,
                delay: idx * 0.032,
                ease: EXPO_EASE,
              }}
              className="brand-shimmer inline-block will-change-transform"
            >
              {ch === ' ' ? '\u00A0' : ch}
            </motion.span>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45, ease: EXPO_EASE }}
          className="mt-2.5 text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-[#CBE7FF]/90"
        >
          Instrument Suppliers Ltd
        </motion.p>

        <div className="mt-6 flex items-center gap-4">
          <div className="h-[1.5px] w-32 sm:w-44 overflow-hidden bg-white/18 rounded-full">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.05, ease: [0.65, 0, 0.35, 1] }}
              style={{ transformOrigin: '0% 50%' }}
              className="h-full w-full bg-[#9ED0FF]"
            />
          </div>
          <span className="font-mono text-xs text-[#CBE7FF] tabular-nums w-8 text-right">
            {String(pct).padStart(2, '0')}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}
