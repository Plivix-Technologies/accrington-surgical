import type { ReactNode } from 'react';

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
