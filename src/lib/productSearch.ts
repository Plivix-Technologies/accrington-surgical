import type { Product } from '../shared/types.ts';

/** Everyday words people type for instruments the shop lists under another name. */
const SAME_AS: Record<string, string> = {
  tweezer: 'forceps',
  tweezers: 'forceps',
  clipper: 'nipper',
  clippers: 'nipper',
  cutter: 'nipper',
  nails: 'nail',
  foot: 'podiatry',
  feet: 'podiatry',
  eye: 'ophthalmic',
  nose: 'nasal',
  tooth: 'dental',
  teeth: 'dental',
  kit: 'pack',
  kits: 'pack',
  cautery: 'bipolar',
  diathermy: 'bipolar',
  autoclave: 'sterilisation',
  sterilization: 'sterilisation',
};

const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const joined = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Number of letters that differ, or `limit + 1` once it is clear there are too many. */
function typos(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    if (Math.min(...next) > limit) return limit + 1;
    row = next;
  }
  return row[b.length];
}

/** How well one typed word fits a text: 3 starts a word, 2 inside one, 1 a spelling slip, 0 no. */
function fit(typed: string, text: string, words: string[]) {
  if (words.some((w) => w.startsWith(typed))) return 3;
  if (typed.length >= 2 && text.includes(typed)) return 2;
  const limit = typed.length >= 7 ? 2 : typed.length >= 4 ? 1 : 0;
  if (!limit) return 0;
  // Compared with the start of longer words too, so "sissor" still finds "scissors"
  return words.some(
    (w) =>
      w.length >= 4 &&
      (typos(typed, w, limit) <= limit || typos(typed, w.slice(0, typed.length + 1), limit) <= limit)
  )
    ? 1
    : 0;
}

/** Products that fit every typed word, best first. */
export function searchProducts(products: Product[], query: string): Product[] {
  const typedWords = wordsOf(query);
  if (typedWords.length === 0) return [];
  const code = joined(query);

  return products
    .map((product) => {
      const codes = [product.sku, ...product.variants.map((v) => v.sku)].map(joined);
      if (code.length >= 3 && codes.some((c) => c.includes(code))) return { product, score: 100 };
      const fields: [string, number][] = [
        [product.name, 10],
        [product.categoryName, 5],
        [`${product.sku} ${product.variants.map((v) => `${v.sku} ${v.label}`).join(' ')}`, 4],
        [`${product.shortDescription} ${Object.values(product.specs).join(' ')}`, 1],
      ];
      const split = fields.map(([text, weight]) => ({ text: text.toLowerCase(), words: wordsOf(text), weight }));
      let score = 0;
      for (const typed of typedWords) {
        const tries = SAME_AS[typed] ? [typed, SAME_AS[typed]] : [typed];
        // One letter only counts at the start of a name, or everything would match
        const places = typed.length === 1 ? split.slice(0, 2) : split;
        const best = Math.max(...places.flatMap((f) => tries.map((t) => fit(t, f.text, f.words) * f.weight)));
        if (best === 0) return { product, score: 0 };
        score += best;
      }
      return { product, score };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.product);
}
