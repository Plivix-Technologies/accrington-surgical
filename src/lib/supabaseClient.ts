import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { PublicRuntimeConfig } from '../shared/types.ts';

let browserSupabase: SupabaseClient | null = null;

/**
 * Initializes the client-side Supabase SDK strictly using public environment values
 * (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).
 * All browser queries are protected by PostgreSQL Row Level Security (RLS).
 */
export function getBrowserSupabase(config: PublicRuntimeConfig | null): SupabaseClient | null {
  if (!config?.supabaseConfigured || !config.supabaseUrl || !config.supabasePublishableKey) {
    return null;
  }
  if (!browserSupabase) {
    browserSupabase = createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return browserSupabase;
}
