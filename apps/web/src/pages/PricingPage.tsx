import { Check, Loader2, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type AuthSession, type Plan } from '../api/client';
import type { PageId } from '../components/Navbar';

interface PricingPageProps {
  session: AuthSession | null;
  onNavigate: (page: PageId) => void;
  onSubscriptionUpdated: () => void;
}

export function PricingPage({ session, onNavigate, onSubscriptionUpdated }: PricingPageProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [checkoutMsg, setCheckoutMsg] = useState<string | null>(null);

  const isApproved = session?.user.approvalStatus === 'APPROVED';

  useEffect(() => {
    if (!session || !isApproved) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .getPlans(session.accessToken)
      .then((res) => setPlans(res.plans))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load plans'))
      .finally(() => setLoading(false));
  }, [session, isApproved]);

  if (!session || !isApproved) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
        <div className="rounded-3xl border border-slate-800 bg-[#0b1220] p-8">
          <Lock className="mx-auto h-8 w-8 text-cyan-400" />
          <h1 className="mt-4 text-xl font-bold text-white">Approved Account Required</h1>
          <p className="mt-2 text-sm text-slate-400">
            VPN pricing and plans are visible only to signed-in users approved by an administrator.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="mt-6 rounded-xl bg-gradient-to-r from-[#0097a7] to-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950"
          >
            Go to Sign In / Dashboard
          </button>
        </div>
      </div>
    );
  }

  const formatPrice = (plan: Plan) => {
    if (plan.billingCycle === 'FREE') return currency === 'INR' ? '₹0' : '$0';
    if (currency === 'INR') {
      return `₹${(plan.priceInrPaise / 100).toLocaleString('en-IN')}`;
    }
    return `$${(plan.priceUsdCents / 100).toFixed(2)}`;
  };

  const handleSelectPlan = async (plan: Plan) => {
    setCheckingOut(plan.code);
    setCheckoutMsg(null);
    setError(null);
    try {
      const res = await api.checkout(session.accessToken, plan.code, currency);
      setCheckoutMsg(
        `Activated ${res.subscription.plan.name} via ${res.payment.provider} (${res.payment.orderId}).`,
      );
      onSubscriptionUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setCheckingOut(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">Dobby VPN Plans</h1>
          <p className="mt-2 text-slate-400">
            Pay in INR (UPI via DobbyPay) or USD (PayPal).
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-800 bg-[#0b1220] p-1">
          {(['INR', 'USD'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                currency === c ? 'bg-[#ff6a00] text-white' : 'text-neutral-300 hover:text-white'
              }`}
            >
              {c === 'INR' ? 'INR (₹)' : 'USD ($)'}
            </button>
          ))}
        </div>
      </div>

      {checkoutMsg && (
        <div className="mt-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {checkoutMsg}
        </div>
      )}
      {error && (
        <div className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-16 flex items-center justify-center gap-2 text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading plans...
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const isPopular = plan.code === 'PRO_YEARLY';
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-6 ${
                  isPopular
                    ? 'border-[#ff6a00]/70 bg-gradient-to-b from-[#ff6a00]/15 to-[#111111]'
                    : 'border-white/10 bg-[#111111]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">{plan.name}</h2>
                  {isPopular && (
                    <span className="rounded-full bg-[#ff6a00]/20 px-2.5 py-0.5 text-[11px] font-semibold text-orange-300">
                      Best Value
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-400">{plan.description}</p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">{formatPrice(plan)}</span>
                  <span className="text-xs text-slate-400">
                    {plan.billingCycle === 'FREE'
                      ? '/ forever'
                      : plan.billingCycle === 'MONTHLY'
                        ? '/ month'
                        : '/ year'}
                  </span>
                </div>

                <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-300">
                  {(Array.isArray(plan.features) ? plan.features : []).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={checkingOut === plan.code}
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-8 w-full rounded-xl py-2.5 text-sm font-bold transition ${
                    isPopular
                      ? 'bg-[#ff6a00] text-white hover:bg-[#ff7b1c]'
                      : 'border border-white/15 bg-white/5 text-white hover:border-[#ff6a00]/60'
                  } disabled:opacity-60`}
                >
                  {checkingOut === plan.code ? 'Processing...' : `Activate ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
