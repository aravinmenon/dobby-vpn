import { Monitor, Smartphone, Terminal } from 'lucide-react';
import type { PageId } from '../components/Navbar';

interface DownloadPageProps {
  onNavigate: (page: PageId) => void;
}

const PLATFORMS = [
  {
    icon: Smartphone,
    name: 'Android (Flutter + WireGuard)',
    status: 'Phase 2 Beta',
    desc: 'Native Android VPNService integration with one-tap connect and split tunneling.',
  },
  {
    icon: Smartphone,
    name: 'iOS (NetworkExtension)',
    status: 'Phase 2 Beta',
    desc: 'iPhone & iPad client powered by WireGuardKit.',
  },
  {
    icon: Monitor,
    name: 'Windows / macOS / Linux',
    status: 'Use WireGuard App Now',
    desc: 'Download your .conf file from the User Dashboard and import it into the official WireGuard client.',
  },
];

export function DownloadPage({ onNavigate }: DownloadPageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white sm:text-4xl">Download Dobby VPN</h1>
      <p className="mt-2 max-w-2xl text-slate-400">
        Connect immediately on desktop or mobile using WireGuard configuration files generated in your
        dashboard, or join our upcoming native app releases.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PLATFORMS.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.name} className="flex flex-col rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
              <div className="flex items-center justify-between">
                <Icon className="h-7 w-7 text-emerald-400" />
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  {p.status}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{p.name}</h2>
              <p className="mt-2 flex-1 text-sm text-slate-400">{p.desc}</p>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="mt-6 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:border-emerald-500/60"
              >
                Get WireGuard Config
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
        <div className="flex items-center gap-2 text-emerald-400">
          <Terminal className="h-5 w-5" />
          <h3 className="font-semibold text-white">Quick WireGuard Setup</h3>
        </div>
        <ol className="mt-3 list-inside list-decimal space-y-1.5 text-sm text-slate-300">
          <li>Sign in to the User Dashboard using your email OTP.</li>
          <li>Add a device and download its `.conf` file.</li>
          <li>Import the `.conf` file into the official WireGuard app for Windows, macOS, Android, or iOS.</li>
        </ol>
      </div>
    </div>
  );
}
