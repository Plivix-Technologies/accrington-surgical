import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { formatMinorMoney } from '../shared/money.ts';
import type {
  AuthUser,
  CmsPage,
  Enquiry,
  Order,
  OrderStatus,
  Product,
  PublicRuntimeConfig,
  ShippingZone,
} from '../shared/types.ts';
import { api } from '../lib/api.ts';

interface AdminViewProps {
  runtimeConfig: PublicRuntimeConfig | null;
  authUser: AuthUser | null;
  authToken: string | null;
  onAuthSuccess: (user: AuthUser, token: string) => void;
  onStoreChanged: () => void;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'images'
  | 'shipping'
  | 'orders'
  | 'enquiries'
  | 'policies'
  | 'audit';

export function AdminView({
  runtimeConfig,
  authUser,
  authToken,
  onAuthSuccess,
  onStoreChanged,
}: AdminViewProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [claimEmail, setClaimEmail] = useState('admin@accringtonsurgical.co.uk');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [overview, setOverview] = useState<Awaited<ReturnType<typeof api.adminGetOverview>> | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Editable policy state
  const [selectedPolicySlug, setSelectedPolicySlug] = useState('shipping');
  const [policyDraft, setPolicyDraft] = useState('');
  const [policyApproval, setPolicyApproval] =
    useState<CmsPage['approvalStatus']>('draft_pending_legal_review');

  const isStaff = Boolean(authUser && (authUser.role === 'admin' || authUser.role === 'staff'));

  const loadOverview = useCallback(async () => {
    if (!authToken || !isStaff) return;
    setLoading(true);
    try {
      const data = await api.adminGetOverview(authToken);
      setOverview(data);
      const currentPolicy = data.cmsPages.find((p) => p.slug === selectedPolicySlug) || data.cmsPages[0];
      if (currentPolicy) {
        setPolicyDraft(currentPolicy.contentMarkdown);
        setPolicyApproval(currentPolicy.approvalStatus);
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [authToken, isStaff, selectedPolicySlug]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = runtimeConfig?.adminSetupRequired
        ? await api.claimFirstRunAdmin({ email: claimEmail, password })
        : await api.loginAdmin({ password });
      onAuthSuccess(res.user, res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Administrator authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!authUser || !isStaff || !authToken) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#D4DEEA] rounded-lg p-7 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#0B4C8C] shrink-0 mt-1" />
            <div>
              <p className="text-xs font-medium text-[#0B4C8C]">Restricted Operations Area</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#0B4C8C]">
                {runtimeConfig?.adminSetupRequired
                  ? 'First-Run Admin Setup'
                  : 'Staff & Administrator Sign In'}
              </h1>
              <p className="mt-1.5 text-xs text-[#4A5B70] leading-relaxed">
                {runtimeConfig?.supabaseConfigured
                  ? 'Sign in with a staff or administrator Supabase Auth account via the Account page.'
                  : runtimeConfig?.adminSetupRequired
                    ? 'Set an initial administrator password (min. 10 characters) to unlock the operations console for this preview instance. Configure SUPABASE_SECRET_KEY and staff MFA before production launch.'
                    : 'Enter your administrator password to manage verified products, images, destinations, orders, and policies.'}
              </p>
            </div>
          </div>

          {!runtimeConfig?.supabaseConfigured && (
            <form onSubmit={handleAdminAuth} className="space-y-4">
              {runtimeConfig?.adminSetupRequired && (
                <div>
                  <label htmlFor="adm-email" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Administrator Email
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    required
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="adm-pass" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                  {runtimeConfig?.adminSetupRequired
                    ? 'Create Administrator Password (min. 10 chars)'
                    : 'Administrator Password'}
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  minLength={runtimeConfig?.adminSetupRequired ? 10 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-md bg-[#0B4C8C] text-white text-sm font-medium hover:bg-[#0B4C8C] disabled:opacity-60"
              >
                {authLoading
                  ? 'Verifying...'
                  : runtimeConfig?.adminSetupRequired
                    ? 'Set Admin Password & Enter Console'
                    : 'Sign In to Admin Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Readiness & Env' },
    { id: 'products', label: 'Products & Pricing' },
    { id: 'images', label: 'Image Inventory' },
    { id: 'shipping', label: 'Destinations' },
    { id: 'orders', label: 'Orders & Refunds' },
    { id: 'enquiries', label: 'Enquiries' },
    { id: 'policies', label: 'Policy Pages' },
    { id: 'audit', label: 'Audit Trail' },
  ];

  const handleEnableSandbox = async () => {
    try {
      const res = await api.adminEnableSandboxCheckout(authToken);
      notify(res.note);
      await loadOverview();
      onStoreChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to enable sandbox mode.');
    }
  };

  const handleSaveVariant = async (
    product: Product,
    variantId: string,
    pricePounds: string,
    qty: string,
    onlineEnabled: boolean
  ) => {
    const parsedPrice = pricePounds.trim() === '' ? null : Math.round(Number(pricePounds) * 100);
    const parsedQty = Math.max(0, Math.floor(Number(qty) || 0));
    try {
      await api.adminUpdateProduct(
        product.id,
        {
          onlineSaleEnabled: onlineEnabled,
          pricingMode: onlineEnabled && parsedPrice !== null ? 'fixed_price' : 'quote_required',
          verificationStatus: onlineEnabled ? 'verified_by_business' : 'pending_business_confirmation',
          variantUpdates: [
            {
              variantId,
              priceMinor: parsedPrice,
              quantityAvailable: parsedQty,
              availabilityStatus: parsedQty > 0 ? 'in_stock' : 'confirm_on_enquiry',
            },
          ],
        },
        authToken
      );
      notify(`Updated ${product.name} (${variantId}).`);
      await loadOverview();
      onStoreChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update product.');
    }
  };

  const handleToggleShippingZone = async (zone: ShippingZone) => {
    try {
      await api.adminUpdateShippingZone(
        zone.countryCode,
        { onlineCheckoutEnabled: !zone.onlineCheckoutEnabled },
        authToken
      );
      notify(
        `${zone.countryName} online checkout ${!zone.onlineCheckoutEnabled ? 'enabled' : 'disabled'}.`
      );
      await loadOverview();
      onStoreChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update destination.');
    }
  };

  const handleUpdateOrderStatus = async (order: Order, status: OrderStatus) => {
    try {
      await api.adminUpdateOrderStatus(order.id, status, authToken);
      notify(`Order ${order.orderNumber} updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const handleFullRefund = async (order: Order) => {
    try {
      await api.adminRefundOrder(
        order.id,
        { amountMinor: order.totalMinor, reason: 'Admin-authorised full refund' },
        authToken
      );
      notify(`Refund recorded for order ${order.orderNumber}.`);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Refund failed.');
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminUpdateCmsPage(
        selectedPolicySlug,
        { contentMarkdown: policyDraft, approvalStatus: policyApproval },
        authToken
      );
      notify(`Policy page "${selectedPolicySlug}" saved.`);
      await loadOverview();
      onStoreChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save policy.');
    }
  };

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-[var(--gutter)] py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D4DEEA] pb-5">
        <div>
          <p className="text-xs font-medium text-[#0B4C8C]">
            Authenticated Operations &middot; {authUser.email} ({authUser.role})
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B4C8C]">
            Accrington Surgical Administration
          </h1>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#C6D3E3] text-xs font-medium text-[#0B4C8C] hover:bg-[#F5F7FA] self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh data</span>
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="p-3.5 rounded-md bg-[#EDF7F1] border border-[#C3E4D2] text-xs text-[#0E5132] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-[#0B4C8C] text-white'
                : 'bg-[#F3F6FA] text-[#33455C] hover:bg-[#E7EEF7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!overview ? (
        <p className="text-sm text-[#556478] py-8">Loading operations data...</p>
      ) : (
        <>
          {/* 1. Readiness & Environment Variables */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white border border-[#D4DEEA] rounded-lg p-5">
                  <p className="text-xs text-[#556478]">Backend Persistence</p>
                  <p className="mt-1 font-display text-lg font-semibold text-[#0B4C8C]">
                    {overview.persistenceMode === 'supabase_configured'
                      ? 'Supabase PostgreSQL Connected'
                      : 'Local Preview Memory'}
                  </p>
                  <p className="mt-1 text-xs text-[#4A5B70]">
                    {overview.persistenceMode === 'supabase_configured'
                      ? 'Connected via server-side SUPABASE_SECRET_KEY.'
                      : 'Configure Supabase environment variables below to connect live PostgreSQL.'}
                  </p>
                </div>

                <div className="bg-white border border-[#D4DEEA] rounded-lg p-5">
                  <p className="text-xs text-[#556478]">Product Photography Readiness</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#0B4C8C] tabular-nums">
                    {overview.imageInventory.filter((i) => i.approvalStatus === 'approved').length} /{' '}
                    {overview.imageInventory.length} approved
                  </p>
                  <p className="mt-1 text-xs text-[#4A5B70]">
                    Unapproved slots display an explicit placeholder until real product photos are uploaded.
                  </p>
                </div>

                <div className="bg-white border border-[#D4DEEA] rounded-lg p-5">
                  <p className="text-xs text-[#556478]">Orders &amp; Enquiries</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#0B4C8C] tabular-nums">
                    {overview.orders.length} orders &middot; {overview.enquiries.length} enquiries
                  </p>
                  <p className="mt-1 text-xs text-[#4A5B70]">
                    All administrative changes are logged in the Audit Trail.
                  </p>
                </div>
              </div>

              {/* Sandbox Checkout Verification Helper */}
              <div className="bg-[#F6F8FB] border border-[#CFD9E7] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0B4C8C]">
                    End-to-End Checkout Verification Helper (Sandbox Only)
                  </h2>
                  <p className="mt-1 text-xs text-[#4A5B70] max-w-2xl leading-relaxed">
                    Because real Accrington Surgical prices and courier rates are not assumed, online
                    checkout starts disabled. Click below to temporarily activate clearly labeled
                    sandbox test pricing on 4 variants for UK (GB) and Ireland (IE) so you can test
                    the basket, server-side VAT/shipping calculation, destination blocking (e.g. US),
                    and Stripe/PayPal/Proforma order creation immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEnableSandbox}
                  className="px-4 py-2.5 rounded-md bg-[#0B4C8C] text-white text-xs font-medium hover:bg-[#0B4C8C] whitespace-nowrap shrink-0"
                >
                  {overview.sandboxPricingActive
                    ? 'Re-apply Sandbox Test Pricing'
                    : 'Enable Sandbox Test Checkout (GB & IE)'}
                </button>
              </div>

              {/* Required Environment Variables Table (Names Only — NEVER Values) */}
              <div className="bg-white border border-[#D4DEEA] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E2E9F2]">
                  <h2 className="font-display text-base font-semibold text-[#0B4C8C]">
                    Required Environment Variables
                  </h2>
                  <p className="text-xs text-[#556478] mt-0.5">
                    Configure missing variables in your hosting Secrets panel. Secret values are never displayed here or sent to the browser.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F6F8FB] border-b border-[#E2E9F2] text-[#3B4C62]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Variable Name</th>
                        <th className="py-3 px-4 font-semibold">Boundary</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold">Configuration Location</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF1F7]">
                      {overview.envDiagnostics.map((env) => (
                        <tr key={env.name}>
                          <td className="py-3 px-4 font-mono text-[#0B4C8C]">{env.name}</td>
                          <td className="py-3 px-4 capitalize text-[#4A5B70]">
                            {env.scope.replace(/_/g, ' ')}
                          </td>
                          <td className="py-3 px-4">
                            {env.configured ? (
                              <span className="font-medium text-[#0E5132]">Configured</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[#991B1B] font-medium">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>Missing</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#4A5B70]">{env.where}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. Products, Pricing & Stock */}
          {tab === 'products' && (
            <div className="space-y-4">
              {overview.products.map((product) => (
                <ProductAdminRow
                  key={product.id}
                  product={product}
                  onSaveVariant={handleSaveVariant}
                />
              ))}
            </div>
          )}

          {/* 3. Image Inventory */}
          {tab === 'images' && (
            <div className="space-y-4">
              {overview.imageInventory.map((img) => (
                <ImageInventoryRow
                  key={img.id}
                  item={img}
                  onSave={async (url, altText, approvalStatus, attributionRecord) => {
                    await api.adminUpdateProductImage(
                      img.productId,
                      {
                        imageId: img.id,
                        url: url || null,
                        altText,
                        approvalStatus,
                        attributionRecord,
                      },
                      authToken
                    );
                    notify(`Updated image record ${img.assetCode}.`);
                    await loadOverview();
                    onStoreChanged();
                  }}
                />
              ))}
            </div>
          )}

          {/* 4. Shipping Destinations */}
          {tab === 'shipping' && (
            <div className="overflow-x-auto bg-white border border-[#D4DEEA] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F8FB] border-b border-[#D4DEEA] text-[#3B4C62]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Destination</th>
                    <th className="py-3 px-4 font-semibold">Currency</th>
                    <th className="py-3 px-4 font-semibold">Base Shipping</th>
                    <th className="py-3 px-4 font-semibold">VAT / Tax</th>
                    <th className="py-3 px-4 font-semibold">Online Checkout</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {overview.shippingZones.map((zone) => (
                    <tr key={zone.countryCode}>
                      <td className="py-3.5 px-4 font-medium text-[#0B4C8C]">
                        {zone.countryName} ({zone.countryCode})
                      </td>
                      <td className="py-3.5 px-4 font-mono">{zone.currencyCode}</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">
                        {formatMinorMoney(zone.baseShippingMinor, zone.currencyCode)}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">
                        {(zone.vatRateBps / 100).toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4">
                        {zone.onlineCheckoutEnabled ? (
                          <span className="font-medium text-[#0E5132]">Enabled</span>
                        ) : (
                          <span className="text-[#556478]">Blocked (Quote Only)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleShippingZone(zone)}
                          className="px-3 py-1.5 rounded border border-[#C6D3E3] text-[#0B4C8C] hover:bg-[#F3F6FA]"
                        >
                          {zone.onlineCheckoutEnabled ? 'Disable Checkout' : 'Enable Checkout'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. Orders & Refunds */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {overview.orders.length === 0 ? (
                <p className="text-sm text-[#556478] bg-white border border-[#D4DEEA] rounded-lg p-8 text-center">
                  No orders created yet.
                </p>
              ) : (
                overview.orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#D4DEEA] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-sm font-semibold text-[#0B4C8C]">
                        {order.orderNumber} &middot; {formatMinorMoney(order.totalMinor, order.currencyCode)}
                      </p>
                      <p className="text-xs text-[#4A5B70]">
                        {order.customerName} ({order.customerEmail}) &middot; Destination:{' '}
                        {order.destinationCountry} &middot; Provider: {order.paymentProvider}
                      </p>
                      <p className="text-xs text-[#556478]">
                        Status: <strong className="capitalize">{order.status.replace(/_/g, ' ')}</strong>
                        {order.payment?.providerReference
                          ? ` · Ref: ${order.payment.providerReference}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Update status for ${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) => handleUpdateOrderStatus(order, e.target.value as OrderStatus)}
                        className="h-9 px-2.5 rounded border border-[#C6D3E3] text-xs bg-white"
                      >
                        <option value="awaiting_payment">Awaiting Payment</option>
                        <option value="paid">Paid</option>
                        <option value="processing">Processing</option>
                        <option value="dispatched">Dispatched</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="disputed">Disputed</option>
                      </select>
                      {order.status !== 'refunded' && (
                        <button
                          type="button"
                          onClick={() => handleFullRefund(order)}
                          className="h-9 px-3 rounded border border-[#FCA5A5] text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                        >
                          Issue Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 6. Enquiries */}
          {tab === 'enquiries' && (
            <div className="space-y-4">
              {overview.enquiries.length === 0 ? (
                <p className="text-sm text-[#556478] bg-white border border-[#D4DEEA] rounded-lg p-8 text-center">
                  No enquiries submitted yet.
                </p>
              ) : (
                overview.enquiries.map((enq) => (
                  <div key={enq.id} className="bg-white border border-[#D4DEEA] rounded-lg p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-mono text-xs font-semibold text-[#0B4C8C]">
                        {enq.referenceCode} &middot; {enq.contactName} ({enq.email})
                      </p>
                      <select
                        aria-label={`Status for ${enq.referenceCode}`}
                        value={enq.status}
                        onChange={async (e) => {
                          await api.adminUpdateEnquiryStatus(
                            enq.id,
                            e.target.value as Enquiry['status'],
                            authToken
                          );
                          notify(`Updated enquiry ${enq.referenceCode}.`);
                          await loadOverview();
                        }}
                        className="h-8 px-2.5 rounded border border-[#C6D3E3] text-xs bg-white"
                      >
                        <option value="new">New</option>
                        <option value="in_review">In Review</option>
                        <option value="quoted">Quoted</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                    <p className="text-sm text-[#3D4E63]">{enq.message}</p>
                    {enq.requestedItems.length > 0 && (
                      <p className="text-xs text-[#556478]">
                        Items:{' '}
                        {enq.requestedItems.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 7. Editable Policy Pages */}
          {tab === 'policies' && (
            <form onSubmit={handleSavePolicy} className="bg-white border border-[#D4DEEA] rounded-lg p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pol-select" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Select Policy Page
                  </label>
                  <select
                    id="pol-select"
                    value={selectedPolicySlug}
                    onChange={(e) => {
                      const slug = e.target.value;
                      setSelectedPolicySlug(slug);
                      const found = overview.cmsPages.find((p) => p.slug === slug);
                      if (found) {
                        setPolicyDraft(found.contentMarkdown);
                        setPolicyApproval(found.approvalStatus);
                      }
                    }}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    {overview.cmsPages.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pol-status" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                    Business Legal Approval Status
                  </label>
                  <select
                    id="pol-status"
                    value={policyApproval}
                    onChange={(e) => setPolicyApproval(e.target.value as CmsPage['approvalStatus'])}
                    className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                  >
                    <option value="draft_pending_legal_review">Draft — Pending Legal Review</option>
                    <option value="approved_by_business">Approved by Business</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="pol-content" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                  Policy Content (Markdown sections supported)
                </label>
                <textarea
                  id="pol-content"
                  rows={10}
                  value={policyDraft}
                  onChange={(e) => setPolicyDraft(e.target.value)}
                  className="w-full p-3 rounded-md border border-[#C6D3E3] text-sm font-mono"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-[#0B4C8C] text-white text-xs font-medium hover:bg-[#0B4C8C]"
              >
                Save Policy Page
              </button>
            </form>
          )}

          {/* 8. Audit Trail */}
          {tab === 'audit' && (
            <div className="bg-white border border-[#D4DEEA] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E9F2]">
                <h2 className="font-display text-base font-semibold text-[#0B4C8C]">
                  Administrative Audit Trail
                </h2>
              </div>
              {overview.auditEvents.length === 0 ? (
                <p className="p-6 text-xs text-[#556478]">No audit events recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[#EDF1F7] text-xs">
                  {overview.auditEvents.map((ev) => (
                    <li key={ev.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-[#0B4C8C]">{ev.action}</span>
                        <span className="text-[#556478]">
                          {' '}
                          &middot; {ev.entityType}
                          {ev.entityId ? ` (${ev.entityId})` : ''}
                        </span>
                        <p className="text-[#4A5B70] mt-0.5">
                          Actor: {ev.actorEmail || 'system'} ({ev.actorRole || 'system'})
                        </p>
                      </div>
                      <span className="font-mono text-[#556478] shrink-0">
                        {new Date(ev.createdAt).toLocaleString('en-GB')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ProductAdminRow({
  product,
  onSaveVariant,
}: {
  product: Product;
  onSaveVariant: (
    product: Product,
    variantId: string,
    pricePounds: string,
    qty: string,
    onlineEnabled: boolean
  ) => Promise<void>;
}) {
  const first = product.variants[0];
  const [priceStr, setPriceStr] = useState(
    first?.priceMinor !== null && first?.priceMinor !== undefined
      ? (first.priceMinor / 100).toFixed(2)
      : ''
  );
  const [qtyStr, setQtyStr] = useState(String(first?.quantityAvailable ?? 0));
  const [onlineEnabled, setOnlineEnabled] = useState(product.onlineSaleEnabled);

  useEffect(() => {
    setPriceStr(
      first?.priceMinor !== null && first?.priceMinor !== undefined
        ? (first.priceMinor / 100).toFixed(2)
        : ''
    );
    setQtyStr(String(first?.quantityAvailable ?? 0));
    setOnlineEnabled(product.onlineSaleEnabled);
  }, [first?.priceMinor, first?.quantityAvailable, product.onlineSaleEnabled]);

  return (
    <div className="bg-white border border-[#D4DEEA] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <p className="font-display text-sm font-semibold text-[#0B4C8C]">{product.name}</p>
        <p className="text-xs text-[#556478] font-mono mt-0.5">
          {product.sku} &middot; {product.categoryName} &middot; Primary variant: {first?.sku}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-1.5">
          <span className="text-[#4A5B70]">Price (GBP)</span>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="Quote"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            className="w-24 h-9 px-2 rounded border border-[#C6D3E3] font-mono"
          />
        </label>
        <label className="flex items-center gap-1.5">
          <span className="text-[#4A5B70]">Stock</span>
          <input
            type="number"
            min="0"
            value={qtyStr}
            onChange={(e) => setQtyStr(e.target.value)}
            className="w-20 h-9 px-2 rounded border border-[#C6D3E3] font-mono"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={onlineEnabled}
            onChange={(e) => setOnlineEnabled(e.target.checked)}
          />
          <span>Online Sale Enabled</span>
        </label>
        <button
          type="button"
          onClick={() => first && onSaveVariant(product, first.id, priceStr, qtyStr, onlineEnabled)}
          className="h-9 px-3.5 rounded bg-[#0B4C8C] text-white font-medium hover:bg-[#0B4C8C]"
        >
          Save
        </button>
      </div>
    </div>
  );
}

function ImageInventoryRow({
  item,
  onSave,
}: {
  item: {
    id: string;
    assetCode: string;
    productName: string;
    url: string | null;
    altText: string;
    approvalStatus: string;
    attributionRecord: string | null;
    requiredShotNotes: string;
  };
  onSave: (
    url: string,
    altText: string,
    approvalStatus: 'needed' | 'pending_review' | 'approved' | 'archived',
    attributionRecord: string
  ) => Promise<void>;
}) {
  const [url, setUrl] = useState(item.url || '');
  const [altText, setAltText] = useState(item.altText);
  const [status, setStatus] = useState<'needed' | 'pending_review' | 'approved' | 'archived'>(
    (item.approvalStatus as 'needed' | 'pending_review' | 'approved' | 'archived') || 'needed'
  );
  const [attribution, setAttribution] = useState(item.attributionRecord || '');

  return (
    <div className="bg-white border border-[#D4DEEA] rounded-lg p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-semibold text-[#0B4C8C]">{item.assetCode}</p>
          <p className="font-display text-sm font-semibold text-[#0B4C8C]">{item.productName}</p>
          <p className="text-xs text-[#556478] mt-0.5">{item.requiredShotNotes}</p>
        </div>
        <span className="text-xs font-medium text-[#0B4C8C] capitalize">
          Status: {status.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Approved HTTPS / Supabase Storage image URL..."
          className="md:col-span-4 h-9 px-3 rounded border border-[#C6D3E3]"
        />
        <input
          type="text"
          value={altText}
          onChange={(e) => setAltText(e.target.value)}
          placeholder="Verified descriptive alt text"
          className="md:col-span-3 h-9 px-3 rounded border border-[#C6D3E3]"
        />
        <input
          type="text"
          value={attribution}
          onChange={(e) => setAttribution(e.target.value)}
          placeholder="Licensing / permission record"
          className="md:col-span-2 h-9 px-3 rounded border border-[#C6D3E3]"
        />
        <select
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as 'needed' | 'pending_review' | 'approved' | 'archived')
          }
          className="md:col-span-2 h-9 px-2 rounded border border-[#C6D3E3] bg-white"
        >
          <option value="needed">Image Needed</option>
          <option value="pending_review">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="archived">Archived</option>
        </select>
        <button
          type="button"
          onClick={() => onSave(url, altText, status, attribution)}
          className="md:col-span-1 h-9 px-3 rounded bg-[#0B4C8C] text-white font-medium hover:bg-[#0B4C8C]"
        >
          Save
        </button>
      </div>
    </div>
  );
}
