import { Ban, Laptop, Network, ShieldAlert, Zap } from 'lucide-react';

const FEATURES = [
  {
    icon: Zap,
    title: 'WireGuard Protocol',
    desc: 'Modern ChaCha20-Poly1305 encryption with ~4,000 lines of auditable protocol code and sub-second reconnects.',
  },
  {
    icon: ShieldAlert,
    title: 'Kill Switch Protection',
    desc: 'Blocks unencrypted traffic automatically if the VPN tunnel drops unexpectedly on desktop or mobile.',
  },
  {
    icon: Network,
    title: 'Split Tunneling',
    desc: 'Route local banking or UPI apps directly while sending international or public-Wi-Fi traffic through the VPN.',
  },
  {
    icon: Ban,
    title: 'Ad & Tracker DNS Filtering',
    desc: 'Optional DNS-level filtering blocks known ad and telemetry domains before a connection is even opened.',
  },
  {
    icon: Laptop,
    title: 'Multi-Device Support',
    desc: 'Manage up to 5 simultaneous devices on Pro plans, with downloadable WireGuard .conf files for each device.',
  },
];

export function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
          Features engineered for daily reliability
        </h1>
        <p className="mt-3 text-slate-400">
          Every feature is designed around WireGuard performance and straightforward control over your devices.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-800 bg-[#0b1220] p-6 transition hover:border-emerald-500/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
