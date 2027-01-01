import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import type { AppView } from './Header.tsx';
import { HOME_HERO } from '../shared/pageMeta.ts';
import { EXPO_EASE } from './MotionPrimitives.tsx';
import { NavLink } from './NavLink.tsx';

const WEB = '/src/assets/images/accrington/web/';

/** index.html sets this class when the site opens on the home page. */
const INTRO_CLASS = 'hero-intro';

/** The screw of the scissors, as a share of the picture. Both halves turn around it. */
const SCREW = '74.49% 25.26%';
/** Degrees each half turns: negative opens the blades, 7 closes them. 0 is the photo as taken. */
const OPEN = -4;
const CLOSED = 7;

/** One cut-out with its shadow. The shadow is a ready-made picture, which moves far more smoothly than a filter. */
function CutOut({ file, width, height }: { file: string; width: number; height: number }) {
  const pad = -0.1 * width;
  return (
    <>
      <img
        src={`${WEB}shadow-${file}.webp`}
        alt=""
        style={{
          left: '-10%',
          width: '120%',
          top: `${(pad / height) * 100}%`,
          height: `${((height - 2 * pad) / height) * 100}%`,
        }}
        className="absolute max-w-none"
      />
      <img src={`${WEB}cut-${file}.webp`} alt="" width={width} height={height} decoding="async" className="relative h-auto w-full" />
    </>
  );
}

interface PieceProps {
  className: string;
  /** Where it comes in from: 'left' or 'right' of the screen. */
  side: 'left' | 'right';
  shown: boolean;
  delay: number;
  drift: MotionValue<number>;
  /** Pointer position over the hero, -1 to 1, and how far this piece follows it in px. */
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
  depth: number;
  file: string;
  tilt?: number;
  width: number;
  height: number;
}

function useDrift({ drift, pointer, depth }: Pick<PieceProps, 'drift' | 'pointer' | 'depth'>) {
  const x = useTransform(() => drift.get() + pointer.x.get() * depth);
  const y = useTransform(() => pointer.y.get() * depth * 0.7);
  return { x, y };
}

function Instrument({ file, className, side, shown, delay, tilt = 0, width, height, ...follow }: PieceProps) {
  const away = side === 'left' ? '-130%' : '130%';
  return (
    <motion.div style={useDrift(follow)} className={`absolute ${className}`}>
      <motion.div
        initial={{ x: away }}
        animate={{ x: shown ? 0 : away }}
        transition={{ duration: 1.1, delay, ease: EXPO_EASE }}
        style={{ rotate: tilt }}
        className="relative will-change-transform"
      >
        <CutOut file={file} width={width} height={height} />
      </motion.div>
    </motion.div>
  );
}

/** Slides up into place once the scissors have made their cut. */
function Rise({ shown, delay, children }: { shown: boolean; delay: number; children: ReactNode }) {
  return (
    <motion.div
      initial={shown ? false : { y: 44, opacity: 0 }}
      animate={shown ? { y: 0, opacity: 1 } : { y: 44, opacity: 0 }}
      transition={{ duration: 0.8, delay, ease: EXPO_EASE }}
    >
      {children}
    </motion.div>
  );
}

/**
 * The home page opens on one pair of scissors. They come up large, cut twice,
 * then go to their place while the other instruments and the text come in.
 * It plays when the site is opened on this page, not each time you return to it,
 * and any tap, key or scroll ends it at once.
 */
