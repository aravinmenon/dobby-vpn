const API_BASE =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD ? '' : 'http://localhost:4000');

export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string;
  priceInrPaise: number;
  priceUsdCents: number;
  billingCycle: 'FREE' | 'MONTHLY' | 'YEARLY';
  maxDevices: number;
  bandwidthLimitGb: number | null;
  serverTier: 'STANDARD' | 'ALL';
  features: string[];
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'ADMIN';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
}

export interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'ADMIN';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedAt: string | null;
  createdAt: string;
  activePlan: string;
  deviceCount: number;
}

export interface AuditLogRow {
  id: string;
  actorEmail: string;
  action: string;
  targetId: string | null;
  details: string | null;
  createdAt: string;
}

export interface Subscription {
  id: string;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PENDING';
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  autoRenew: boolean;
  plan: Plan;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface VpnNode {
  id: string;
  name: string;
  countryCode: string;
  city: string;
  publicIp: string;
  endpointPort: number;
  tier: 'STANDARD' | 'ALL';
  isSimulated: boolean;
  maxPeers: number;
  activePeers: number;
  loadPercent: number;
}

export interface VpnDevice {
  id: string;
  deviceName: string;
  publicKey: string;
  assignedIp: string;
  createdAt: string;
  node: {
    id: string;
    name: string;
    countryCode: string;
    city: string;
    publicIp: string;
    endpointPort: number;
    tier: 'STANDARD' | 'ALL';
  };
}

const SESSION_KEY = 'dobby_vpn_session';

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () => request<{ service: string; status: string; database: string }>('/health'),
  getPlans: (token: string) => request<{ plans: Plan[] }>('/plans', {}, token),
  requestOtp: (email: string) =>
    request<{ message: string; expiresMinutes: number; devOtp?: string }>('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  verifyOtp: (email: string, code: string) =>
    request<AuthSession>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code, deviceName: 'Dobby Web Console' }),
    }),
  me: (token: string) => request<{ user: User }>('/auth/me', {}, token),
  logout: (refreshToken: string) =>
    request<void>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
  getSubscription: (token: string) =>
    request<{ subscription: Subscription | null }>('/subscriptions/me', {}, token),
  checkout: (token: string, planCode: string, currency: 'INR' | 'USD') =>
    request<{ subscription: Subscription; payment: { provider: string; orderId: string; status: string } }>(
      '/subscriptions/checkout',
      {
        method: 'POST',
        body: JSON.stringify({ planCode, currency }),
      },
      token,
    ),
  getNodes: () => request<{ nodes: VpnNode[] }>('/nodes'),
  getDevices: (token: string) => request<{ devices: VpnDevice[] }>('/devices', {}, token),
  createDevice: (token: string, deviceName: string, nodeId: string) =>
    request<{ device: VpnDevice; config: string }>(
      '/devices',
      {
        method: 'POST',
        body: JSON.stringify({ deviceName, nodeId }),
      },
      token,
    ),
  deleteDevice: (token: string, id: string) =>
    request<void>(`/devices/${id}`, { method: 'DELETE' }, token),
  getAdminUsers: (token: string) => request<{ users: AdminUserRow[] }>('/admin/users', {}, token),
  getAdminAuditLogs: (token: string) => request<{ logs: AuditLogRow[] }>('/admin/audit-logs', {}, token),
  getAdminNodes: (token: string) => request<{ nodes: VpnNode[] }>('/admin/nodes', {}, token),
  setUserApproval: (
    token: string,
    userId: string,
    status: 'APPROVED' | 'REJECTED' | 'PENDING',
  ) =>
    request<{ user: User }>(
      `/admin/users/${userId}/approval`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token,
    ),
};
