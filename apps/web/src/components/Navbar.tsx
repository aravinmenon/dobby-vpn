import { LogOut, ShieldCheck } from 'lucide-react';
import { DobbyLogo } from './DobbyLogo';

export type PageId = 'home' | 'dashboard' | 'download';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  apiOnline: boolean | null;
  isLoggedIn: boolean;
  isApproved: boolean;
  isAdmin: boolean;
  onLogout: () => void;
}

export function Navbar({
  activePage,
  onNavigate,
  apiOnline,
  isLoggedIn,
  isApproved,
  isAdmin,
  onLogout,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080808]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate(isLoggedIn && isApproved ? 'home' : 'dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <DobbyLogo size={34} />
          <div className="flex items-center gap-2">
            <span className="text-lg font-extrabold tracking-tight text-white">
              Dobby<span className="text-[#ff6a00]">VPN</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-neutral-300">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiOnline === true
                    ? 'bg-emerald-400'
                    : apiOnline === false
                      ? 'bg-rose-400'
                      : 'bg-amber-400'
                }`}
              />
              {apiOnline === true ? 'Live' : apiOnline === false ? 'Offline' : '...'}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2.5">
          {isLoggedIn && isApproved && (
            <button
              type="button"
              onClick={() => onNavigate('download')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                activePage === 'download'
                  ? 'border-[#ff6a00]/60 bg-[#ff6a00]/15 text-orange-200'
                  : 'border-white/15 bg-white/5 text-neutral-200 hover:border-[#ff6a00]/50'
              }`}
            >
              Download APK
            </button>
          )}

          {isLoggedIn && isApproved && isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate(activePage === 'dashboard' ? 'home' : 'dashboard')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3.5 py-2 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/20"
            >
              <ShieldCheck className="h-4 w-4" />
              {activePage === 'dashboard' ? 'Back to VPN' : 'Admin Approvals'}
            </button>
          )}

          {isLoggedIn && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-neutral-200 transition hover:border-orange-500/50 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
