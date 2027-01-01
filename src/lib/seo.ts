import type { AppView } from '../components/Header.tsx';
import { getPageMeta, type PageData } from '../shared/pageMeta.ts';

export function viewToPath(view: AppView): string {
  switch (view.name) {
    case 'home':
      return '/';
    case 'about':
      return '/about';
    case 'services':
      return '/services';
    case 'quality':
      return '/quality';
    case 'news':
      return '/news';
    case 'payment-options':
      return '/payment-options';
    case 'credit-account':
      return '/credit-account';
    case 'catalogue': {
      const qs = new URLSearchParams();
      if (view.search && view.search.trim()) qs.set('q', view.search.trim());
      const q = qs.toString();
      if (view.category) {
        return q
          ? `/category/${encodeURIComponent(view.category)}?${q}`
          : `/category/${encodeURIComponent(view.category)}`;
      }
      return q ? `/shop?${q}` : '/shop';
    }
    case 'product':
      return `/product/${encodeURIComponent(view.slug)}`;
    case 'checkout':
      return '/checkout';
    case 'order-confirmed':
      return '/order-confirmed';
    case 'checkout-result': {
      const qs = new URLSearchParams();
      if (view.status) qs.set('status', view.status);
      if (view.orderNumber) qs.set('order', view.orderNumber);
      const q = qs.toString();
      return q ? `/checkout-result?${q}` : '/checkout-result';
    }
    case 'track-order':
      return '/track-order';
    case 'contact':
      return view.prefillProduct
        ? `/contact?product=${encodeURIComponent(view.prefillProduct)}`
        : '/contact';
    case 'faq':
      return '/faq';
    case 'policy':
      return `/policy/${encodeURIComponent(view.slug)}`;
    case 'account':
      return view.mode === 'register' ? '/register' : '/account';
    case 'admin':
      return '/admin';
    case 'not-found':
      return view.path;
  }
}

export function pathToView(pathname: string, search = ''): AppView {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  const decode = (part: string) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  };
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  if (cleaned === '/' || cleaned === '/home') return { name: 'home' };
  if (cleaned === '/about') return { name: 'about' };
  if (cleaned === '/services') return { name: 'services' };
  if (cleaned === '/quality') return { name: 'quality' };
  if (cleaned === '/news') return { name: 'news' };
  if (cleaned === '/payment-options') return { name: 'payment-options' };
  if (cleaned === '/credit-account') return { name: 'credit-account' };
  if (cleaned === '/shop' || cleaned === '/catalogue') {
    return {
      name: 'catalogue',
      category: params.get('category') || undefined,
      search: params.get('q') || undefined,
    };
  }
  if (cleaned.startsWith('/category/')) {
    const slug = decode(cleaned.slice('/category/'.length));
    return {
      name: 'catalogue',
      category: slug || undefined,
      search: params.get('q') || undefined,
    };
  }
  if (cleaned.startsWith('/product/')) {
    const slug = decode(cleaned.slice('/product/'.length));
    return slug ? { name: 'product', slug } : { name: 'catalogue' };
  }
  if (cleaned === '/checkout') return { name: 'checkout' };
  if (cleaned === '/order-confirmed') return { name: 'order-confirmed' };
  if (cleaned === '/checkout-result') {
    return {
      name: 'checkout-result',
      status: params.get('status') || undefined,
      orderNumber: params.get('order') || undefined,
    };
  }
  if (cleaned === '/track-order') return { name: 'track-order' };
  if (cleaned === '/contact') {
    return {
      name: 'contact',
      prefillProduct: params.get('product') || undefined,
    };
  }
  if (cleaned === '/faq') return { name: 'faq' };
  if (cleaned.startsWith('/policy/')) {
    const slug = decode(cleaned.slice('/policy/'.length));
    return slug ? { name: 'policy', slug } : { name: 'home' };
  }
  if (cleaned === '/register') return { name: 'account', mode: 'register' };
  if (cleaned === '/account' || cleaned === '/login') {
    return { name: 'account' };
  }
  if (cleaned === '/admin') return { name: 'admin' };

  return { name: 'not-found', path: cleaned };
}

/** Converts legacy hash URLs (e.g. /#about, /#product/foo) to clean pathname AppView. */
export function legacyHashToView(rawHash: string): AppView | null {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned) return null;
  const [routePart, queryPart] = cleaned.split('?');
  const normalized = routePart.startsWith('/') ? routePart : `/${routePart}`;
  const view = pathToView(normalized, queryPart || '');
  // A plain in-page anchor is not an old page address.
  return view.name === 'not-found' ? null : view;
}

function setMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyPageSeo(view: AppView, data: PageData) {
  const origin = window.location.origin;
  const meta = getPageMeta(view, data, origin);
  const canonicalUrl = `${origin}${meta.found ? meta.canonicalPath : window.location.pathname}`;

  document.title = meta.title;
  setMetaTag('meta[name="description"]', 'name', 'description', meta.description);
  setMetaTag('meta[name="robots"]', 'name', 'robots', meta.index ? 'index, follow' : 'noindex, follow');
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', new URL(meta.imagePath, origin).href);
  setCanonical(canonicalUrl);

  let script = document.getElementById('page-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'page-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(meta.jsonLd);
}
