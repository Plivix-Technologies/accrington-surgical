import type { AppView } from '../src/components/Header.tsx';
import { viewToPath } from '../src/lib/seo.ts';
import { getPageMeta, HOME_HERO, type PageData } from '../src/shared/pageMeta.ts';
import { VERIFIED_COMPANY_INFO, VERIFIED_FAQS } from '../src/shared/verifiedCatalogue.ts';

/**
 * First HTML for every public page: head tags plus the page's own text and links.
 * Visitors see it straight away, search engines can read it without running any
 * script, and React replaces it as soon as it starts.
 */

const esc = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const WEB = '/src/assets/images/accrington/web/';
const WRAP = 'mx-auto max-w-[var(--container-max)] px-[var(--gutter)]';
const H2 = 'mt-10 font-display text-2xl font-medium';
const LINK = 'text-[#0B4C8C] underline underline-offset-4';

const NAV: Array<[string, AppView]> = [
  ['Home', { name: 'home' }],
  ['About', { name: 'about' }],
  ['Services', { name: 'services' }],
  ['Product Category', { name: 'catalogue', category: 'general-surgical' }],
  ['Online Shop', { name: 'catalogue' }],
  ['News', { name: 'news' }],
  ['Quality', { name: 'quality' }],
  ["FAQ's", { name: 'faq' }],
  ['Contact', { name: 'contact' }],
];

const a = (view: AppView, text: string, className = LINK) =>
  `<a href="${esc(viewToPath(view))}" class="${className}">${esc(text)}</a>`;
const p = (text: string) =>
  `<p class="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-[#485E75]">${esc(text)}</p>`;
const list = (items: string[]) =>
  `<ul class="mt-4 space-y-2 text-[15px]">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const categoryList = (data: PageData) =>
  list(data.categories.map((c) => a({ name: 'catalogue', category: c.slug }, c.name)));

/** The heading each page shows once React has drawn it. */
const HEADINGS: Partial<Record<AppView['name'], string>> = {
  about: 'Accrington Surgical Instrument Suppliers Ltd',
  services: 'Instruments, procedure packs and sterilisation',
  quality: 'Checked, packed and sterilised in Accrington',
  news: 'News',
  'payment-options': 'Payment options',
  'credit-account': 'Credit account',
  faq: 'Common questions',
  contact: 'Contact us',
  'track-order': 'Track your order',
  account: 'Login',
  checkout: 'Checkout',
};

function renderHeader() {
  return `<header class="bg-white">
<div class="${WRAP} flex h-[112px] items-start lg:h-[72px] lg:items-center"><a href="/" class="flex h-[60px] items-center gap-2.5 lg:h-[72px] lg:gap-3"><img src="${WEB}logo-blue-96.webp" alt="" class="h-10 w-auto lg:h-12" /><span class="whitespace-nowrap leading-[1.15] text-[#0B4C8C]"><span class="block text-[15px] font-semibold tracking-[-0.01em] lg:text-[19px]">Accrington Surgical</span><span class="block text-[11.5px] font-medium lg:text-[13.5px]">Instrument Suppliers Ltd</span></span></a></div>
<div class="hidden bg-[#0B4C8C] text-white lg:block"><nav class="${WRAP} flex h-11 items-center gap-6 text-[14.5px] font-medium xl:gap-8">${NAV.map(([label, view]) => a(view, label, 'whitespace-nowrap text-white/85')).join('')}</nav></div>
</header>`;
}

function renderHome(data: PageData) {
  // Same classes as the hero in HomeView, so nothing jumps when React takes over.
  return `<section class="drape relative flex min-h-[max(680px,calc(100svh-112px))] flex-col items-center overflow-hidden px-[var(--gutter)] text-center text-white sm:min-h-[680px] lg:h-[calc(100svh-116px)] lg:max-h-[860px] lg:min-h-[600px] lg:justify-center">
