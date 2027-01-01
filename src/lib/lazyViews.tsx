import { lazy, useState, type ComponentType } from 'react';
import type { AppView } from '../components/Header.tsx';

/**
 * Code-split page that can be downloaded ahead of time. Once its code is here it
 * renders at once, without the loading placeholder a plain lazy() shows first.
 */
function splitView<P extends object>(load: () => Promise<ComponentType<P>>) {
  let ready: ComponentType<P> | null = null;
  let pending: Promise<unknown> | null = null;
  const preload = () => {
    pending ??= load().then(
      (component) => {
        ready = component;
      },
      (error) => {
        pending = null; // allow another try after a network failure
        throw error;
      }
    );
    return pending;
  };
  const Lazy = lazy(async () => {
    await preload();
    return { default: ready! };
  }) as unknown as ComponentType<P>;

  function View(props: P) {
    // Chosen once per mount, so a page never remounts (and loses its state) midway.
    const [Component] = useState<ComponentType<P>>(() => ready ?? Lazy);
    return <Component {...props} />;
  }
  return { View, preload, isReady: () => ready !== null };
}

const catalogue = splitView(() => import('../components/CatalogueView.tsx').then((m) => m.CatalogueView));
const product = splitView(() => import('../components/ProductDetailView.tsx').then((m) => m.ProductDetailView));
const checkout = splitView(() => import('../components/CheckoutView.tsx').then((m) => m.CheckoutView));
const contact = splitView(() => import('../components/ContactEnquiryView.tsx').then((m) => m.ContactEnquiryView));
const faq = splitView(() => import('../components/FaqView.tsx').then((m) => m.FaqView));
const policy = splitView(() => import('../components/PolicyView.tsx').then((m) => m.PolicyView));
const account = splitView(() => import('../components/AccountView.tsx').then((m) => m.AccountView));
const admin = splitView(() => import('../components/AdminView.tsx').then((m) => m.AdminView));
const tracking = splitView(() => import('../components/OrderTrackingView.tsx').then((m) => m.OrderTrackingView));
const info = splitView(() => import('../components/InfoPagesView.tsx').then((m) => m.InfoPagesView));

export const CatalogueView = catalogue.View;
export const ProductDetailView = product.View;
export const CheckoutView = checkout.View;
export const ContactEnquiryView = contact.View;
export const FaqView = faq.View;
export const PolicyView = policy.View;
export const AccountView = account.View;
export const AdminView = admin.View;
export const OrderTrackingView = tracking.View;
export const InfoPagesView = info.View;

const BY_PAGE: Partial<Record<AppView['name'], { preload: () => Promise<unknown>; isReady: () => boolean }>> = {
  catalogue,
  product,
  checkout,
  contact,
  faq,
  policy,
  account,
  admin,
  'track-order': tracking,
  about: info,
  services: info,
  quality: info,
  news: info,
  'payment-options': info,
  'credit-account': info,
};

export const isViewReady = (name: AppView['name']) => BY_PAGE[name]?.isReady() ?? true;
export const preloadView = (name: AppView['name']) => BY_PAGE[name]?.preload() ?? Promise.resolve();

/** Fetch the pages visitors go to most once the first page has settled. */
export function preloadCommonViews() {
  const run = () => {
    for (const view of [catalogue, product, info, contact]) view.preload().catch(() => undefined);
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1200);
}
