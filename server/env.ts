import 'dotenv/config';

/**
 * Central environment variable inspection.
 * Never logs or returns secret values to client code.
 */
export const SERVER_ENV = {
  // The shop's own PostgreSQL database (SERVER-ONLY, contains the password)
  databaseUrl: process.env.DATABASE_URL?.trim() || null,

  // Payment provider secrets (SERVER-ONLY)
  stripeSecretKey: process.env.STRIPE_SECRET_KEY?.trim() || null,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null,

  appUrl: (process.env.APP_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, ''),
  adminPreviewPasscode: process.env.ADMIN_PREVIEW_PASSCODE?.trim() || null,
  port: Number(process.env.PORT || 3000),
};

export function isStripeConfigured(): boolean {
  return Boolean(SERVER_ENV.stripeSecretKey);
}

export function getEnvDiagnostics() {
  return [
    {
      name: 'DATABASE_URL',
      scope: 'secret',
      configured: Boolean(SERVER_ENV.databaseUrl),
      where: 'Dokploy, accrington-website, Environment tab (the address of the Accrington Surgical database)',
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
  ];
}
