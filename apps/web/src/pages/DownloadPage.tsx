import { Download, Monitor, Smartphone, Terminal } from 'lucide-react';

const APK_VERSION = '1.1.0';
const APK_HREF = `/downloads/dobby-vpn-${APK_VERSION}.apk`;

const PLATFORMS = [
  {
    icon: Smartphone,
    name: 'Android APK',
    status: `v${APK_VERSION}`,
    desc: 'Install the DobbyVPN Flutter client. Sign in with email OTP, pick a server, and connect.',
    action: 'download-apk' as const,
  },
  {
    icon: Smartphone,
    name: 'iOS (NetworkExtension)',
    status: 'Coming soon',
    desc: 'iPhone & iPad client powered by WireGuardKit.',
    action: 'disabled' as const,
  },
  {
    icon: Monitor,
    name: 'Windows / macOS / Linux',
    status: 'WireGuard config',
    desc: 'Download a .conf from the User Dashboard and import it into the official WireGuard client.',
    action: 'dashboard' as const,
  },
];

interface DownloadPageProps {
  onOpenDashboard: () => void;
}

export function DownloadPage({ onOpenDashboard }: DownloadPageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white sm:text-4xl">Download Dobby VPN</h1>
      <p className="mt-2 max-w-2xl text-slate-400">
        Get the Android APK {APK_VERSION}, or use a WireGuard config from your dashboard on desktop.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PLATFORMS.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.name} className="flex flex-col rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
              <div className="flex items-center justify-between">
                <Icon className="h-7 w-7 text-[#ff6a00]" />
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  {p.status}
                </span>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{p.name}</h2>
              <p className="mt-2 flex-1 text-sm text-slate-400">{p.desc}</p>
              {p.action === 'download-apk' ? (
                <a
                  href={APK_HREF}
                  download={`dobby-vpn-${APK_VERSION}.apk`}
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff6a00] py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff7b1c]"
                >
                  <Download className="h-4 w-4" />
                  Download APK {APK_VERSION}
                </a>
              ) : (
                <button
                  type="button"
                  disabled={p.action === 'disabled'}
                  onClick={p.action === 'dashboard' ? onOpenDashboard : undefined}
                  className="mt-6 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:border-[#ff6a00]/60 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {p.action === 'dashboard' ? 'Open Dashboard' : 'Not available yet'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-2xl border border-slate-800 bg-[#0b1220] p-6">
        <div className="flex items-center gap-2 text-[#ff6a00]">
          <Terminal className="h-5 w-5" />
          <h3 className="font-semibold text-white">Install Android APK {APK_VERSION}</h3>
        </div>
        <ol className="mt-3 list-inside list-decimal space-y-1.5 text-sm text-slate-300">
          <li>
            Download{' '}
            <a className="text-[#ff9e5e] underline" href={APK_HREF}>
              dobby-vpn-{APK_VERSION}.apk
            </a>
            .
          </li>
          <li>Allow installs from this browser or unknown sources on your phone.</li>
          <li>Open the APK, install DobbyVPN, then sign in with your email OTP.</li>
        </ol>
      </div>
    </div>
  );
}
