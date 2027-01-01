import pg from 'pg';
import { SERVER_ENV } from './env.ts';

/**
 * The shop's own PostgreSQL database (DATABASE_URL).
 * Without DATABASE_URL the shop runs from memory, which is for local work only.
 */
export const hasDatabase = () => Boolean(SERVER_ENV.databaseUrl);

/** Shown to visitors as it is, so it never carries details from the database. */
export class StoreUnavailableError extends Error {
  constructor() {
    super('This is not available just now. Please try again in a minute.');
  }
}

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: SERVER_ENV.databaseUrl!,
      max: 8,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: 10000,
      application_name: 'accrington-website',
    });
    // An idle connection dropping (database restart) must not take the site down
    pool.on('error', (err) => console.error('Database connection lost:', err.message));
  }
  return pool;
}

export async function closeDatabase() {
  const closing = pool;
  pool = null;
  await closing?.end();
}

/** Safe to run on every start: it only adds what is missing and never removes anything. */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS store_state (
  id         integer PRIMARY KEY CHECK (id = 1),
  version    bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO store_state (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Small values such as the key that signs logins
CREATE TABLE IF NOT EXISTS settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id                text PRIMARY KEY,
  email             text NOT NULL,
  password_hash     text NOT NULL,
  full_name         text NOT NULL,
  organization_name text NOT NULL DEFAULT '',
  customer_type     text NOT NULL,
  role              text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'staff', 'admin')),
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS customers_email_key ON customers (lower(email));

-- The columns are for searching and reports; data holds the complete order as it was placed
CREATE TABLE IF NOT EXISTS orders (
  id              text PRIMARY KEY,
  order_number    text NOT NULL UNIQUE,
  idempotency_key text UNIQUE,
  customer_id     text,
  customer_name   text NOT NULL,
  customer_email  text NOT NULL,
  status          text NOT NULL,
  payment_status  text,
  currency_code   char(3) NOT NULL,
  total_minor     bigint NOT NULL CHECK (total_minor >= 0),
  data            jsonb NOT NULL,
  created_at      timestamptz NOT NULL,
  updated_at      timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);

CREATE TABLE IF NOT EXISTS enquiries (
  id             text PRIMARY KEY,
  reference_code text NOT NULL UNIQUE,
  customer_id    text,
  contact_name   text NOT NULL,
  email          text NOT NULL,
  enquiry_type   text NOT NULL,
  status         text NOT NULL,
  data           jsonb NOT NULL,
  created_at     timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS enquiries_created_at_idx ON enquiries (created_at DESC);

-- What staff changed (price, stock, delivery, policy text), laid over the catalogue in the code
CREATE TABLE IF NOT EXISTS catalogue_changes (
  kind       text NOT NULL CHECK (kind IN ('product', 'variant', 'image', 'shipping_zone', 'cms_page')),
  id         text NOT NULL,
  data       jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, id)
);

CREATE TABLE IF NOT EXISTS audit_events (
  id         text PRIMARY KEY,
  action     text NOT NULL,
  data       jsonb NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_events_created_at_idx ON audit_events (created_at DESC);

CREATE TABLE IF NOT EXISTS webhook_events (
  provider     text NOT NULL,
  event_id     text NOT NULL,
  event_type   text NOT NULL,
  payload_hash text NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);
`;

/** Waits for the database (it may still be starting) and brings its tables up to date. */
export async function prepareDatabase(tries = 15) {
  for (let attempt = 1; ; attempt++) {
    try {
      await inTransaction(async (client) => {
        // Two copies of the site can start together during a deploy
        await client.query('SELECT pg_advisory_xact_lock(727401)');
        await client.query(SCHEMA);
      });
      return;
    } catch (err) {
      if (attempt >= tries) throw err;
      console.error(`Database not ready (try ${attempt}):`, err instanceof Error ? err.message : err);
      await new Promise((done) => setTimeout(done, 2000));
    }
  }
}

export async function inTransaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  let broken: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch((e: Error) => {
      broken = e;
    });
    throw err;
  } finally {
    client.release(broken);
  }
}

/** Keeps the first value stored under a key and returns it, whichever copy of the site asks. */
export async function getOrCreateSetting<T>(key: string, create: () => T): Promise<T> {
  await getPool().query(
    'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING',
    [key, JSON.stringify(create())]
  );
  const { rows } = await getPool().query('SELECT value FROM settings WHERE key = $1', [key]);
  return rows[0].value as T;
}