export function Hero({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const ref = useRef<HTMLElement | null>(null);
  const scissorsRef = useRef<HTMLDivElement | null>(null);
  const still = useReducedMotion();
  const [intro] = useState(
    () => !still && window.scrollY < 40 && document.documentElement.classList.contains(INTRO_CLASS)
  );
  const [shown, setShown] = useState(!intro);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const toLeft = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : -220]);
  const toLeftSlow = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : -110]);
  const toRight = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 220]);
  const toRightSlow = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 110]);

  const spring = { stiffness: 60, damping: 18, mass: 0.8 };
  const pointer = { x: useSpring(useMotionValue(0), spring), y: useSpring(useMotionValue(0), spring) };
  const followPointer = (e: PointerEvent<HTMLElement>) => {
    if (still || !shown || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    pointer.x.set(((e.clientX - box.left) / box.width) * 2 - 1);
    pointer.y.set(((e.clientY - box.top) / box.height) * 2 - 1);
  };

  const lamp = {
    x: useTransform(pointer.x, (v) => `${v * 22}%`),
    y: useTransform(pointer.y, (v) => `${v * 16}%`),
  };

  // Scissors: offset from their resting place, and how far each half is turned
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const tilt = useMotionValue(8);
  const turn = useMotionValue(0);
  const turnBack = useTransform(turn, (deg) => -deg);

  useLayoutEffect(() => {
    document.documentElement.classList.remove(INTRO_CLASS);
    const hero = ref.current;
    const scissors = scissorsRef.current;
    if (!intro || !hero || !scissors) return;

    // Centre stage: as large as the screen allows, blades pointing up
    const phone = hero.clientWidth < 640;
    const visible = Math.min(hero.clientHeight, window.innerHeight - hero.getBoundingClientRect().top);
    const size = Math.min(visible * 0.72, hero.clientWidth * (phone ? 1.02 : 0.6));
    const big = {
      x: hero.clientWidth / 2 - (scissors.offsetLeft + scissors.offsetWidth / 2),
      y: visible / 2 - (scissors.offsetTop + scissors.offsetHeight / 2),
      scale: size / scissors.offsetWidth,
    };
    x.set(big.x);
    y.set(big.y + visible);
    scale.set(big.scale);
    tilt.set(-75);
    turn.set(CLOSED);

    let running: { stop: () => void }[] = [];
    let over = false;
    const settle = (duration: number) => {
      const options = { duration, ease: EXPO_EASE };
      running = [animate(x, 0, options), animate(y, 0, options), animate(scale, 1, options), animate(tilt, 8, options), animate(turn, 0, options)];
      setShown(true);
    };
    const play = async () => {
      const arrive = { duration: 0.75, ease: EXPO_EASE };
      const arriving = [animate(y, big.y, arrive), animate(tilt, -45, arrive)];
      // Open, cut, open, cut. The closing strokes are the fast ones.
      const cuts = animate(turn, [CLOSED, OPEN, CLOSED, OPEN, CLOSED], {
        duration: 1.15,
        delay: 0.4,
        times: [0, 0.36, 0.5, 0.84, 1],
        ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn'],
      });
      running = [...arriving, cuts];
      await cuts;
      if (!over) {
        over = true;
        settle(1.15);
      }
    };
    const skip = () => {
      if (over) return;
      over = true;
      running.forEach((a) => a.stop());
      settle(0.5);
    };

    let cancelled = false;
    // Wait for both halves, but never for long
    Promise.race([
      Promise.all(Array.from(scissors.querySelectorAll('img'), (img) => img.decode())),
      new Promise((done) => setTimeout(done, 1200)),
    ])
      .catch(() => undefined)
      .then(() => {
        if (!cancelled && !over) play();
      });

    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'scroll'] as const;
    events.forEach((name) => window.addEventListener(name, skip, { passive: true }));
    return () => {
      cancelled = true;
      over = true;
      running.forEach((a) => a.stop());
      events.forEach((name) => window.removeEventListener(name, skip));
    };
  }, [intro, x, y, scale, tilt, turn]);

  // Without the intro (coming back to this page) the scissors just slide in
  useEffect(() => {
    if (intro || still) return;
    const slide = animate(x, [-260, 0], { duration: 1.1, ease: EXPO_EASE });
    return () => slide.stop();
  }, [intro, still, x]);

  return (
    <section
      ref={ref}
      onPointerMove={followPointer}
      onPointerLeave={() => {
        pointer.x.set(0);
        pointer.y.set(0);
      }}
      className="drape relative flex min-h-[max(680px,calc(100svh-112px))] flex-col items-center overflow-hidden px-[var(--gutter)] text-center text-white sm:min-h-[680px] lg:h-[calc(100svh-116px)] lg:max-h-[860px] lg:min-h-[600px] lg:justify-center"
    >
      <div aria-hidden="true" className="drape-cloth" />
      <motion.div aria-hidden="true" style={lamp} className="drape-lamp" />
      <div aria-hidden="true" className="absolute inset-0">
        <motion.div
          ref={scissorsRef}
          style={useDrift({ drift: toLeft, pointer, depth: -26 })}
          className="absolute -left-[16%] top-[61%] z-10 w-[54%] sm:-left-[6%] sm:top-[56%] sm:w-[38%] lg:-left-[3%] lg:top-[3%] lg:w-[27%]"
        >
          <motion.div style={{ x, y, scale, rotate: tilt }} className="relative will-change-transform">
            <motion.div style={{ rotate: turnBack, transformOrigin: SCREW }} className="will-change-transform">
              <CutOut file="scissors-bottom" width={1040} height={1019} />
            </motion.div>
            <motion.div style={{ rotate: turn, transformOrigin: SCREW }} className="absolute inset-0 will-change-transform">
              <CutOut file="scissors-top" width={1040} height={1019} />
            </motion.div>
          </motion.div>
        </motion.div>
        <Instrument
          file="nipper"
          width={760}
          height={399}
          side="left"
          shown={shown}
          delay={0.12}
          drift={toLeftSlow}
          pointer={pointer}
          depth={16}
          className="-left-6 bottom-[5%] hidden w-[27%] lg:block"
        />
        <Instrument
          file="needle-holder"
          width={769}
          height={355}
          side="right"
          shown={shown}
          delay={0.05}
          tilt={-24}
          drift={toRightSlow}
          pointer={pointer}
          depth={20}
          className="-right-[14%] top-[59%] w-[56%] sm:hidden lg:block lg:-right-[6%] lg:top-[4%] lg:w-[29%]"
        />
        <Instrument
          file="bipolar"
          width={702}
          height={395}
          side="right"
          shown={shown}
          delay={0.18}
          drift={toRight}
          pointer={pointer}
          depth={-20}
          className="-right-6 bottom-[3%] w-[52%] sm:w-[40%] lg:bottom-[5%] lg:w-[27%]"
        />
      </div>

      <div className="relative z-10 max-w-[46rem] pt-14 sm:pt-20 lg:-mt-6 lg:pt-0">
        <Rise shown={shown} delay={0.15}>
          <h1 className="font-display text-[clamp(2.6rem,5.6vw,5rem)] font-medium leading-[1.02] tracking-[-0.035em]">
            {HOME_HERO.title}
          </h1>
        </Rise>
        <Rise shown={shown} delay={0.25}>
          <p className="mx-auto mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/90 sm:text-lg">
            {HOME_HERO.text}
          </p>
        </Rise>
        <Rise shown={shown} delay={0.35}>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <NavLink
              to={{ name: 'catalogue' }}
              onNavigate={onNavigate}
              className="btn-light inline-flex h-12 items-center rounded-md bg-white px-7 text-[15px] font-semibold text-[#073566] focus-visible:outline-white"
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
        </Rise>
      </div>
    </section>
  );
}
