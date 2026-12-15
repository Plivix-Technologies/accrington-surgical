import 'dotenv/config';

/**
 * Central environment variable inspection.
 * Never logs or returns secret values to client code.
 */
export const SERVER_ENV = {
  // Public Supabase variables (safe for RLS-protected browser client)
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null,
  supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || null,

  // Server-only Supabase secret key (NEVER sent to browser)
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY?.trim() || null,

  // Payment provider secrets (SERVER-ONLY except PayPal public client ID)
  stripeSecretKey: process.env.STRIPE_SECRET_KEY?.trim() || null,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null,
  paypalClientId: process.env.PAYPAL_CLIENT_ID?.trim() || null,
  paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET?.trim() || null,
  paypalWebhookId: process.env.PAYPAL_WEBHOOK_ID?.trim() || null,
  paypalEnv: (process.env.PAYPAL_ENV?.trim().toLowerCase() === 'live' ? 'live' : 'sandbox') as 'sandbox' | 'live',

  appUrl: (process.env.APP_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, ''),
  adminPreviewPasscode: process.env.ADMIN_PREVIEW_PASSCODE?.trim() || null,
  port: Number(process.env.PORT || 3000),
};

export function isSupabaseClientConfigured(): boolean {
  return Boolean(SERVER_ENV.supabaseUrl && SERVER_ENV.supabasePublishableKey);
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(SERVER_ENV.supabaseUrl && SERVER_ENV.supabaseSecretKey);
}

export function isStripeConfigured(): boolean {
  return Boolean(SERVER_ENV.stripeSecretKey);
}

export function isPayPalConfigured(): boolean {
  return Boolean(SERVER_ENV.paypalClientId && SERVER_ENV.paypalClientSecret);
}

export function getEnvDiagnostics() {
  return [
    {
      name: 'NEXT_PUBLIC_SUPABASE_URL',
      scope: 'public',
      configured: Boolean(SERVER_ENV.supabaseUrl),
      where: 'AI Studio Secrets / hosting environment (safe for browser)',
    },
    {
      name: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      scope: 'public',
      configured: Boolean(SERVER_ENV.supabasePublishableKey),
      where: 'AI Studio Secrets / hosting environment (safe for browser with RLS)',
    },
    {
      name: 'SUPABASE_SECRET_KEY',
      scope: 'secret',
      configured: Boolean(SERVER_ENV.supabaseSecretKey),
      where: 'Server-only secret environment (NEVER prefix with NEXT_PUBLIC_)',
    },
    {
      name: 'STRIPE_SECRET_KEY',
      scope: 'secret',
      configured: Boolean(SERVER_ENV.stripeSecretKey),
      where: 'Server-only secret environment (use sk_test_... until launch approval)',
    },
    {
      name: 'STRIPE_WEBHOOK_SECRET',
      scope: 'secret',
      configured: Boolean(SERVER_ENV.stripeWebhookSecret),
      where: 'Server-only secret environment (whsec_... from Stripe Webhook endpoint)',
    },
    {
      name: 'PAYPAL_CLIENT_ID',
      scope: 'public_and_server',
      configured: Boolean(SERVER_ENV.paypalClientId),
      where: 'Server & client environment (use Sandbox Client ID until launch approval)',
    },
    {
      name: 'PAYPAL_CLIENT_SECRET',
      scope: 'secret',
      configured: Boolean(SERVER_ENV.paypalClientSecret),
      where: 'Server-only secret environment (NEVER expose to browser)',
    },
  ];
}
