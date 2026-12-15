export interface ServerRegion {
  id: string;
  city: string;
  country: string;
  code: string;
  tier: 'STANDARD' | 'ALL';
  latencyHint: string;
  endpointHost: string;
}

export const SERVER_REGIONS: ServerRegion[] = [
  {
    id: 'in-bom',
    city: 'Mumbai',
    country: 'India',
    code: 'IN',
    tier: 'STANDARD',
    latencyHint: '14 ms',
    endpointHost: 'in-bom-01.dobbyvpn.example:51820',
  },
  {
    id: 'sg-sin',
    city: 'Singapore',
    country: 'Singapore',
    code: 'SG',
    tier: 'STANDARD',
    latencyHint: '38 ms',
    endpointHost: 'sg-sin-01.dobbyvpn.example:51820',
  },
  {
    id: 'de-fra',
    city: 'Frankfurt',
    country: 'Germany',
    code: 'DE',
    tier: 'ALL',
    latencyHint: '112 ms',
    endpointHost: 'de-fra-01.dobbyvpn.example:51820',
  },
  {
    id: 'us-nyc',
    city: 'New York',
    country: 'United States',
    code: 'US',
    tier: 'ALL',
    latencyHint: '175 ms',
    endpointHost: 'us-nyc-01.dobbyvpn.example:51820',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'What protocol does Dobby VPN use?',
    a: 'Dobby VPN uses WireGuard for modern cryptography, fast handshake times, and low battery overhead on mobile and desktop.',
  },
  {
    q: 'What data do you store?',
    a: 'We store account email, subscription status, and active WireGuard device public keys needed to route your connection. We do not store your browsing history or DNS query contents.',
  },
  {
    q: 'How can I pay in India or internationally?',
    a: 'DobbyPay supports INR (UPI / Razorpay) for India-first pricing as well as USD (PayPal) for international billing. In local dev mode, DobbyPay runs in mock checkout mode.',
  },
  {
    q: 'How many devices can I connect?',
    a: 'The Free plan supports 1 active device (10 GB/month on Standard nodes). Pro Monthly and Pro Yearly support up to 5 simultaneous devices across all regions.',
  },
];
