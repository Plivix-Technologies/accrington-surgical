import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const EXPO_EASE = [0.16, 1, 0.3, 1] as const;

interface SplitWordTextProps {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'p' | 'span';
}

/** Page heading. Rises into place when you come from another page (see index.css). */
export function SplitWordText({ text, className = '', as: Tag = 'h2' }: SplitWordTextProps) {
  return (
    <Tag className={`page-heading ${className}`}>
      <span>{text}</span>
    </Tag>
  );
}

/** Grid cell. Kept still on purpose: shop and info pages should appear at once. */
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ?? 'h-full'}>{children}</div>;
}

/** Home page only: the heading rises from behind its own baseline, once. */
export function RisingHeading({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.h2
      initial="below"
      whileInView="in"
      viewport={{ once: true, amount: 0.6 }}
      className={`-mb-[0.15em] overflow-hidden pb-[0.15em] ${className}`}
    >
      <motion.span
        variants={{ below: { y: '110%' }, in: { y: 0 } }}
        transition={{ duration: 0.8, ease: EXPO_EASE }}
        className="block"
      >
        {children}
      </motion.span>
    </motion.h2>
  );
}

/** A large photo that is uncovered from one side as it comes into view, once. */
export function UncoverPhoto({
  children,
  from = 'left',
  className = '',
}: {
  children: ReactNode;
  from?: 'left' | 'right';
  className?: string;
}) {
  const still = useReducedMotion();
  return (
    // Watched on the outer box, because a fully covered one never counts as visible
    <motion.div
      initial={still ? false : 'covered'}
      whileInView="open"
      viewport={{ once: true, amount: 0.3 }}
      className={className}
    >
      <motion.div
        variants={{
          covered: { clipPath: from === 'left' ? 'inset(0 100% 0 0 round 8px)' : 'inset(0 0 0 100% round 8px)' },
          open: { clipPath: 'inset(0 0% 0 0% round 8px)' },
        }}
        transition={{ duration: 1, delay: 0.1, ease: EXPO_EASE }}
        className="overflow-hidden"
      >
        <motion.div
          variants={{ covered: { scale: 1.12 }, open: { scale: 1 } }}
          transition={{ duration: 1.3, delay: 0.1, ease: EXPO_EASE }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
