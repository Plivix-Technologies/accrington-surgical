import type { ReactNode } from 'react';
import { motion } from 'motion/react';

export const EXPO_EASE = [0.16, 1, 0.3, 1] as const;

interface SplitWordTextProps {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'p' | 'span';
}

/** Page heading. */
export function SplitWordText({ text, className = '', as: Tag = 'h2' }: SplitWordTextProps) {
  return <Tag className={className}>{text}</Tag>;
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
