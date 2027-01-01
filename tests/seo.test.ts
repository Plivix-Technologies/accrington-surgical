/** Checks the HTML that search engines receive. Needs a build first: `npm run build`. */
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';

process.env.NODE_ENV = 'production';
process.env.ACCRINGTON_DISABLE_DISK_STATE = 'true';
delete process.env.APP_URL;
const { createApp } = await import('../server.ts');
const server = (await createApp()).listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const get = async (path: string) => {
  const res = await fetch(base + path, { redirect: 'manual' });
  return { status: res.status, location: res.headers.get('location'), html: await res.text() };
};
const pick = (html: string, re: RegExp) => html.match(re)?.[1];

try {
  const sitemap = (await get('/sitemap.xml')).html;
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(base, ''));
  assert.ok(paths.length > 25, 'sitemap lists the shop');

  const titles = new Map<string, string>();
  await Promise.all(
    paths.map(async (path) => {
      const { status, html } = await get(path);
      assert.equal(status, 200, path);
      assert.equal(pick(html, /rel="canonical" href="([^"]+)"/), base + path, `${path} canonical`);
      assert.match(html, /name="robots" content="index, follow"/, `${path} indexable`);
      assert.equal(html.match(/<h1/g)?.length, 1, `${path} has one h1`);
      assert.equal(html.match(/name="description"/g)?.length, 1, `${path} has one description`);
      const title = pick(html, /<title>([^<]+)/)!;
      assert.ok(!titles.has(title), `${path} shares its title with ${titles.get(title)}`);
      titles.set(title, path);
      const graph = JSON.parse(pick(html, /id="page-jsonld">([^<]+)</)!)['@graph'];
      assert.equal(graph[0]['@type'], 'Organization');
      assert.ok(!/£\d|"price"/.test(html), `${path} must not show prices before login`);
    })
  );
  console.log(`PASS ${paths.length} public pages have their own title, canonical, heading and no prices.`);

  for (const path of ['/nothing-here', '/product/nope', '/category/nope', '/policy/nope', '/product/%E0%A4%A']) {
    const { status, html } = await get(path);
    if (path.includes('%E0')) assert.ok(status === 400 || status === 404, path);
    else {
      assert.equal(status, 404, path);
      assert.match(html, /noindex/, path);
    }
  }
  for (const path of ['/account', '/checkout', '/admin', '/shop?q=scissors', '/policy/privacy']) {
    assert.match((await get(path)).html, /noindex/, path);
  }
  for (const [from, to] of [
    ['/home', '/'],
    ['/shop?category=dental', '/category/dental'],
    ['/about/', '/about'],
    ['//evil.example/', '/evil.example'],
  ]) {
    const res = await get(from);
    assert.deepEqual([res.status, res.location], [301, to], from);
  }
  assert.ok(!/aistudio/.test((await get('/')).html));
  for (const path of ['/src/assets/images/payments/visa.svg', '/src/assets/images/accrington/web/premises-sign-1024.webp'])
    assert.equal((await get(path)).status, 200, path);

  console.log('PASS Missing pages return 404, private pages are noindex, old addresses redirect.');
} finally {
  server.close();
}
process.exit(0);
