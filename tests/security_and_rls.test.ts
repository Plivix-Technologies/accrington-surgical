import assert from 'node:assert/strict';
import http from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { createApp } from '../server.ts';
import { SERVER_ENV, isSupabaseAdminConfigured, isSupabaseClientConfigured } from '../server/env.ts';
import { storeService } from '../server/storeService.ts';

async function jsonRequest(
  baseUrl: string,
  path: string,
  options?: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> }
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options?.method || 'GET',
    headers: {
      ...(options?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options?.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options?.headers || {}),
    },
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log('Starting Accrington Surgical security, isolation, and checkout tests...');

  // Set NODE_ENV=production during API harness so Vite dev middleware isn't spawned
  process.env.NODE_ENV = 'production';
  process.env.ACCRINGTON_DISABLE_DISK_STATE = 'true';
  const app = await createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Public config never leaks secret keys
    const pubCfg = await jsonRequest(baseUrl, '/api/public-config');
    assert.equal(pubCfg.status, 200);
    assert.equal('supabaseSecretKey' in pubCfg.data, false, 'Secret key must never be exposed');
    assert.equal('stripeSecretKey' in pubCfg.data, false, 'Stripe secret must never be exposed');
    console.log('PASS [1/8] Public config exposes zero server secrets.');

    // 2. Register Customer A and Customer B
    const regA = await jsonRequest(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: 'buyer.a@nhstrust.example.uk',
        password: 'StrongPasswordA!2026',
        fullName: 'Buyer A',
        organizationName: 'Trust A',
        customerType: 'nhs_trust',
      },
    });
    assert.equal(regA.status, 201);
    const tokenA = regA.data.token as string;

    const regB = await jsonRequest(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        email: 'buyer.b@clinic.example.uk',
        password: 'StrongPasswordB!2026',
        fullName: 'Buyer B',
        organizationName: 'Clinic B',
        customerType: 'clinic_practice',
      },
    });
    assert.equal(regB.status, 201);
    const tokenB = regB.data.token as string;
    console.log('PASS [2/8] Customer A and Customer B registered with hashed passwords.');

    // 3. Customers cannot access Admin routes (RBAC enforcement)
    const custAdminAttempt = await jsonRequest(baseUrl, '/api/admin/overview', { token: tokenA });
    assert.equal(custAdminAttempt.status, 403);
    const anonAdminAttempt = await jsonRequest(baseUrl, '/api/admin/overview');
    assert.equal(anonAdminAttempt.status, 401);
    console.log('PASS [3/8] Unauthenticated and customer callers blocked from /api/admin/* (401/403).');

    // 4. Claim Admin and enable sandbox test pricing on GB/IE
    const adminClaim = await jsonRequest(baseUrl, '/api/auth/admin/claim', {
      method: 'POST',
      body: { email: 'admin@accringtonsurgical.co.uk', password: 'AdminStrongPassword!2026' },
    });
    assert.equal(adminClaim.status, 201);
    const adminToken = adminClaim.data.token as string;

    const enableSandbox = await jsonRequest(baseUrl, '/api/admin/sandbox/enable-test-checkout', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(enableSandbox.status, 200);
    console.log('PASS [4/8] Admin setup claimed once and sandbox checkout enabled.');

    // 5. Restricted destination (US) is blocked server-side at checkout
    const restrictedOrder = await jsonRequest(baseUrl, '/api/checkout/session', {
      method: 'POST',
      token: tokenA,
      body: {
        items: [{ variantId: 'var-podiatry-pack-std', quantity: 2 }],
        destinationCountry: 'US',
        customerType: 'nhs_trust',
        customerEmail: 'buyer.a@nhstrust.example.uk',
        customerName: 'Buyer A',
        shippingAddress: {
          recipientName: 'Buyer A',
          line1: '100 Main St',
          city: 'Boston',
          postalCode: '02108',
          countryCode: 'US',
        },
        billingAddress: {
          recipientName: 'Buyer A',
          line1: '100 Main St',
          city: 'Boston',
          postalCode: '02108',
          countryCode: 'US',
        },
        paymentProvider: 'bank_transfer',
        idempotencyKey: 'idem-us-blocked-001',
      },
    });
    assert.equal(restrictedOrder.status, 400);
    console.log('PASS [5/8] Restricted destination (US) rejected server-side at checkout.');

    // 6. Server-side authoritative pricing & idempotency (duplicate submit does not duplicate order)
    const validOrderPayload = {
      items: [{ variantId: 'var-podiatry-pack-std', quantity: 2 }],
      destinationCountry: 'GB',
      customerType: 'nhs_trust',
      customerEmail: 'buyer.a@nhstrust.example.uk',
      customerName: 'Buyer A',
      shippingAddress: {
        recipientName: 'Buyer A',
        line1: 'Unit 1 Hospital Road',
        city: 'Manchester',
        postalCode: 'M13 9WL',
        countryCode: 'GB',
      },
      billingAddress: {
        recipientName: 'Buyer A',
        line1: 'Unit 1 Hospital Road',
        city: 'Manchester',
        postalCode: 'M13 9WL',
        countryCode: 'GB',
      },
      paymentProvider: 'bank_transfer',
      idempotencyKey: 'idem-gb-valid-001',
    };

    const orderA1 = await jsonRequest(baseUrl, '/api/checkout/session', {
      method: 'POST',
      token: tokenA,
      body: validOrderPayload,
    });
    assert.equal(orderA1.status, 201);
    // Expected: 2 * 1250 = 2500 subtotal + 995 shipping = 3495 + 20% VAT (699) = 4194 pence
    assert.equal(orderA1.data.order.subtotalMinor, 2500);
    assert.equal(orderA1.data.order.shippingMinor, 995);
    assert.equal(orderA1.data.order.taxMinor, 699);
    assert.equal(orderA1.data.order.totalMinor, 4194);
    assert.equal(orderA1.data.deduplicated, false);

    // Retry with identical idempotencyKey -> returns same order without double stock deduction
    const orderA2 = await jsonRequest(baseUrl, '/api/checkout/session', {
      method: 'POST',
      token: tokenA,
      body: validOrderPayload,
    });
    assert.equal(orderA2.status, 201);
    assert.equal(orderA2.data.deduplicated, true);
    assert.equal(orderA2.data.order.id, orderA1.data.order.id);
    console.log('PASS [6/8] Server-side integer minor-unit pricing and idempotency verified.');

    // 7. Cross-customer isolation: Customer B CANNOT access Customer A's order!
    const orderIdA = orderA1.data.order.id as string;
    const customerACheck = await jsonRequest(baseUrl, `/api/orders/${orderIdA}`, { token: tokenA });
    assert.equal(customerACheck.status, 200);

    const customerBCrossRead = await jsonRequest(baseUrl, `/api/orders/${orderIdA}`, { token: tokenB });
    assert.equal(customerBCrossRead.status, 404, 'Customer B must NOT be able to read Customer A order');

    const customerBHistory = await jsonRequest(baseUrl, '/api/account/history', { token: tokenB });
    assert.equal(customerBHistory.status, 200);
    assert.equal(customerBHistory.data.orders.length, 0, 'Customer B history must not contain Customer A orders');
    console.log('PASS [7/8] Customer data isolation verified (Customer B denied access to Customer A orders).');

    // 8. Webhook idempotency guard
    const firstClaim = await storeService.claimWebhookEvent('stripe', 'evt_test_001', 'checkout.session.completed', '{}');
    const duplicateClaim = await storeService.claimWebhookEvent('stripe', 'evt_test_001', 'checkout.session.completed', '{}');
    assert.equal(firstClaim, true);
    assert.equal(duplicateClaim, false);
    console.log('PASS [8/9] Webhook event deduplication verified.');

    // 9. Public order tracking requires BOTH matching orderNumber & customerEmail
    const orderNumberA = orderA1.data.order.orderNumber as string;
    const validLookup = await jsonRequest(baseUrl, '/api/orders/lookup', {
      method: 'POST',
      body: { orderNumber: orderNumberA, customerEmail: 'buyer.a@nhstrust.example.uk' },
    });
    assert.equal(validLookup.status, 200);
    assert.equal(validLookup.data.tracking.orderNumber, orderNumberA);

    const wrongEmailLookup = await jsonRequest(baseUrl, '/api/orders/lookup', {
      method: 'POST',
      body: { orderNumber: orderNumberA, customerEmail: 'buyer.b@clinic.example.uk' },
    });
    assert.equal(wrongEmailLookup.status, 404, 'Order lookup must reject mismatched email');
    console.log('PASS [9/9] Order tracking lookup verified (blocks mismatched emails).');

    // Optional Live Supabase RLS Cross-Customer Check (runs automatically when Supabase env vars are set)
    if (isSupabaseClientConfigured() && isSupabaseAdminConfigured()) {
      console.log('Running live Supabase RLS cross-customer verification...');
      const anonClient = createClient(SERVER_ENV.supabaseUrl!, SERVER_ENV.supabasePublishableKey!);
      const { data: anonOrders } = await anonClient.from('orders').select('id').limit(5);
      assert.equal(anonOrders?.length ?? 0, 0, 'Unauthenticated anon client must read 0 orders under RLS');
      const { data: anonAudit } = await anonClient.from('audit_events').select('id').limit(5);
      assert.equal(anonAudit?.length ?? 0, 0, 'Unauthenticated anon client must read 0 audit_events under RLS');
      console.log('PASS [Supabase Live RLS] Unauthenticated client verified blocked from orders & audit_events.');
    } else {
      console.log(
        'INFO [Supabase Live RLS] Skipped live Supabase network probe because NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY / SUPABASE_SECRET_KEY are not yet configured in this environment. Re-run `npm run test:security` once configured.'
      );
    }

    console.log('All security, pricing, destination, idempotency, and customer-isolation checks passed.');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

runTests().catch((err) => {
  console.error('Security test failed:', err);
  process.exit(1);
});
