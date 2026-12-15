import { useEffect, useState } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { formatMinorMoney } from '../shared/money.ts';
import type { AuthUser, CustomerType, Enquiry, Order, PublicRuntimeConfig } from '../shared/types.ts';
import { api } from '../lib/api.ts';
import { getBrowserSupabase } from '../lib/supabaseClient.ts';

interface AccountViewProps {
  runtimeConfig: PublicRuntimeConfig | null;
  authUser: AuthUser | null;
  authToken: string | null;
  onAuthSuccess: (user: AuthUser, token: string) => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
}

export function AccountView({
  runtimeConfig,
  authUser,
  authToken,
  onAuthSuccess,
  onLogout,
  onOpenAdmin,
}: AccountViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [customerType, setCustomerType] = useState<CustomerType>('nhs_trust');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ orders: Order[]; enquiries: Enquiry[] } | null>(null);

  useEffect(() => {
    if (!authUser || !authToken) {
      setHistory(null);
      return;
    }
    api
      .getAccountHistory(authToken)
      .then(setHistory)
      .catch(() => setHistory({ orders: [], enquiries: [] }));
  }, [authUser, authToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = getBrowserSupabase(runtimeConfig);
      if (supabase) {
        if (mode === 'register') {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: fullName, organization_name: organizationName, customer_type: customerType },
            },
          });
          if (signUpErr) throw new Error(signUpErr.message);
          if (!data.session?.access_token || !data.user) {
            throw new Error('Account created. Please verify your email address before signing in.');
          }
          onAuthSuccess(
            {
              id: data.user.id,
              email: data.user.email || email,
              fullName,
              organizationName,
              customerType,
              role: 'customer',
              authMode: 'supabase',
            },
            data.session.access_token
          );
          return;
        } else {
          const { data, error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
          if (signInErr || !data.session?.access_token) {
            throw new Error(signInErr?.message || 'Invalid email or password.');
          }
          const meRes = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${data.session.access_token}` },
          });
          const meData = (await meRes.json()) as { user: AuthUser | null };
          if (!meData.user) throw new Error('Unable to resolve verified user profile.');
          onAuthSuccess(meData.user, data.session.access_token);
          return;
        }
      }

      // Preview session fallback when Supabase Auth env vars are not yet configured
      const res =
        mode === 'register'
          ? await api.registerCustomer({ email, password, fullName, organizationName, customerType })
          : await api.loginCustomer({ email, password });
      onAuthSuccess(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  if (authUser) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE4EF] pb-6">
          <div>
            <p className="text-xs font-medium text-[#0E3B75]">
              Customer Account &middot; Role: {authUser.role}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2A52]">
              {authUser.fullName || authUser.email}
            </h1>
            <p className="text-sm text-[#4A5B70] mt-0.5">
              {authUser.email}
              {authUser.organizationName ? ` · ${authUser.organizationName}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {(authUser.role === 'admin' || authUser.role === 'staff') && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-4 py-2 rounded-md bg-[#0E3B75] text-white text-xs font-medium hover:bg-[#0B2A52]"
              >
                Open Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#C6D3E3] text-xs font-medium text-[#182433] hover:bg-[#F5F7FA]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Customer Orders */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0B2A52]">Your Order History</h2>
          {!history || history.orders.length === 0 ? (
            <p className="text-sm text-[#556478] bg-[#F8FAFD] border border-[#DCE4EF] rounded-lg p-6">
              No online orders recorded under this account yet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#DCE4EF] rounded-lg bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6F8FB] border-b border-[#DCE4EF] text-xs text-[#3B4C62]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Destination</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {history.orders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 px-4 font-mono text-xs font-medium text-[#0B2A52]">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4A5B70]">
                        {new Date(order.createdAt).toLocaleDateString('en-GB')}
                      </td>
                      <td className="py-3 px-4 text-xs">{order.destinationCountry}</td>
                      <td className="py-3 px-4 text-xs capitalize">
                        {order.status.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        {formatMinorMoney(order.totalMinor, order.currencyCode)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Customer Enquiries */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0B2A52]">
            Your Quotation &amp; Support Enquiries
          </h2>
          {!history || history.enquiries.length === 0 ? (
            <p className="text-sm text-[#556478] bg-[#F8FAFD] border border-[#DCE4EF] rounded-lg p-6">
              No enquiries submitted while signed into this account yet.
            </p>
          ) : (
            <div className="space-y-3">
              {history.enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="bg-white border border-[#DCE4EF] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-mono text-xs font-medium text-[#0B2A52]">
                      {enq.referenceCode} &middot; {enq.enquiryType.replace(/_/g, ' ')}
                    </p>
                    <p className="text-sm text-[#3D4E63] mt-1 line-clamp-2">{enq.message}</p>
                  </div>
                  <span className="text-xs font-medium text-[#0E3B75] capitalize shrink-0">
                    {enq.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white border border-[#DCE4EF] rounded-lg p-7 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-[#0E3B75]">Customer Accounts (Optional)</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2A52]">
            {mode === 'login' ? 'Sign in to your account' : 'Create a customer account'}
          </h1>
          <p className="mt-1.5 text-xs text-[#556478] leading-relaxed">
            {runtimeConfig?.supabaseConfigured
              ? 'Protected by Supabase Authentication and strict PostgreSQL Row Level Security.'
              : 'Preview session mode active (configure NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable Supabase Auth).'}
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-[#F3F6FA] rounded-md">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-medium rounded ${
              mode === 'login' ? 'bg-white text-[#0B2A52] shadow-xs' : 'text-[#556478]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-medium rounded ${
              mode === 'register' ? 'bg-white text-[#0B2A52] shadow-xs' : 'text-[#556478]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="acc-name" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-org" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                  Organisation / NHS Trust / Practice
                </label>
                <input
                  id="acc-org"
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-type" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
                  Organisation Type
                </label>
                <select
                  id="acc-type"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                  className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm bg-white"
                >
                  <option value="nhs_trust">NHS Trust</option>
                  <option value="private_hospital">Private Hospital</option>
                  <option value="clinic_practice">Clinical / GP Practice</option>
                  <option value="dental_surgery">Dental Surgery</option>
                  <option value="podiatry_clinic">Podiatry Clinic</option>
                  <option value="veterinary">Veterinary Practice</option>
                  <option value="distributor">Distributor</option>
                  <option value="other_unconfirmed">Other</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="acc-email" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
              Email Address *
            </label>
            <input
              id="acc-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
            />
          </div>

          <div>
            <label htmlFor="acc-password" className="block text-xs font-semibold text-[#0B2A52] mb-1.5">
              Password {mode === 'register' ? '(min. 10 characters)' : ''} *
            </label>
            <input
              id="acc-password"
              type="password"
              required
              minLength={mode === 'register' ? 10 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-[#C6D3E3] text-sm"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-[#0E3B75] text-white text-sm font-medium hover:bg-[#0B2A52] disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E6ECF4] flex items-center justify-between text-xs text-[#556478]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0E3B75]" />
            <span>Isolated per-customer data access</span>
          </span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-[#0E3B75] font-medium hover:underline"
          >
            Staff &amp; Admin sign in
          </button>
        </div>
      </div>
    </div>
  );
}
