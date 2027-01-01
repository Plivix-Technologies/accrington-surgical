import type { ImgHTMLAttributes } from 'react';

const ROOT = '/src/assets/images/accrington/';

/** Original pixel width of each photo that has compressed WebP copies in `web/`. */
const ORIGINAL_WIDTH: Record<string, number> = {
  'bespoke-tray': 1024,
  'bipolar-forceps': 1024,
  'cleanroom-team': 1024,
  'eto-steriliser': 1024,
  'premises-entrance': 1024,
  'premises-sign': 1024,
  'angular-scissors': 255,
  'as-00734': 800,
  'aufricht-curved': 298,
  'aufricht-scissors': 298,
  'dental-fig18': 959,
  'dental-range': 500,
  'hero-instruments': 1024,
  'hero-slider': 1024,
  podiatry: 800,
  'sterile-packs-web': 1024,
  'sterilisation-unit': 1024,
  'surgical-0809': 800,
  'surgical-instrument-a': 800,
  'tray-instruments-2': 1024,
  'tray-instruments-3': 1024,
};

function webpSources(src: string | undefined) {
  if (!src?.startsWith(ROOT)) return null;
  const name = src.slice(ROOT.length).replace(/\.(jpe?g|png)$/i, '');
  const original = ORIGINAL_WIDTH[name];
  if (!original) return null;
  const files = [200, 480, 1024].filter((w, i, all) => i === 0 || all[i - 1] < original);
  // dental-range is 500px wide, so its 480 copy is already full quality.
  const kept = original <= 500 ? files.slice(0, 2) : files;
  return {
    src: `${ROOT}web/${name}-${kept[kept.length - 1]}.webp`,
    srcSet: kept.map((w) => `${ROOT}web/${name}-${w}.webp ${Math.min(w, original)}w`).join(', '),
  };
}

/** How wide the main photo on a product page is drawn. */
export const PAGE_PHOTO_SIZES = '(min-width: 1024px) 50vw, 100vw';

/** Fetches a photo early, at the size it is about to be shown. */
export function preloadPhoto(src: string | null | undefined, sizes: string) {
  const web = webpSources(src ?? undefined);
  if (!web) return;
  const image = new Image();
  image.sizes = sizes;
  image.srcset = web.srcSet;
}

/**
 * Drop-in `<img>` that serves the small WebP copies of our own photos and lets
 * the browser pick the size. Any other URL (e.g. one added in admin) is used as is.
 */
export function Photo({
  src,
  alt,
  sizes = '80px',
  loading = 'lazy',
  ...rest
}: ImgHTMLAttributes<HTMLImageElement>) {
  const web = webpSources(src);
  return (
    <img
      {...rest}
      src={web ? web.src : src}
      srcSet={web?.srcSet}
      sizes={web ? sizes : undefined}
      alt={alt}
      loading={loading}
      decoding={loading === 'eager' ? 'sync' : 'async'}
    />
  );
}
