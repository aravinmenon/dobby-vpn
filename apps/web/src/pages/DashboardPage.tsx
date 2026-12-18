import {
  Activity,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  History,
  KeyRound,
  Laptop,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  api,
  type AdminUserRow,
  type AuditLogRow,
  type AuthSession,
  type Subscription,
  type VpnDevice,
  type VpnNode,
} from '../api/client';

interface DashboardPageProps {
  session: AuthSession | null;
  onSessionChange: (session: AuthSession | null) => void;
  refreshTrigger: number;
}

export function DashboardPage({
  session,
  onSessionChange,
  refreshTrigger,
}: DashboardPageProps) {
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [nodes, setNodes] = useState<VpnNode[]>([]);
  const [devices, setDevices] = useState<VpnDevice[]>([]);
  const [savedConfigs, setSavedConfigs] = useState<Record<string, string>>({});
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceNodeId, setNewDeviceNodeId] = useState('');
  const [deviceBusy, setDeviceBusy] = useState(false);

  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [adminNodes, setAdminNodes] = useState<VpnNode[]>([]);
  const [adminBusyId, setAdminBusyId] = useState<string | null>(null);

  const isApproved = session?.user.approvalStatus === 'APPROVED';
  const isAdmin = session?.user.role === 'ADMIN';

  useEffect(() => {
    api
      .getNodes()
      .then((res) => {
        setNodes(res.nodes);
        if (res.nodes.length > 0) {
          setNewDeviceNodeId((prev) => prev || res.nodes[0].id);
        }
      })
      .catch(() => setNodes([]));
  }, []);

  useEffect(() => {
    if (!session) {
      setSubscription(null);
      setDevices([]);
      setAdminUsers([]);
      return;
    }

    if (isApproved) {
      setSubLoading(true);
      Promise.all([
        api.getSubscription(session.accessToken).catch(() => ({ subscription: null })),
        api.getDevices(session.accessToken).catch(() => ({ devices: [] })),
      ])
        .then(([subRes, devRes]) => {
          setSubscription(subRes.subscription);
          setDevices(devRes.devices);
        })
        .finally(() => setSubLoading(false));
    }

    if (isAdmin) {
      Promise.all([
        api.getAdminUsers(session.accessToken).catch(() => ({ users: [] })),
        api.getAdminAuditLogs(session.accessToken).catch(() => ({ logs: [] })),
        api.getAdminNodes(session.accessToken).catch(() => ({ nodes: [] })),
      ]).then(([uRes, lRes, nRes]) => {
        setAdminUsers(uRes.users);
        setAuditLogs(lRes.logs);
        setAdminNodes(nRes.nodes);
      });
    }
  }, [session, isApproved, isAdmin, refreshTrigger]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    setDevOtpHint(null);
    try {
      const res = await api.requestOtp(email.trim());
      setOtpSent(true);
      if (res.devOtp) {
        setDevOtpHint(res.devOtp);
        setCode(res.devOtp);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not send OTP');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const nextSession = await api.verifyOtp(email.trim(), code.trim());
      onSessionChange(nextSession);
      setOtpSent(false);
      setCode('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRefreshProfile = async () => {
    if (!session) return;
    try {
      const res = await api.me(session.accessToken);
      onSessionChange({ ...session, user: res.user });
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    if (session?.refreshToken) {
      await api.logout(session.refreshToken).catch(() => undefined);
    }
    onSessionChange(null);
  };

  const handleUpgrade = async (planCode: string) => {
    if (!session) return;
    setActionMsg(null);
    setActionError(null);
    try {
      const res = await api.checkout(session.accessToken, planCode, 'INR');
      setSubscription(res.subscription);
      setActionMsg(
        `Upgraded to ${res.subscription.plan.name} (Order ${res.payment.orderId}).`,
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Checkout failed');
    }
  };

  const maxDevices = subscription?.plan.maxDevices ?? 1;

  const triggerDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !newDeviceName.trim() || !newDeviceNodeId) return;
    setDeviceBusy(true);
    setActionMsg(null);
    setActionError(null);
    try {
      const res = await api.createDevice(
        session.accessToken,
        newDeviceName.trim(),
        newDeviceNodeId,
      );
      setDevices((prev) => [res.device, ...prev]);
      setSavedConfigs((prev) => ({ ...prev, [res.device.id]: res.config }));
      setNewDeviceName('');
      setActionMsg(
        `Device "${res.device.deviceName}" registered (${res.device.assignedIp}). Click Download .conf to save its WireGuard config.`,
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to register device');
    } finally {
      setDeviceBusy(false);
    }
  };

  const handleDeleteDevice = async (id: string) => {
    if (!session) return;
    setActionError(null);
    try {
      await api.deleteDevice(session.accessToken, id);
      setDevices((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove device');
    }
  };

  const handleSetApproval = async (
    userId: string,
    status: 'APPROVED' | 'REJECTED',
  ) => {
    if (!session) return;
    setAdminBusyId(userId);
    try {
      await api.setUserApproval(session.accessToken, userId, status);
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, approvalStatus: status } : u)),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update approval');
    } finally {
      setAdminBusyId(null);
    }
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 sm:px-6">
        <div className="rounded-3xl border border-white/10 bg-[#111111] p-7 shadow-2xl shadow-orange-500/10">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff6a00]/15 text-[#ff6a00]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">
            Sign in to Dobby<span className="text-[#ff6a00]">VPN</span>
          </h1>
          <p className="mt-1.5 text-sm text-neutral-400">
            Login with your email to access the VPN, pricing, and devices.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {authError}
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300">Email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#ff6a00]"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-[#ff6a00] py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/20 hover:bg-[#ff7b1c] disabled:opacity-60"
              >
                {authBusy ? 'Sending...' : 'Send 6-Digit OTP'}
              </button>
              <div className="border-t border-white/10 pt-3">
                <p className="mb-2 text-[11px] font-medium text-neutral-400">
                  Quick test accounts (dev):
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEmail('admin@dobbyvpn.example')}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-orange-300 hover:border-[#ff6a00]/60"
                  >
                    Fill Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmail('user@dobbyvpn.example')}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-emerald-300 hover:border-emerald-500/50"
                  >
                    Fill Test User
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs text-orange-200">
                OTP sent to <strong>{email}</strong>.
                {devOtpHint ? (
                  <span>
                    {' '}
                    Use code: <strong className="font-mono">{devOtpHint}</strong>
                    <span className="text-orange-300/80"> (console OTP — email SMTP is unavailable on this host)</span>
                  </span>
                ) : (
                  <span> Check your email for the 6-digit code.</span>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-300">6-digit code</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-center font-mono text-lg tracking-widest text-white outline-none focus:border-[#ff6a00]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="w-1/3 rounded-xl border border-white/15 py-2.5 text-xs font-semibold text-neutral-300"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-2/3 rounded-xl bg-[#ff6a00] py-2.5 text-sm font-bold text-white hover:bg-[#ff7b1c] disabled:opacity-60"
                >
                  {authBusy ? 'Verifying...' : 'Verify & Sign In'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Pending / Rejected Approval Screen
  if (!isApproved) {
    const isRejected = session.user.approvalStatus === 'REJECTED';
    return (
      <div className="mx-auto max-w-lg px-4 py-20 sm:px-6">
        <div className="rounded-3xl border border-slate-800 bg-[#0b1220] p-8 text-center shadow-2xl">
          <div
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
              isRejected ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            {isRejected ? <XCircle className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">
            {isRejected ? 'Access Declined' : 'Pending Admin Approval'}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Signed in as <strong className="text-slate-200">{session.user.email}</strong>.
            {isRejected
              ? ' An administrator declined access for this account.'
              : ' An administrator must approve your account before pricing, plans, and WireGuard keys are unlocked.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleRefreshProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ff6a00] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#ff7b1c]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Status
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            {isAdmin ? 'Admin & User Dashboard' : 'VPN Dashboard'}
          </h1>
          <p className="text-sm text-slate-400">
            Signed in as {session.user.email} •{' '}
            <span className="text-emerald-400">Approved ({session.user.role})</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {actionMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {actionMsg}
        </div>
      )}
      {actionError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {actionError}
        </div>
      )}

      {/* Admin User Approvals Panel */}
      {isAdmin && (
        <div className="rounded-2xl border border-cyan-500/30 bg-[#0b1220] p-6">
          <div className="flex items-center gap-2 text-cyan-400">
            <UserCheck className="h-5 w-5" />
            <h2 className="font-semibold text-white">Admin — User Approvals</h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {adminUsers.map((u) => (
                  <tr key={u.id} className="text-slate-200">
                    <td className="py-2.5 pr-4 font-medium">{u.email}</td>
                    <td className="py-2.5 pr-4">{u.role}</td>
                    <td className="py-2.5 pr-4">{u.activePlan}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          u.approvalStatus === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : u.approvalStatus === 'REJECTED'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {u.approvalStatus}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {u.role !== 'ADMIN' && (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={adminBusyId === u.id || u.approvalStatus === 'APPROVED'}
                            onClick={() => handleSetApproval(u.id, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={adminBusyId === u.id || u.approvalStatus === 'REJECTED'}
                            onClick={() => handleSetApproval(u.id, 'REJECTED')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-300 hover:bg-rose-500/30 disabled:opacity-40"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Live Server Map & Audit Logs */}
      {isAdmin && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
            <div className="flex items-center gap-2 text-[#ff6a00]">
              <Activity className="h-5 w-5" />
              <h2 className="font-semibold text-white">Live Server Load</h2>
            </div>
            <div className="mt-4 space-y-3">
              {adminNodes.map((n) => (
                <div key={n.id} className="rounded-xl border border-white/10 bg-black/50 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      {n.name} ({n.city}, {n.countryCode})
                    </span>
                    <span className="font-mono text-orange-300">
                      {n.activePeers}/{n.maxPeers} peers ({n.loadPercent}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-[#ff6a00]"
                      style={{ width: `${Math.max(4, n.loadPercent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
            <div className="flex items-center gap-2 text-[#ff6a00]">
              <History className="h-5 w-5" />
              <h2 className="font-semibold text-white">Admin Audit Logs</h2>
            </div>
            <div className="mt-4 max-h-56 space-y-2 overflow-y-auto text-xs">
              {auditLogs.length === 0 ? (
                <p className="text-neutral-400">No admin actions recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-white/10 bg-black/50 px-3 py-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-orange-300">{log.action}</span>
                      <span className="text-[10px] text-neutral-500">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="mt-0.5 text-neutral-300">{log.details}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Plan & Billing */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400">
              <CreditCard className="h-5 w-5" />
              <h2 className="font-semibold text-white">Subscription & Plan</h2>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
              {subLoading ? 'Loading...' : subscription ? subscription.plan.name : 'Free Tier (Default)'}
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-xs text-slate-400">Device Limit</div>
              <div className="mt-1 text-lg font-bold text-white">
                {devices.length} / {maxDevices}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-xs text-slate-400">Server Tier</div>
              <div className="mt-1 text-lg font-bold text-white">
                {subscription?.plan.serverTier ?? 'STANDARD'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-xs text-slate-400">Renewal</div>
              <div className="mt-1 text-sm font-semibold text-white">
                {subscription?.currentPeriodEnd
                  ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
                  : 'Free / No Expiry'}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleUpgrade('PRO_MONTHLY')}
              className="rounded-xl bg-[#ff6a00] px-4 py-2 text-xs font-bold text-white hover:bg-[#ff7b1c]"
            >
              Upgrade Pro Monthly (₹299)
            </button>
            <button
              type="button"
              onClick={() => handleUpgrade('PRO_YEARLY')}
              className="rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-2 text-xs font-semibold text-orange-300 hover:bg-orange-500/20"
            >
              Upgrade Pro Yearly (₹2,399)
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
          <div className="flex items-center gap-2 text-cyan-400">
            <Shield className="h-5 w-5" />
            <h2 className="font-semibold text-white">Account Security</h2>
          </div>
          <p className="mt-3 text-sm text-slate-400">
            Your session is secured with short-lived JWT access tokens and rotating refresh tokens.
          </p>
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
            Role: <strong className="text-white">{session.user.role}</strong>
          </div>
        </div>
      </div>

      {/* Devices & WireGuard Configs */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-emerald-400">
            <Laptop className="h-5 w-5" />
            <h2 className="font-semibold text-white">Devices & WireGuard Configs</h2>
          </div>
          <span className="text-xs text-slate-400">
            {devices.length} of {maxDevices} slots used
          </span>
        </div>

        <form onSubmit={handleAddDevice} className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={newDeviceName}
            onChange={(e) => setNewDeviceName(e.target.value)}
            placeholder="Device name (e.g. Pixel 9, Work Mac)"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-500"
          />
          <select
            value={newDeviceNodeId}
            onChange={(e) => setNewDeviceNodeId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
          >
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} — {n.city}, {n.countryCode} ({n.tier})
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={deviceBusy || devices.length >= maxDevices || nodes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6a00] px-4 py-2 text-sm font-bold text-white hover:bg-[#ff7b1c] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {deviceBusy ? 'Generating...' : 'Add Device'}
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {devices.length === 0 ? (
            <p className="text-sm text-slate-400">
              No devices registered yet. Add a device above to generate a WireGuard keypair and .conf file.
            </p>
          ) : (
            devices.map((dev) => {
              const conf = savedConfigs[dev.id];
              return (
                <div
                  key={dev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{dev.deviceName}</div>
                    <div className="text-xs text-slate-400">
                      {dev.node.name} ({dev.node.city}, {dev.node.countryCode}) • Tunnel IP{' '}
                      {dev.assignedIp}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {conf && (
                      <button
                        type="button"
                        onClick={() => triggerDownload(`dobby-${dev.node.countryCode.toLowerCase()}.conf`, conf)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:border-emerald-500/50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download .conf
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteDevice(dev.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                      aria-label="Remove device"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
