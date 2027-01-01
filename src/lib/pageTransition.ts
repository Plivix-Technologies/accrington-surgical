import { flushSync } from 'react-dom';
import type { AppView } from '../components/Header.tsx';

/**
 * Page changes use the browser's own View Transitions, in two kinds:
 * - "cut": a slanted edge crosses the screen with a strip of blue drape behind
 *   it, uncovering the next page. For moving between parts of the site.
 * - "slide": a short, quiet slide. For opening a product (its photo travels
 *   from the card to the page), and login or checkout.
 * Browsers without it, and people who prefer less motion, get an instant change.
 */
const PHOTO = 'product-photo';
const QUIET = new Set<AppView['name']>(['account', 'checkout', 'admin']);
const slugOf = (view: AppView) => (view.name === 'product' ? view.slug : null);

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScreen(selector: string): HTMLElement | null {
  return (
    Array.from(document.querySelectorAll<HTMLElement>(selector)).find((el) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.bottom > 80 && box.top < window.innerHeight;
    }) ?? null
  );
}

const cardPhoto = (slug: string) => onScreen(`[data-card-photo="${CSS.escape(slug)}"]`);
const pagePhoto = () => onScreen('[data-page-photo]');

interface TransitionOptions {
  from: AppView;
  to: AppView;
  direction: 'forward' | 'back';
  /** Must change the page; it runs inside flushSync. */
  update: () => void;
  /** Runs after the new page is in the document, e.g. to set the scroll position. */
  afterUpdate: () => void;
}

export function changePage({ from, to, direction, update, afterUpdate }: TransitionOptions) {
  const apply = () => {
    flushSync(update);
    afterUpdate();
  };
  // Inside the shop the products themselves move to their new places
  const withinShop = from.name === 'catalogue' && to.name === 'catalogue';
  if (withinShop || !document.startViewTransition || prefersReducedMotion() || document.hidden) {
    apply();
    return;
  }

  const toSlug = slugOf(to);
  const fromSlug = slugOf(from);
  const named: HTMLElement[] = [];
  const name = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.viewTransitionName = PHOTO;
    named.push(el);
  };
  const clear = () => {
    for (const el of named.splice(0)) el.style.viewTransitionName = '';
  };

  const start = toSlug ? cardPhoto(toSlug) : fromSlug ? pagePhoto() : null;
  name(start);
  const quiet = Boolean(start) || from.name === to.name || QUIET.has(from.name) || QUIET.has(to.name);
  document.documentElement.dataset.nav = direction;

  const transition = document.startViewTransition(() => {
    clear();
    // Set here, after the old page is captured, so its heading does not replay
    document.documentElement.dataset.change = quiet ? 'slide' : 'cut';
    apply();
    if (start) name(toSlug ? pagePhoto() : fromSlug ? cardPhoto(fromSlug) : null);
  });
  // A newer click can cut a transition short; that is fine.
  transition.ready.catch(() => undefined);
  transition.finished.catch(() => undefined).finally(clear);
}

/** Sends a copy of the product photo from its card to the cart button. */
export function flyToCart(slug: string) {
  if (prefersReducedMotion()) return;
  const photo = cardPhoto(slug)?.querySelector('img');
  const cart = onScreenCart();
  if (!photo || !cart) return;
  const a = photo.getBoundingClientRect();
  const b = cart.getBoundingClientRect();
  const copy = photo.cloneNode() as HTMLImageElement;
  copy.alt = '';
  copy.setAttribute('aria-hidden', 'true');
  copy.className = '';
  Object.assign(copy.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    objectFit: 'contain',
    mixBlendMode: 'multiply',
    pointerEvents: 'none',
    zIndex: '60',
  });
  document.body.appendChild(copy);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  copy
    .animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.8}px) scale(0.42)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.06)`, opacity: 0.4 },
      ],
      { duration: 620, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
    )
    .finished.catch(() => undefined)
    .finally(() => copy.remove());
}

const onScreenCart = () => document.querySelector<HTMLElement>('[data-cart-button]');
