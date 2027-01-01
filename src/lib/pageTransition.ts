import { flushSync } from 'react-dom';
import type { AppView } from '../components/Header.tsx';

/**
 * Page changes come in two kinds:
 * - "cut": a slanted sheet of blue drape slides across. The page changes while
 *   it is covered, so the work of building it is never seen as a stutter. For
 *   moving between parts of the site.
 * - "slide": a short, quiet slide. For opening a product (its photo travels
 *   from the card to the page), and login or checkout. Uses View Transitions.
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

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));
const CUT_SLANT = 'skewX(-12deg)';
/** Finishes the page change that is waiting for its sheet, if there is one. */
let finishCut: (() => void) | null = null;

async function cutTo(direction: 'forward' | 'back', apply: () => void) {
  const sheet = document.createElement('div');
  sheet.className = 'cut-sheet';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sheet);
  let applied = false;
  const change = () => {
    if (applied) return;
    applied = true;
    if (finishCut === change) finishCut = null;
    apply();
  };
  finishCut = change;

  const side = direction === 'back' ? -1 : 1;
  const at = (x: number) => ({ transform: `translate3d(${x * side}%, 0, 0) ${CUT_SLANT}` });
  try {
    const cover = sheet.animate([at(100), at(0)], {
      duration: 280,
      easing: 'cubic-bezier(0.5, 0, 0.8, 0.55)',
      fill: 'forwards',
    });
    // A tab sent to the background stops animating; the page must still change
    await Promise.race([cover.finished, new Promise((done) => setTimeout(done, 700))]);
    change();
    await nextFrame();
    await nextFrame();
    await sheet.animate([at(0), at(-100)], {
      duration: 460,
      easing: 'cubic-bezier(0.2, 0.45, 0.25, 1)',
      fill: 'forwards',
    }).finished;
  } finally {
    change();
    sheet.remove();
  }
}

export function changePage({ from, to, direction, update, afterUpdate }: TransitionOptions) {
  const apply = () => {
    flushSync(update);
    afterUpdate();
  };
  // Inside the shop the products themselves move to their new places
  const withinShop = from.name === 'catalogue' && to.name === 'catalogue';
  finishCut?.();
  if (withinShop || prefersReducedMotion() || document.hidden) {
    apply();
    return;
  }

  const root = document.documentElement;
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
  const quiet = Boolean(start) || from.name === to.name || QUIET.has(from.name) || QUIET.has(to.name);
  if (!quiet) {
    cutTo(direction, () => {
      root.dataset.change = 'cut';
      apply();
    }).catch(() => undefined);
    return;
  }
  if (!document.startViewTransition) {
    apply();
    return;
  }
  name(start);
  root.dataset.nav = direction;

  const transition = document.startViewTransition(() => {
    clear();
    // Set here, after the old page is captured, so its heading does not replay
    root.dataset.change = 'slide';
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
