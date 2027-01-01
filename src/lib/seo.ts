import type { Category, CmsPage, Product } from '../shared/types.ts';
import type { AppView } from '../components/Header.tsx';

const SITE_NAME = 'Accrington Surgical';
const DEFAULT_TITLE = 'Accrington Surgical — UK Surgical Instruments & Procedure Packs';
const DEFAULT_DESC =
  'Buy reusable stainless steel, tungsten carbide, and sterile single-use surgical instruments direct from Accrington Surgical Instrument Suppliers Ltd, Lancashire, UK.';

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
  }
}

export function pathToView(pathname: string, search = ''): AppView {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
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
    const slug = decodeURIComponent(cleaned.slice('/category/'.length));
    return {
      name: 'catalogue',
      category: slug || undefined,
      search: params.get('q') || undefined,
    };
  }
  if (cleaned.startsWith('/product/')) {
    const slug = decodeURIComponent(cleaned.slice('/product/'.length));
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
    const slug = decodeURIComponent(cleaned.slice('/policy/'.length));
    return slug ? { name: 'policy', slug } : { name: 'home' };
  }
  if (cleaned === '/register') return { name: 'account', mode: 'register' };
  if (cleaned === '/account' || cleaned === '/login') {
    return { name: 'account' };
  }
  if (cleaned === '/admin') return { name: 'admin' };

  return { name: 'home' };
}

/** Converts legacy hash URLs (e.g. /#about, /#product/foo) to clean pathname AppView. */
export function legacyHashToView(rawHash: string): AppView | null {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned) return null;
  const [routePart, queryPart] = cleaned.split('?');
  const normalized = routePart.startsWith('/') ? routePart : `/${routePart}`;
  return pathToView(normalized, queryPart || '');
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

function setJsonLd(id: string, data: Record<string, unknown> | null) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function applyPageSeo(
  view: AppView,
  categories: Category[],
  products: Product[],
  cmsPages: CmsPage[]
) {
  let title = DEFAULT_TITLE;
  let description = DEFAULT_DESC;
  let productSchema: Record<string, unknown> | null = null;

  switch (view.name) {
    case 'about':
      title = `About Us — ${SITE_NAME}`;
      description =
        'Learn about Accrington Surgical Instrument Suppliers Ltd in Lancashire, UK — supplying precision reusable and single-use surgical instruments.';
      break;
    case 'services':
      title = `Services — ${SITE_NAME}`;
      description =
        'Surgical instrument supply, cleanroom packing, and dedicated ETO sterilisation handled in-house in Accrington, Lancashire.';
      break;
    case 'quality':
      title = `Quality & Sterilisation — ${SITE_NAME}`;
      description =
        'Inspection, controlled cleanroom assembly, batch traceability, and sterilisation quality standards at Accrington Surgical.';
      break;
    case 'news':
      title = `News & Updates — ${SITE_NAME}`;
      description =
        'Latest updates, bulk discount announcements, and payment options from Accrington Surgical Instrument Suppliers Ltd.';
      break;
    case 'payment-options':
      title = `Payment Options — ${SITE_NAME}`;
      description =
        'Pay online via debit card, credit card, PayPal, Klarna, Clearpay, or trade BACS transfer with Accrington Surgical.';
      break;
    case 'credit-account':
      title = `Credit Account — ${SITE_NAME}`;
      description =
        'Apply for trade credit terms for GP practices, private hospitals, dental surgeries, podiatry clinics, and distributors.';
      break;
    case 'catalogue': {
      if (view.category) {
        const cat = categories.find((c) => c.slug === view.category);
        if (cat) {
          title = `${cat.name} — ${SITE_NAME}`;
          description = cat.description;
        } else {
          title = `Surgical Instrument Categories — ${SITE_NAME}`;
        }
      } else {
        title = `Online Shop — ${SITE_NAME}`;
        description =
          'Browse surgical instruments, tungsten carbide needle holders, scissors, forceps, trays, and sterile packs with bulk discounts.';
      }
      break;
    }
    case 'product': {
      const prod = products.find((p) => p.slug === view.slug);
      if (prod) {
        title = `${prod.name} (${prod.sku}) — ${SITE_NAME}`;
        description = prod.shortDescription;
        const primaryImg = prod.images.find((i) => i.isPrimary)?.url || prod.images[0]?.url;
        const leadVariant = prod.variants[0];
        const priceGbp =
          leadVariant?.priceMinor != null ? (leadVariant.priceMinor / 100).toFixed(2) : undefined;
        productSchema = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: prod.name,
          sku: prod.sku,
          description: prod.shortDescription,
          category: prod.categoryName,
          image: primaryImg ? new URL(primaryImg, window.location.origin).href : undefined,
          brand: {
            '@type': 'Brand',
            name: SITE_NAME,
          },
          ...(priceGbp
            ? {
                offers: {
                  '@type': 'Offer',
                  priceCurrency: 'GBP',
                  price: priceGbp,
                  availability:
                    (leadVariant?.quantityAvailable ?? 0) > 0
                      ? 'https://schema.org/InStock'
                      : 'https://schema.org/PreOrder',
                  url: `${window.location.origin}/product/${encodeURIComponent(prod.slug)}`,
                },
              }
            : {}),
        };
      }
      break;
    }
    case 'faq':
      title = `FAQ's — ${SITE_NAME}`;
      description =
        'Answers on ordering online, UK and international delivery, bulk discounts, returns, and sterilisation at Accrington Surgical.';
      break;
    case 'contact':
      title = `Contact Us — ${SITE_NAME}`;
      description =
        'Contact Accrington Surgical Instrument Suppliers Ltd for product quotations, bulk pricing, part code matching, and export delivery.';
      break;
    case 'track-order':
      title = `Track Your Order — ${SITE_NAME}`;
      description = 'Check dispatch and delivery status for your Accrington Surgical order.';
      break;
    case 'policy': {
      const page = cmsPages.find((p) => p.slug === view.slug);
      title = page ? `${page.title} — ${SITE_NAME}` : `Policies — ${SITE_NAME}`;
      break;
    }
    case 'checkout':
      title = `Checkout — ${SITE_NAME}`;
      break;
    case 'order-confirmed':
      title = `Order Confirmed — ${SITE_NAME}`;
      break;
    case 'account':
      title = `Account — ${SITE_NAME}`;
      break;
    case 'admin':
      title = `Admin Console — ${SITE_NAME}`;
      break;
    default:
      title = DEFAULT_TITLE;
      description = DEFAULT_DESC;
  }

  const isPrivateRoute =
    view.name === 'admin' ||
    view.name === 'checkout' ||
    view.name === 'order-confirmed' ||
    view.name === 'checkout-result' ||
    view.name === 'account';

  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
  document.title = title;
  setMetaTag('meta[name="description"]', 'name', 'description', description);
  setMetaTag('meta[name="robots"]', 'name', 'robots', isPrivateRoute ? 'noindex, nofollow' : 'index, follow');
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  setCanonical(canonicalUrl);
  setJsonLd('accrington-product-jsonld', productSchema);
}