<div class="drape-cloth"></div>
<div data-hero-text class="relative z-10 max-w-[46rem] pt-14 sm:pt-20 lg:-mt-6 lg:pt-0">
<h1 class="font-display text-[clamp(2.6rem,5.6vw,5rem)] font-medium leading-[1.02] tracking-[-0.035em]">${esc(HOME_HERO.title)}</h1>
<p class="mx-auto mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/90 sm:text-lg">${esc(HOME_HERO.text)}</p>
<div class="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">${a({ name: 'catalogue' }, 'Shop instruments', 'inline-flex h-12 items-center rounded-md bg-white px-7 text-[15px] font-semibold text-[#073566]')}${a({ name: 'contact' }, 'Ask for a quote', 'text-[15px] font-medium text-white underline decoration-white/50 underline-offset-[6px]')}</div>
</div></section>
<div class="${WRAP} py-16 sm:py-24">
<h2 class="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">Shop by category</h2>${categoryList(data)}
<h2 class="${H2}">What we do</h2>${VERIFIED_COMPANY_INFO.coreServices.map((s) => `<h3 class="mt-5 font-semibold">${esc(s.title)}</h3>${p(s.summary)}`).join('')}
</div>`;
}

function renderBody(view: AppView, data: PageData, description: string, found: boolean) {
  if (view.name === 'home') return renderHome(data);

  let heading = HEADINGS[view.name] ?? '';
  let body = p(description);
  if (!found) {
    heading = 'We can’t find that page';
    body = p('It may have moved. Try the online shop, or contact us with the code you need.') + categoryList(data);
  } else if (view.name === 'catalogue') {
    const category = data.categories.find((c) => c.slug === view.category);
    const products = data.products.filter((x) => !category || x.categorySlug === category.slug);
    heading = category?.name ?? 'Online shop';
    body =
      (category ? p(category.description) : '') +
      list(
        products.map(
          (x) => `${a({ name: 'product', slug: x.slug }, x.name)} <span class="text-[#5A6E82]">${esc(x.shortDescription)}</span>`
        )
      ) +
      `<h2 class="${H2}">Shop by category</h2>${categoryList(data)}`;
  } else if (view.name === 'product') {
    const product = data.products.find((x) => x.slug === view.slug)!;
    heading = product.name;
    body =
      `<p class="mt-3 text-sm">${a({ name: 'catalogue' }, 'Online shop')} / ${a({ name: 'catalogue', category: product.categorySlug }, product.categoryName)}</p>` +
      p(product.shortDescription) +
      p(`Code ${product.sku}`) +
      list(product.variants.map((v) => esc(`${v.label}, ${v.sku}`)));
  } else if (view.name === 'services') {
    body += VERIFIED_COMPANY_INFO.coreServices
      .map((s) => `<h2 class="${H2}">${esc(s.title)}</h2>${p(s.summary)}`)
      .join('');
  } else if (view.name === 'faq') {
    body = VERIFIED_FAQS.map((f) => `<h2 class="mt-7 text-lg font-semibold">${esc(f.question)}</h2>${p(f.answer)}`).join('');
  } else if (view.name === 'policy') {
    const policy = data.cmsPages.find((x) => x.slug === view.slug)!;
    heading = policy.title;
    body = policy.contentMarkdown
      .split(/\n+/)
      .map((line) => (line.startsWith('#') ? `<h2 class="${H2}">${esc(line.replace(/^#+\s*/, ''))}</h2>` : p(line.replace(/^-\s*/, ''))))
      .join('');
  } else if (view.name === 'contact') {
    body += p([VERIFIED_COMPANY_INFO.legalName, ...VERIFIED_COMPANY_INFO.addressLines].join(', '));
    body += p(`${VERIFIED_COMPANY_INFO.phoneDisplay}, ${VERIFIED_COMPANY_INFO.email}`);
  }
  return `<div class="${WRAP} min-h-[70vh] py-7 sm:py-10"><h1 class="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-tight">${esc(heading)}</h1>${body}</div>`;
}

export function renderPage(template: string, view: AppView, data: PageData, origin: string) {
  const meta = getPageMeta(view, data, origin);
  const url = `${origin}${meta.found ? meta.canonicalPath : viewToPath(view)}`;
  const image = new URL(meta.imagePath, origin).href;

  const head = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${meta.index ? 'index, follow' : 'noindex, follow'}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<link rel="preload" as="fetch" href="/api/catalogue" crossorigin="anonymous" />`,
    view.name === 'home'
      ? ['top', 'bottom']
          .map((half) => `<link rel="preload" as="image" type="image/webp" href="${WEB}cut-scissors-${half}.webp" />`)
          .join('\n    ')
      : '',
    `<script type="application/ld+json" id="page-jsonld">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');

  const body = `${renderHeader()}<main>${renderBody(view, data, meta.description, meta.found)}</main>`;
  return {
    status: meta.found ? 200 : 404,
    // Replacer functions, so a "$" in product text is never treated as a pattern.
    html: template
      .replace(/<!-- seo:start[\s\S]*?seo:end -->/, () => head)
      .replace('<!-- page -->', () => body),
  };
}

/** One address per page: old aliases and trailing slashes move to the real one for good. */
export function permanentRedirect(path: string, query: string, view: AppView): string | null {
  const clean = path.replace(/\/+$/, '') || '/';
  if (clean === '/home' || clean === '/catalogue' || (clean === '/shop' && /[?&]category=/.test(query))) {
    return viewToPath(view);
  }
  // Collapse leading slashes too, so "//other.site/" can never redirect off this site.
  return path !== clean ? `/${clean.replace(/^\/+/, '')}${query}` : null;
}

export function renderSitemap(data: PageData, origin: string) {
  const views: AppView[] = [
    { name: 'home' },
    { name: 'catalogue' },
    ...data.categories.map((c): AppView => ({ name: 'catalogue', category: c.slug })),
    ...data.products.map((x): AppView => ({ name: 'product', slug: x.slug })),
    { name: 'about' },
    { name: 'services' },
    { name: 'quality' },
    { name: 'news' },
    { name: 'faq' },
    { name: 'contact' },
    { name: 'payment-options' },
    { name: 'credit-account' },
    ...data.cmsPages.map((x): AppView => ({ name: 'policy', slug: x.slug })),
  ];
  const urls = views
    .map((view) => ({ view, meta: getPageMeta(view, data, origin) }))
    .filter(({ meta }) => meta.index)
    .map(({ view, meta }) => {
      const image =
        view.name === 'product'
          ? `<image:image><image:loc>${esc(new URL(meta.imagePath, origin).href)}</image:loc></image:image>`
          : '';
      return `  <url><loc>${esc(origin + meta.canonicalPath)}</loc>${image}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
}
