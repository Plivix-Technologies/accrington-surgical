import type { ReactNode } from 'react';
import { viewToPath } from '../lib/seo.ts';
import type { AppView } from './Header.tsx';

interface NavLinkProps {
  key?: string;
  to: AppView;
  onNavigate: (view: AppView) => void;
  className?: string;
  current?: boolean;
  label?: string;
  onPointerEnter?: () => void;
  /** Part of the search list, which the arrow keys walk through. */
  suggestion?: boolean;
  children: ReactNode;
}

/** Real link (open in new tab, copy address) that navigates inside the app on a plain click. */
export function NavLink({ to, onNavigate, className, current, label, onPointerEnter, suggestion, children }: NavLinkProps) {
  return (
    <a
      href={viewToPath(to)}
      aria-current={current ? 'page' : undefined}
      aria-label={label}
      className={className}
      data-suggestion={suggestion || undefined}
      onPointerEnter={onPointerEnter}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onNavigate(to);
      }}
    >
      {children}
    </a>
  );
}
