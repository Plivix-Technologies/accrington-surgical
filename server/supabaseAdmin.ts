import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SERVER_ENV, isSupabaseAdminConfigured, isSupabaseClientConfigured } from './env.ts';
import type { AuthUser, UserRole } from '../src/shared/types.ts';

let adminClient: SupabaseClient | null = null;
let anonVerifierClient: SupabaseClient | null = null;

/**
 * Server-only Supabase admin client using SUPABASE_SECRET_KEY.
 * Never exposed to the browser.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(SERVER_ENV.supabaseUrl!, SERVER_ENV.supabaseSecretKey!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return adminClient;
}

/**
 * Server-side Supabase client initialized with publishable key for JWT verification
 * when admin key is absent.
 */
export function getSupabasePublicVerifier(): SupabaseClient | null {
  if (!isSupabaseClientConfigured()) return null;
  if (!anonVerifierClient) {
    anonVerifierClient = createClient(
      SERVER_ENV.supabaseUrl!,
      SERVER_ENV.supabasePublishableKey!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }
  return anonVerifierClient;
}

/**
 * Verifies a Supabase Bearer JWT on the server and resolves authoritative role from public.profiles.
 * Never trusts role claims supplied by the browser.
 */
export async function verifySupabaseBearerToken(token: string): Promise<AuthUser | null> {
  const verifier = getSupabaseAdmin() || getSupabasePublicVerifier();
  if (!verifier) return null;

  const { data, error } = await verifier.auth.getUser(token);
  if (error || !data?.user) return null;

  const user = data.user;
  let role: UserRole = 'customer';
  let fullName = (user.user_metadata?.full_name as string) || '';
  let organizationName = (user.user_metadata?.organization_name as string) || '';
  let customerType = (user.user_metadata?.customer_type as AuthUser['customerType']) || 'other_unconfirmed';

  const admin = getSupabaseAdmin();
  if (admin) {
    const { data: profile } = await admin
      .from('profiles')
      .select('role, full_name, organization_name, customer_type')
      .eq('id', user.id)
      .maybeSingle();

    if (profile) {
      if (profile.role === 'admin' || profile.role === 'staff' || profile.role === 'customer') {
        role = profile.role;
      }
      fullName = profile.full_name || fullName;
      organizationName = profile.organization_name || organizationName;
      customerType = profile.customer_type || customerType;
    }
  }

  return {
    id: user.id,
    email: user.email || '',
    fullName,
    organizationName,
    customerType,
    role,
    authMode: 'supabase',
  };
}
