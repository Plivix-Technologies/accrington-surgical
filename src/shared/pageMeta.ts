import type { AppView } from '../components/Header.tsx';
import type { Category, CmsPage, Product } from './types.ts';
import { VERIFIED_COMPANY_INFO, VERIFIED_FAQS } from './verifiedCatalogue.ts';

/**
 * Title, description and structured data for every page. The server writes them
 * into the HTML and the browser updates them while moving between pages, so both
 * always say the same thing.
 */
const SITE = VERIFIED_COMPANY_INFO.tradingName;

export const HOME_HERO = {
  title: 'Surgical instruments for every procedure',
  text: 'Reusable and single-use instruments for GP practices, clinics, dentists and podiatrists, sent from our warehouse in Accrington.',
};

export interface PageData {
  categories: Category[];
  products: Product[];
  cmsPages: CmsPage[];
}

export interface PageMeta {
  title: string;
  description: string;
  /** False for private, empty or draft pages that search engines should skip. */
  index: boolean;
  found: boolean;
  canonicalPath: string;
  imagePath: string;
  jsonLd: Record<string, unknown>;
}

const PAGES: Partial<Record<AppView['name'], { path: string; name: string; title: string; description: string }>> = {
  about: {
    path: '/about',
    name: 'About us',
    title: 'About Us, Surgical Instrument Suppliers in Lancashire',
    description:
      'Accrington Surgical Instrument Suppliers Ltd supplies reusable and single-use surgical instruments to clinics and practices from Accrington, Lancashire.',
  },
  services: {
    path: '/services',
    name: 'Services',
    title: 'Procedure Packs & ETO Sterilisation Services',
    description:
      'Surgical instrument supply, custom procedure packs from our own cleanroom and ethylene oxide (ETO) sterilisation, all in Accrington, Lancashire.',
  },
  quality: {
    path: '/quality',
    name: 'Quality',
    title: 'Quality & Sterilisation',
    description:
      'How Accrington Surgical inspects instruments, packs them in a controlled cleanroom and keeps every sterile batch traceable.',
  },
  news: {
    path: '/news',
    name: 'News',
    title: 'News & Updates',
    description: 'Online shop news, bulk discounts and payment options from Accrington Surgical.',
  },
  'payment-options': {
    path: '/payment-options',
    name: 'Payment options',
    title: 'Payment Options',
    description:
      'Pay for surgical instruments by card, PayPal, Klarna, Clearpay or bank transfer with Accrington Surgical.',
  },
  'credit-account': {
    path: '/credit-account',
    name: 'Credit account',
    title: 'Trade Credit Account',
    description:
      'Apply for a trade credit account for your GP practice, private hospital, dental surgery or podiatry clinic.',
  },
  faq: {
    path: '/faq',
    name: "FAQ's",
    title: "FAQ's on Orders, Delivery & Sterilisation",
    description:
      'Answers on product codes, UK and international delivery, procedure packs, ETO sterilisation and secure payment.',
  },
  contact: {
    path: '/contact',
    name: 'Contact us',
    title: 'Contact Us for Quotes & Code Matching',
    description:
      'Contact Accrington Surgical for a quote, bulk pricing or help matching an instrument code. Call +44 (0) 1254 395 151 or send an enquiry.',
  },
  'track-order': {
    path: '/track-order',
    name: 'Track order',
    title: 'Track Your Order',
    description: 'Check the dispatch and delivery status of your Accrington Surgical order.',
  },
};

const PRIVATE_TITLES: Partial<Record<AppView['name'], string>> = {
  checkout: 'Checkout',
  'order-confirmed': 'Order Confirmed',
  'checkout-result': 'Payment Status',
  account: 'Login or Register',
  admin: 'Admin Console',
  'not-found': 'Page Not Found',
};

