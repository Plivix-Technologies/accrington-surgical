import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import pg from 'pg';

/**
 * Runs two copies of the site against one PostgreSQL database, the way a deploy does.
 * Needs TEST_DATABASE_URL, an EMPTY database made for testing. Never point it at the live one.
 */
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error('Set TEST_DATABASE_URL to an empty test database.');
  process.exit(1);
}
if (!new URL(url).pathname.includes('test')) {
  console.error('The name of the test database must contain "test".');
  process.exit(1);
}

const db = new pg.Pool({ connectionString: url });
const running = new Set<ChildProcess>();

async function start(port: number) {
  const child = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'server.ts'], {
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'production',
      DATABASE_URL: url,
      ADMIN_PREVIEW_PASSCODE: 'database-test-passcode',
      STRIPE_SECRET_KEY: '',
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  running.add(child);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${base}/api/public-config`).then((r) => r.ok, () => false)) break;
    await new Promise((done) => setTimeout(done, 150));
  }
  const call = async (path: string, body?: unknown, token?: string, method = body ? 'POST' : 'GET') => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };
  const stop = () =>
    new Promise<void>((done) => {
      running.delete(child);
      child.once('exit', () => done());
      child.kill('SIGTERM');
    });
  return { call, stop };
}

const address = { recipientName: 'Test Buyer', line1: 'Unit 1', city: 'Leeds', postalCode: 'LS1 1AA', countryCode: 'GB' };
const order = (key: string, quantity = 1, variantId = 'var-tray-250x150x51') => ({
  items: [{ variantId, quantity }],
  destinationCountry: 'GB',
  customerType: 'clinic_practice',
  customerEmail: 'buyer@example.com',
  customerName: 'Test Buyer',
  shippingAddress: address,
  billingAddress: address,
  paymentProvider: 'bank_transfer',
  idempotencyKey: key,
});

async function run() {
  const { rows } = await db.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public'");
  assert.equal(rows[0].n, 0, 'The test database must be empty');

  let [a, b] = await Promise.all([start(3311), start(3312)]);
  console.log('PASS two copies prepare an empty database together');

  const admin = (await a.call('/api/auth/admin/login', { password: 'database-test-passcode' })).data.token;
  const buyer = await a.call('/api/auth/register', { email: 'Buyer@Example.com', password: 'long-password-1', fullName: 'Test Buyer' });
  assert.equal(buyer.status, 201);
  const again = await b.call('/api/auth/register', { email: 'buyer@example.com', password: 'long-password-2', fullName: 'Someone' });
  assert.equal(again.status, 409);
  assert.equal((await b.call('/api/auth/me', undefined, buyer.data.token)).data.user.email, 'buyer@example.com');
  console.log('PASS an account made on one copy works on the other, and an email is used once');

  await a.call('/api/admin/sandbox/enable-test-checkout', {}, admin);
  const overview = await a.call('/api/admin/overview', undefined, admin);
  assert.equal(overview.data.persistenceMode, 'database');
  const tray = overview.data.products.find((p: any) => p.variants.some((v: any) => v.id === 'var-tray-250x150x51'));
  const setStock = (n: number) =>
    a.call(`/api/admin/products/${tray.id}`, { variantUpdates: [{ variantId: 'var-tray-250x150x51', quantityAvailable: n }] }, admin, 'PATCH');

  await setStock(3);
  const rush = await Promise.all(
    Array.from({ length: 8 }, (_, i) => (i % 2 ? a : b).call('/api/checkout/session', order(`rush-order-${i}`), i % 2 ? buyer.data.token : undefined))
  );
  const accepted = rush.filter((r) => r.status === 201);
  assert.equal(accepted.length, 3, 'Exactly the stock that exists may be sold');
  assert.equal(new Set(accepted.map((r) => r.data.order.orderNumber)).size, 3);
  assert.ok(accepted.every((r) => r.data.order.payment?.status === 'pending'));
  console.log('PASS 8 buyers at once on two copies, 3 in stock: 3 orders with their own numbers');

  await setStock(10);
  const twice = await Promise.all([a, b].map((s) => s.call('/api/checkout/session', order('same-click-1'))));
  assert.equal(twice[0].data.order.id, twice[1].data.order.id);
  console.log('PASS the same order sent twice is saved once');

  await a.call('/api/enquiries', {
    enquiryType: 'quote', contactName: 'Test Buyer', email: 'buyer@example.com', customerType: 'clinic_practice',
    message: 'Please quote for ten trays.',
  });
  const orderId = accepted[0].data.order.id;
  await b.call(`/api/admin/orders/${orderId}/status`, { status: 'dispatched' }, admin, 'PATCH');

  await Promise.all([a.stop(), b.stop()]);
  a = await start(3311);
  const after = (await a.call('/api/admin/overview', undefined, admin)).data;
  assert.equal(after.orders.length, 4);
  assert.equal(after.orders.find((o: any) => o.id === orderId).status, 'dispatched');
  assert.equal(after.enquiries.length, 1);
  assert.ok(after.auditEvents.length >= 8);
  const stock = after.products.find((p: any) => p.id === tray.id).variants.find((v: any) => v.id === 'var-tray-250x150x51');
  assert.equal(stock.quantityAvailable, 9);
  assert.equal(stock.priceMinor, 4200);
  const login = await a.call('/api/auth/login', { email: 'buyer@example.com', password: 'long-password-1' });
  assert.equal(login.status, 200);
  const mine = (await a.call('/api/account/history', undefined, buyer.data.token)).data.orders;
  const signedIn = accepted.filter((r) => r.data.order.userId).length;
  assert.equal(mine.length, signedIn, 'Guest orders with the same email stay out of the account');
  console.log('PASS after a restart orders, stock, prices, enquiries, accounts and logins are all there');

  // Products are not copied into the database, only what was changed
  const kinds = await db.query('SELECT kind, count(*)::int AS n FROM catalogue_changes GROUP BY kind');
  assert.ok(kinds.rows.every((r) => r.n < 13));

  // The database refuses to save: nothing may be half done
  await db.query('ALTER TABLE audit_events RENAME TO audit_events_away');
  const refused = await a.call('/api/checkout/session', order('while-broken-1'));
  assert.equal(refused.status, 503);
  assert.ok(!JSON.stringify(refused.data).includes('audit_events'));
  assert.equal((await a.call('/api/catalogue')).status, 200);
  await db.query('ALTER TABLE audit_events_away RENAME TO audit_events');
  const count = await db.query('SELECT count(*)::int AS n FROM orders');
  assert.equal(count.rows[0].n, 4);
  const retry = await a.call('/api/checkout/session', order('while-broken-1'));
  assert.equal(retry.status, 201);
  const left = (await a.call('/api/admin/overview', undefined, admin)).data.products
    .find((p: any) => p.id === tray.id).variants.find((v: any) => v.id === 'var-tray-250x150x51').quantityAvailable;
  assert.equal(left, 8);
  console.log('PASS a failed save takes no stock, tells the buyer, and the same order works afterwards');

  await a.stop();
  console.log('All database checks passed.');
}

run()
  .then(() => db.end())
  .catch((err) => {
    console.error('Database test failed:', err);
    running.forEach((child) => child.kill());
    process.exit(1);
  });
