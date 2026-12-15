import { DobbyLogo } from './DobbyLogo';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#060606] py-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <DobbyLogo size={26} />
          <span className="text-sm font-bold text-white">
            Dobby<span className="text-[#ff6a00]">VPN</span>
          </span>
          <span className="text-xs text-neutral-500">• Unified Black & Orange Platform</span>
        </div>
        <div className="text-xs text-neutral-500">
          © {new Date().getFullYear()} Dobby VPN. Powered by DobbyPay & WireGuard.
        </div>
      </div>
    </footer>
  );
}
