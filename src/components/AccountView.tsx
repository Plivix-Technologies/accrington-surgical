import { useEffect, useState } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { formatMinorMoney } from '../shared/money.ts';
import type { AuthUser, CustomerType, Enquiry, Order, PublicRuntimeConfig } from '../shared/types.ts';
import { api } from '../lib/api.ts';
import { getBrowserSupabase } from '../lib/supabaseClient.ts';
import { CustomSelect } from './CustomSelect.tsx';
import { AccountHistorySkeleton } from './LoadingSkeleton.tsx';

const CUSTOMER_TYPE_OPTIONS = [
  { value: 'nhs_trust', label: 'NHS Trust' },
  { value: 'private_hospital', label: 'Private Hospital' },
  { value: 'clinic_practice', label: 'Clinical / GP Practice' },
  { value: 'dental_surgery', label: 'Dental Surgery' },
  { value: 'podiatry_clinic', label: 'Podiatry Clinic' },
  { value: 'veterinary', label: 'Veterinary Practice' },
  { value: 'distributor', label: 'Distributor' },
  { value: 'other_unconfirmed', label: 'Other' },
];

interface AccountViewProps {
  runtimeConfig: PublicRuntimeConfig | null;
  authUser: AuthUser | null;
  authToken: string | null;
  initialMode?: 'login' | 'register';
  onAuthSuccess: (user: AuthUser, token: string) => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
}

export function AccountView({
  runtimeConfig,
  authUser,
  authToken,
  initialMode = 'login',
  onAuthSuccess,
  onLogout,
  onOpenAdmin,
}: AccountViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [customerType, setCustomerType] = useState<CustomerType>('clinic_practice');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D4DEEA] pb-6">
          <div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B4C8C]">
              {authUser.fullName || authUser.email}
            </h1>
            <p className="text-sm text-[#4A5B70] mt-0.5">
              {authUser.email}
              {authUser.organizationName ? `, ${authUser.organizationName}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {(authUser.role === 'admin' || authUser.role === 'staff') && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-4 py-2 rounded-md bg-[#0B4C8C] text-white text-xs font-medium hover:bg-[#0B4C8C]"
              >
                Open Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#182433] hover:bg-[#F5F7FA]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Customer Orders */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0B4C8C]">Your orders</h2>
          {!history ? (
            <AccountHistorySkeleton />
          ) : history.orders.length === 0 ? (
            <p className="text-sm text-[#556478] bg-white border border-[#DCE5F0] rounded-xl p-6">
              You haven’t ordered online yet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#D4DEEA] rounded-lg bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6F8FB] border-b border-[#D4DEEA] text-xs text-[#3B4C62]">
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
                      <td className="py-3 px-4 text-xs font-medium text-[#0B4C8C]">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4A5B70]">
                        {new Date(order.createdAt).toLocaleDateString('en-GB')}
                      </td>
                      <td className="py-3 px-4 text-xs">{order.destinationCountry}</td>
                      <td className="py-3 px-4 text-xs capitalize">
                        {order.status.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4 text-right text-xs tabular-nums">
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
          <h2 className="font-display text-lg font-semibold text-[#0B4C8C]">
            Your enquiries
          </h2>
          {!history ? (
            <AccountHistorySkeleton />
          ) : history.enquiries.length === 0 ? (
            <p className="text-sm text-[#556478] bg-white border border-[#DCE5F0] rounded-xl p-6">
              No enquiries yet.
            </p>
          ) : (
            <div className="space-y-3">
              {history.enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="bg-white border border-[#D4DEEA] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-medium text-[#0B4C8C]">
                      {enq.referenceCode}, {enq.enquiryType.replace(/_/g, ' ')}
                    </p>
                    <p className="text-sm text-[#3D4E63] mt-1 line-clamp-2">{enq.message}</p>
                  </div>
                  <span className="text-xs font-medium text-[#0B4C8C] capitalize shrink-0">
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
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <div className="bg-white border border-[#D4DEEA] rounded-lg p-5 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B4C8C]">
            {mode === 'login' ? 'Login' : 'Register'}
          </h1>
          <p className="mt-1 text-sm text-[#556478]">
            {mode === 'login'
              ? 'Log in to see prices and place orders online.'
              : 'Register a free account to see prices and bulk discounts.'}
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-[#F3F6FA] rounded-md">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 min-h-11 py-2 text-sm font-medium rounded ${
              mode === 'login' ? 'bg-white text-[#0B4C8C] shadow-xs' : 'text-[#556478]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 min-h-11 py-2 text-sm font-medium rounded ${
              mode === 'register' ? 'bg-white text-[#0B4C8C] shadow-xs' : 'text-[#556478]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="acc-name" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                  Full name *
                </label>
                <input
                  id="acc-name"
                  autoComplete="name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-12 px-3 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-org" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                  Organisation or practice
                </label>
                <input
                  id="acc-org"
                  autoComplete="organization"
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full h-12 px-3 rounded-md border border-[#C6D3E3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-type" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
                  Type of organisation
                </label>
                <CustomSelect
                  id="acc-type"
                  value={customerType}
                  onChange={(val) => setCustomerType(val as CustomerType)}
                  options={CUSTOMER_TYPE_OPTIONS}
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="acc-email" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
              Email address *
            </label>
            <input
              id="acc-email"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-3 rounded-md border border-[#C6D3E3] text-sm"
            />
          </div>

          <div>
            <label htmlFor="acc-password" className="block text-xs font-semibold text-[#0B4C8C] mb-1.5">
              Password {mode === 'register' ? '(min. 10 characters)' : ''} *
            </label>
            <input
              id="acc-password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              type="password"
              required
              minLength={mode === 'register' ? 10 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 px-3 rounded-md border border-[#C6D3E3] text-sm"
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
            className="w-full py-2.5 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold hover:bg-[#073566] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E6ECF4] flex items-center justify-between text-xs text-[#556478]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0B4C8C]" />
            <span>Private account access</span>
          </span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-[#0B4C8C] font-medium hover:underline cursor-pointer"
          >
            Staff sign in
          </button>
        </div>
      </div>
    </div>
  );
}
