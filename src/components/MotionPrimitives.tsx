import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export const BOUTIQUE_EASE = [0.22, 1, 0.36, 1] as const;
export const EXPO_EASE = [0.16, 1, 0.3, 1] as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Calm editorial fade & rise reveal using compositor-only transform/opacity.
 */
export function Reveal({ children, className, delay = 0, y = 26 }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.72, delay, ease: EXPO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface CurtainRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left';
}

/**
 * Dramatic editorial curtain unveil using clip-path + gentle scale settle.
 */
export function CurtainReveal({
  children,
  className,
  delay = 0,
  direction = 'up',
}: CurtainRevealProps) {
  const initialClip =
    direction === 'left' ? 'inset(0% 100% 0% 0%)' : 'inset(100% 0% 0% 0%)';
  return (
    <motion.div
      initial={{ clipPath: initialClip, opacity: 0.4, scale: 1.05 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.88, delay, ease: EXPO_EASE }}
      className={`clip-frame ${className || ''}`}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  index: number;
  className?: string;
}

/**
 * Staggered card entrance with smooth expo settle.
 */
export function StaggerItem({ children, index, className }: StaggerItemProps) {
  const cappedDelay = Math.min(index, 7) * 0.07;
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.66, delay: cappedDelay, ease: EXPO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface TiltSpotlightCardProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

/**
 * Subtle mouse-tracking 3D perspective tilt with soft radial specular sheen.
 */
export function TiltSpotlightCard({
  children,
  className = '',
  maxTiltDeg = 3.5,
}: TiltSpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * maxTiltDeg * 2,
      ry: (px - 0.5) * maxTiltDeg * 2,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ perspective: '1100px' }}
      className={`relative ${className}`}
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.01 : 1})`,
          transition: tilt.active
            ? 'transform 120ms ease-out'
            : 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1)',
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full will-change-transform"
      >
        {children}
        <div
          aria-hidden="true"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.2), transparent 62%)`,
          }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        />
      </div>
    </div>
  );
}

/**
 * Slim Accrington Royal Blue -> Ice Cobalt scroll progress bar pinned at top edge.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const smoothScaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: smoothScaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#0A6AB8] via-[#9ED0FF] to-[#0A6AB8] z-50 pointer-events-none"
    />
  );
}

interface SplitWordTextProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: 'h1' | 'h2' | 'p' | 'span';
  inView?: boolean;
}

/**
 * Word-by-word masked baseline slide-up text transition.
 */
export function SplitWordText({
  text,
  className = '',
  delay = 0,
  stagger = 0.045,
  as = 'h2',
  inView = false,
}: SplitWordTextProps) {
  const words = text.split(' ');
  const Tag = as;

  return (
    <Tag aria-label={text} className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="inline-block overflow-hidden align-bottom mr-[0.24em] last:mr-0 pb-[0.1em] -mb-[0.1em]"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '112%', opacity: 0.01 }}
            {...(inView
              ? {
                  whileInView: { y: '0%', opacity: 1 },
                  viewport: { once: true, amount: 0.2 },
                }
              : {
                  animate: { y: '0%', opacity: 1 },
                  exit: { y: '-110%', opacity: 0 },
                })}
            transition={{
              duration: 0.72,
              delay: delay + Math.min(idx, 12) * stagger,
              ease: EXPO_EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

interface RotatingPhraseProps {
  phrases: string[];
  activeIndex: number;
  className?: string;
}

/**
 * Vertical masked text flip transition for cycling audiences or highlights.
 */
export function RotatingPhrase({ phrases, activeIndex, className = '' }: RotatingPhraseProps) {
  const current = phrases[activeIndex % phrases.length] || phrases[0];
  return (
    <span className={`relative inline-grid overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={current}
          initial={{ y: '108%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-108%', opacity: 0 }}
          transition={{ duration: 0.44, ease: EXPO_EASE }}
          className="col-start-1 row-start-1 whitespace-nowrap will-change-transform"
        >
          {current}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Dual diagonal arrow-swap micro-icon (Grove & Kiln hover signature).
 */
export function ArrowSwap({ className = '' }: { className?: string }) {
  return (
    <span className={`arrow-swap ${className}`} aria-hidden="true">
      <ArrowUpRight strokeWidth={1.8} />
      <ArrowUpRight strokeWidth={1.8} />
    </span>
  );
}

interface ScrollClipFrameProps {
  imageUrl: string;
  imageAlt: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Signature scroll-linked expanding clip-path showcase frame: gently expands
 * from a soft inset rounded frame to a wide architectural aperture as it scrolls.
 */
export function ScrollClipFrame({
  imageUrl,
  imageAlt,
  className = '',
  children,
}: ScrollClipFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const clipPath = useTransform(
    smooth,
    [0.05, 0.42],
    ['inset(8% 8% 8% 8% round 22px)', 'inset(0% 0% 0% 0% round 14px)']
  );
  const imgScale = useTransform(smooth, [0, 0.6], [1.14, 1.0]);
  const imgY = useTransform(smooth, [0, 1], ['-4%', '4%']);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div
        style={{ clipPath }}
        className="clip-frame relative w-full h-full bg-[#084078] shadow-[0_32px_70px_-28px_rgba(9,34,59,0.42)]"
      >
        <motion.img
          src={imageUrl}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          style={{ scale: imgScale, y: imgY }}
          className="w-full h-full object-cover will-change-transform"
          loading="lazy"
        />
        {children}
      </motion.div>
    </div>
  );
}