export function getPageMeta(
  view: AppView,
  { categories, products, cmsPages }: PageData,
  origin: string
): PageMeta {
  const organisation = {
    '@type': 'Organization',
    '@id': `${origin}/#organisation`,
    name: VERIFIED_COMPANY_INFO.legalName,
    alternateName: SITE,
    url: `${origin}/`,
    logo: `${origin}/icon-192.png`,
    telephone: VERIFIED_COMPANY_INFO.phoneHref.replace('tel:', ''),
    email: VERIFIED_COMPANY_INFO.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Unit 6a Petre Court, Petre Road, Clayton Business Park, Clayton-le-Moors',
      addressLocality: 'Accrington',
      addressRegion: 'Lancashire',
      postalCode: 'BB5 5JB',
      addressCountry: 'GB',
    },
  };
  const graph: Record<string, unknown>[] = [organisation];
  const trail = (...steps: Array<[string, string]>) =>
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [['Home', '/'] as [string, string], ...steps].map(([name, path], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        item: `${origin}${path}`,
      })),
    });

  const meta: PageMeta = {
    title: `Surgical Instruments & Procedure Packs UK | ${SITE}`,
    description:
      'Reusable and single-use surgical instruments and sterile procedure packs for GP practices, clinics, dentists and podiatrists, sent from Accrington, Lancashire.',
    index: true,
    found: true,
    canonicalPath: '/',
    imagePath: '/og-image.jpg',
    jsonLd: { '@context': 'https://schema.org', '@graph': graph },
  };
  const missing = (title: string) => {
    meta.title = `${title} | ${SITE}`;
    meta.index = false;
    meta.found = false;
  };

  if (view.name === 'home') {
    graph.push({
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: SITE,
      url: `${origin}/`,
      publisher: { '@id': organisation['@id'] },
    });
    return meta;
  }

  const page = PAGES[view.name];
  if (page) {
    meta.title = `${page.title} | ${SITE}`;
    meta.description = page.description;
    meta.canonicalPath = page.path;
    trail([page.name, page.path]);
    if (view.name === 'faq') {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: VERIFIED_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      });
    }
    return meta;
  }

  if (view.name === 'catalogue') {
    const category = categories.find((c) => c.slug === view.category);
    if (view.category && !category) {
      missing('Category Not Found');
      return meta;
    }
    meta.canonicalPath = category ? `/category/${encodeURIComponent(category.slug)}` : '/shop';
    meta.title = category
      ? `${category.name} | ${SITE}`
      : `Buy Surgical Instruments Online | ${SITE}`;
    meta.description = category
      ? category.description
      : 'Shop scissors, forceps, needle holders, sterilisation trays and sterile procedure packs online, with bulk discounts from 3 items.';
    // Search result pages are endless near-copies of the shop page.
    meta.index = !view.search?.trim();
    if (category) trail(['Online shop', '/shop'], [category.name, meta.canonicalPath]);
    else trail(['Online shop', '/shop']);
    const listed = products.filter((p) => !category || p.categorySlug === category.slug);
    graph.push({
      '@type': 'ItemList',
      itemListElement: listed.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.name,
        url: `${origin}/product/${encodeURIComponent(p.slug)}`,
      })),
    });
    return meta;
  }

  if (view.name === 'product') {
    const product = products.find((p) => p.slug === view.slug);
    if (!product) {
      missing('Product Not Found');
      return meta;
    }
    const image = (product.images.find((i) => i.isPrimary) || product.images[0])?.url;
    meta.canonicalPath = `/product/${encodeURIComponent(product.slug)}`;
    meta.title = `${product.name}${product.name.includes(product.sku) ? '' : ` (${product.sku})`} | ${SITE}`;
    meta.description = product.shortDescription;
    if (image) meta.imagePath = image;
    trail(
      ['Online shop', '/shop'],
      [product.categoryName, `/category/${encodeURIComponent(product.categorySlug)}`],
      [product.name, meta.canonicalPath]
    );
    // No price here: visitors only see prices once they have an account.
    graph.push({
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.shortDescription,
      category: product.categoryName,
      url: `${origin}${meta.canonicalPath}`,
      ...(image ? { image: new URL(image, origin).href } : {}),
      brand: { '@type': 'Brand', name: SITE },
    });
    return meta;
  }

  if (view.name === 'policy') {
    const policy = cmsPages.find((p) => p.slug === view.slug);
    if (!policy) {
      missing('Policy Not Found');
      return meta;
    }
    meta.canonicalPath = `/policy/${encodeURIComponent(policy.slug)}`;
    meta.title = `${policy.title} | ${SITE}`;
    meta.description = `${policy.title} for orders from ${VERIFIED_COMPANY_INFO.legalName}.`;
    // Drafts stay out of search results until the business signs them off.
    meta.index = policy.approvalStatus === 'approved_by_business';
    trail([policy.title, meta.canonicalPath]);
    return meta;
  }

  meta.title = `${PRIVATE_TITLES[view.name] ?? SITE} | ${SITE}`;
  meta.index = false;
  meta.found = view.name !== 'not-found';
  return meta;
}
