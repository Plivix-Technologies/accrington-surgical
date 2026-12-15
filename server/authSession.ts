import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import { SERVER_ENV, isSupabaseClientConfigured } from './env.ts';
import { verifySupabaseBearerToken } from './supabaseAdmin.ts';
import type { AuthUser, CustomerType, UserRole } from '../src/shared/types.ts';

// Ephemeral in-memory signing secret for preview sessions when Supabase Auth is not yet configured.
const PREVIEW_JWT_SECRET = crypto.randomBytes(32);

interface PreviewAccount {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  organizationName: string;
  customerType: CustomerType;
  role: UserRole;
  createdAt: string;
}

const previewAccountsByEmail = new Map<string, PreviewAccount>();
const previewAccountsById = new Map<string, PreviewAccount>();

// One-time first-run admin claim hash when ADMIN_PREVIEW_PASSCODE env var is unset
let claimedAdminHash: string | null = null;
let claimedAdminEmail: string = 'admin@accringtonsurgical.co.uk';

export function isAdminSetupRequired(): boolean {
  if (isSupabaseClientConfigured()) return false;
  if (SERVER_ENV.adminPreviewPasscode) return false;
  return claimedAdminHash === null;
}

function signPreviewToken(payload: { sub: string; email: string; role: UserRole; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', PREVIEW_JWT_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyPreviewToken(token: string): { sub: string; email: string; role: UserRole; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', PREVIEW_JWT_SECRET).update(encoded).digest('base64url');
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

export async function registerPreviewCustomer(input: {
  email: string;
  password: string;
  fullName: string;
  organizationName?: string;
  customerType?: CustomerType;
}): Promise<{ user: AuthUser; token: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (previewAccountsByEmail.has(normalizedEmail)) {
    throw new Error('An account with this email address already exists.');
  }
  const passwordHash = await bcrypt.hash(input.password, 10);
  const account: PreviewAccount = {
    id: `cust-${crypto.randomUUID()}`,
    email: normalizedEmail,
    passwordHash,
    fullName: input.fullName.trim(),
    organizationName: (input.organizationName || '').trim(),
    customerType: input.customerType || 'other_unconfirmed',
    role: 'customer',
    createdAt: new Date().toISOString(),
  };
  previewAccountsByEmail.set(normalizedEmail, account);
  previewAccountsById.set(account.id, account);

  const token = signPreviewToken({
    sub: account.id,
    email: account.email,
    role: 'customer',
    exp: Date.now() + 8 * 60 * 60 * 1000,
  });

  return {
    user: {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      organizationName: account.organizationName,
      customerType: account.customerType,
      role: account.role,
      authMode: 'preview_session',
    },
    token,
  };
}

export async function loginPreviewCustomer(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string } | null> {
  const account = previewAccountsByEmail.get(email.trim().toLowerCase());
  if (!account) return null;
  const ok = await bcrypt.compare(password, account.passwordHash);
  if (!ok) return null;

  const token = signPreviewToken({
    sub: account.id,
    email: account.email,
    role: account.role,
    exp: Date.now() + 8 * 60 * 60 * 1000,
  });

  return {
    user: {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      organizationName: account.organizationName,
      customerType: account.customerType,
      role: account.role,
      authMode: 'preview_session',
    },
    token,
  };
}

export async function claimFirstRunAdmin(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  if (SERVER_ENV.adminPreviewPasscode) {
    throw new Error('Admin passcode is configured via environment secret; first-run claim is disabled.');
  }
  if (claimedAdminHash !== null) {
    throw new Error('Admin access has already been claimed. Please sign in.');
  }
  claimedAdminHash = await bcrypt.hash(password, 10);
  claimedAdminEmail = email.trim().toLowerCase() || 'admin@accringtonsurgical.co.uk';

  const adminUser: AuthUser = {
    id: 'admin-local-owner',
    email: claimedAdminEmail,
    fullName: 'Store Administrator',
    organizationName: 'Accrington Surgical Instrument Suppliers Ltd',
    customerType: 'nhs_trust',
    role: 'admin',
    authMode: 'preview_session',
  };

  const token = signPreviewToken({
    sub: adminUser.id,
    email: adminUser.email,
    role: 'admin',
    exp: Date.now() + 8 * 60 * 60 * 1000,
  });

  return { user: adminUser, token };
}

export async function loginPreviewAdmin(
  password: string
): Promise<{ user: AuthUser; token: string } | null> {
  let valid = false;
  if (SERVER_ENV.adminPreviewPasscode) {
    const a = Buffer.from(password);
    const b = Buffer.from(SERVER_ENV.adminPreviewPasscode);
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else if (claimedAdminHash) {
    valid = await bcrypt.compare(password, claimedAdminHash);
  } else {
    return null;
  }

  if (!valid) return null;

  const adminUser: AuthUser = {
    id: 'admin-local-owner',
    email: claimedAdminEmail,
    fullName: 'Store Administrator',
    organizationName: 'Accrington Surgical Instrument Suppliers Ltd',
    customerType: 'nhs_trust',
    role: 'admin',
    authMode: 'preview_session',
  };

  const token = signPreviewToken({
    sub: adminUser.id,
    email: adminUser.email,
    role: 'admin',
    exp: Date.now() + 8 * 60 * 60 * 1000,
  });

  return { user: adminUser, token };
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser | null;
}

export async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;

  // 1. Try authoritative Supabase JWT verification first when configured
  if (isSupabaseClientConfigured()) {
    const supabaseUser = await verifySupabaseBearerToken(token);
    if (supabaseUser) return supabaseUser;
  }

  // 2. Fallback to signed preview session token (strictly verified with server HMAC secret)
  const verified = verifyPreviewToken(token);
  if (!verified) return null;

  if (verified.sub === 'admin-local-owner' && verified.role === 'admin') {
    return {
      id: 'admin-local-owner',
      email: claimedAdminEmail,
      fullName: 'Store Administrator',
      organizationName: 'Accrington Surgical Instrument Suppliers Ltd',
      customerType: 'nhs_trust',
      role: 'admin',
      authMode: 'preview_session',
    };
  }

  const account = previewAccountsById.get(verified.sub);
  if (!account) return null;

  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    organizationName: account.organizationName,
    customerType: account.customerType,
    role: account.role,
    authMode: 'preview_session',
  };
}

export async function attachAuthOptional(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    req.authUser = await resolveAuthUser(req);
  } catch {
    req.authUser = null;
  }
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
