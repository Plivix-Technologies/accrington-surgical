import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import { SERVER_ENV } from './env.ts';
import { StoreUnavailableError, getOrCreateSetting, getPool, hasDatabase } from './database.ts';
import type { AuthUser, CustomerType, UserRole } from '../src/shared/types.ts';

// Signs logins. Kept in the database, so an update of the site does not log everyone out.
let sessionSecret = crypto.randomBytes(32);

interface Account {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  organizationName: string;
  customerType: CustomerType;
  role: UserRole;
  createdAt: string;
}

// Used only without a database (local work)
const memoryAccounts = new Map<string, Account>();

// First-run admin password, used only when ADMIN_PREVIEW_PASSCODE is not set
interface AdminClaim {
  email: string;
  passwordHash: string;
}
let adminClaim: AdminClaim | null = null;

/** Call once at start, after the database is ready. */
export async function startAuth() {
  if (!hasDatabase()) return;
  const stored = await getOrCreateSetting('session_secret', () => crypto.randomBytes(32).toString('base64'));
  sessionSecret = Buffer.from(stored, 'base64');
  const { rows } = await getPool().query("SELECT value FROM settings WHERE key = 'admin_claim'");
  adminClaim = rows[0]?.value ?? null;
}

async function askDatabase<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (err) {
    console.error('Account database error:', err instanceof Error ? err.message : err);
    throw new StoreUnavailableError();
  }
}

async function findAccount(by: 'email' | 'id', value: string): Promise<Account | null> {
  if (!hasDatabase()) {
    return [...memoryAccounts.values()].find((a) => a[by] === value) ?? null;
  }
  const { rows } = await askDatabase(() =>
    getPool().query(`SELECT * FROM customers WHERE ${by === 'email' ? 'lower(email)' : 'id'} = $1`, [value])
  );
  const row = rows[0];
  return row
    ? {
        id: row.id,
        email: row.email,
        passwordHash: row.password_hash,
        fullName: row.full_name,
        organizationName: row.organization_name,
        customerType: row.customer_type,
        role: row.role,
        createdAt: row.created_at.toISOString(),
      }
    : null;
}

/** Returns false if the email is already taken. */
async function addAccount(a: Account): Promise<boolean> {
  if (!hasDatabase()) {
    if (await findAccount('email', a.email)) return false;
    memoryAccounts.set(a.id, a);
    return true;
  }
  const { rowCount } = await askDatabase(() =>
    getPool().query(
      `INSERT INTO customers (id, email, password_hash, full_name, organization_name, customer_type, role, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
      [a.id, a.email, a.passwordHash, a.fullName, a.organizationName, a.customerType, a.role, a.createdAt]
    )
  );
  return rowCount === 1;
}

function toAuthUser(a: Account): AuthUser {
  return {
    id: a.id,
    email: a.email,
    fullName: a.fullName,
    organizationName: a.organizationName,
    customerType: a.customerType,
    role: a.role,
  };
}

function adminUser(): AuthUser {
  return {
    id: 'admin-local-owner',
    email: adminClaim?.email || 'admin@accringtonsurgical.co.uk',
    fullName: 'Store Administrator',
    organizationName: 'Accrington Surgical Instrument Suppliers Ltd',
    customerType: 'nhs_trust',
    role: 'admin',
  };
}

function startSession(user: AuthUser): { user: AuthUser; token: string } {
  const token = signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 8 * 60 * 60 * 1000,
  });
  return { user, token };
}

export function isAdminSetupRequired(): boolean {
  return !SERVER_ENV.adminPreviewPasscode && adminClaim === null;
}

function signToken(payload: { sub: string; email: string; role: UserRole; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { sub: string; email: string; role: UserRole; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', sessionSecret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function registerCustomer(input: {
  email: string;
  password: string;
  fullName: string;
  organizationName?: string;
  customerType?: CustomerType;
}): Promise<{ user: AuthUser; token: string }> {
  const account: Account = {
    id: `cust-${crypto.randomUUID()}`,
    email: input.email.trim().toLowerCase(),
    passwordHash: await bcrypt.hash(input.password, 10),
    fullName: input.fullName.trim(),
    organizationName: (input.organizationName || '').trim(),
    customerType: input.customerType || 'other_unconfirmed',
    role: 'customer',
    createdAt: new Date().toISOString(),
  };
  if (!(await addAccount(account))) {
    throw new Error('An account with this email address already exists.');
  }
  return startSession(toAuthUser(account));
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string } | null> {
  const account = await findAccount('email', email.trim().toLowerCase());
  if (!account || !(await bcrypt.compare(password, account.passwordHash))) return null;
  return startSession(toAuthUser(account));
}

export async function claimFirstRunAdmin(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  if (SERVER_ENV.adminPreviewPasscode) {
    throw new Error('Admin passcode is configured via environment secret; first-run claim is disabled.');
  }
  const taken = 'Admin access has already been claimed. Please sign in.';
  if (adminClaim !== null) throw new Error(taken);

  const mine: AdminClaim = {
    email: email.trim().toLowerCase() || 'admin@accringtonsurgical.co.uk',
    passwordHash: await bcrypt.hash(password, 10),
  };
  const kept: AdminClaim = hasDatabase()
    ? await askDatabase(() => getOrCreateSetting('admin_claim', () => mine))
    : (adminClaim ?? mine);
  adminClaim = kept;
  if (kept.passwordHash !== mine.passwordHash) throw new Error(taken);
  return startSession(adminUser());
}

export async function loginAdmin(password: string): Promise<{ user: AuthUser; token: string } | null> {
  let valid = false;
  if (SERVER_ENV.adminPreviewPasscode) {
    const a = Buffer.from(password);
    const b = Buffer.from(SERVER_ENV.adminPreviewPasscode);
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else if (adminClaim) {
    valid = await bcrypt.compare(password, adminClaim.passwordHash);
  }
  return valid ? startSession(adminUser()) : null;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser | null;
}

export async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;

  const verified = verifyToken(token);
  if (!verified) return null;
  if (verified.sub === 'admin-local-owner') return verified.role === 'admin' ? adminUser() : null;

  // The role always comes from the stored account, not from the token
  const account = await findAccount('id', verified.sub);
  return account ? toAuthUser(account) : null;
}

export async function attachAuthOptional(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  req.authUser = await resolveAuthUser(req);
  next();
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authUser = user;
  next();
}

export async function requireStaffOrAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({ error: 'Staff authentication required.' });
    return;
  }
  if (user.role !== 'staff' && user.role !== 'admin') {
    res.status(403).json({ error: 'Insufficient permissions. Staff or administrator role required.' });
    return;
  }
  req.authUser = user;
  next();
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator role required for this action.' });
    return;
  }
  req.authUser = user;
  next();
}
