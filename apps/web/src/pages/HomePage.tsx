import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronRight,
  Clock,
  Globe,
  ShieldAlert,
  Wifi,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { SERVER_REGIONS, type ServerRegion } from '../data/vpnContent';

type TunnelState = 'idle' | 'connecting' | 'connected';
type ProfileMode = 'Standard' | 'Streaming' | 'Gaming';

function formatTimer(totalSeconds: number): string {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function SignalBars({ latencyHint }: { latencyHint: string }) {
  const ms = parseInt(latencyHint, 10) || 100;
  const bars = ms < 50 ? 4 : ms < 130 ? 3 : 2;
  return (
    <div className="flex items-end gap-0.5" aria-label={`Latency ${latencyHint}`}>
      {[1, 2, 3, 4].map((lvl) => (
        <span
          key={lvl}
          className={`w-1 rounded-sm ${lvl <= bars ? 'bg-emerald-400' : 'bg-white/15'}`}
          style={{ height: `${lvl * 4 + 3}px` }}
        />
      ))}
    </div>
  );
}

export function HomePage() {
  const [tunnelState, setTunnelState] = useState<TunnelState>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedRegion, setSelectedRegion] = useState<ServerRegion>(SERVER_REGIONS[0]);
  const [autoSelect, setAutoSelect] = useState(true);
  const [showServers, setShowServers] = useState(false);

  // Core + Everyday Privacy Toggles
  const [killSwitch, setKillSwitch] = useState(true);
  const [adBlockDns, setAdBlockDns] = useState(true);
  const [autoWifi, setAutoWifi] = useState(false);
  const [profileMode, setProfileMode] = useState<ProfileMode>('Standard');

  useEffect(() => {
    if (tunnelState !== 'connected') {
      setElapsedSeconds(0);
      return undefined;
    }
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [tunnelState]);

  const handleConnectToggle = () => {
    if (tunnelState === 'connected') {
      setTunnelState('idle');
      return;
    }
    if (tunnelState === 'connecting') return;
    setTunnelState('connecting');
    setTimeout(() => {
      setTunnelState('connected');
    }, 1000);
  };

  return (
    <section className="flex min-h-[calc(100vh-130px)] items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-md overflow-hidden rounded-[2rem] border border-white/15 bg-[#111111] text-white shadow-2xl shadow-orange-500/10">
        {showServers ? (
          <div>
            <div className="flex items-center gap-3 bg-[#ff6a00] px-5 py-4 text-white">
              <button
                type="button"
                onClick={() => setShowServers(false)}
                className="rounded-lg p-1 hover:bg-black/20"
                aria-label="Back to VPN"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <span className="text-base font-extrabold">Select Server</span>
            </div>

            <div className="divide-y divide-white/10 p-3">
              <button
                type="button"
                onClick={() => {
                  setAutoSelect(true);
                  setSelectedRegion(SERVER_REGIONS[0]);
                  setShowServers(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ff6a00]/20 text-[#ff6a00]">
                    <Zap className="h-4 w-4 fill-current" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Auto select</div>
                    <div className="text-[11px] text-neutral-400">Fastest node (Recommended)</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <SignalBars latencyHint="14 ms" />
                  {autoSelect && <Check className="h-4 w-4 text-[#ff6a00]" />}
                </div>
              </button>

              {SERVER_REGIONS.map((region) => {
                const isSelected = !autoSelect && selectedRegion.id === region.id;
                return (
                  <button
                    key={region.id}
                    type="button"
                    onClick={() => {
                      setAutoSelect(false);
                      setSelectedRegion(region);
                      setShowServers(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition hover:bg-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/60 text-xs font-bold text-orange-300">
                        {region.code}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{region.country}</div>
                        <div className="text-[11px] text-neutral-400">
                          {region.city} • {region.latencyHint}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <SignalBars latencyHint={region.latencyHint} />
                      {isSelected && <Check className="h-4 w-4 text-[#ff6a00]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between bg-[#ff6a00] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 fill-white text-white" />
                <span className="text-base font-extrabold tracking-wide">DobbyVPN</span>
              </div>
              <button
                type="button"
                onClick={() => setShowServers(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-xs font-semibold hover:bg-black/35"
              >
                <Globe className="h-3.5 w-3.5" />
                {autoSelect ? 'Auto' : selectedRegion.code} • {selectedRegion.city}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mx-4 mt-4 grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-black/50 p-3 text-center">
              <div>
                <div className="text-[10px] font-medium text-neutral-400">Server</div>
                <div className="mt-1 text-xs font-bold text-orange-300">{selectedRegion.code}</div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-0.5 text-[10px] text-neutral-400">
                  <Clock className="h-3 w-3" /> Duration
                </div>
                <div className="mt-1 font-mono text-xs font-bold text-white">
                  {formatTimer(elapsedSeconds)}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-0.5 text-[10px] text-neutral-400">
                  <ArrowDown className="h-3 w-3 text-[#ff6a00]" /> Down
                </div>
                <div className="mt-1 font-mono text-xs font-bold text-white">
                  {tunnelState === 'connected' ? '48.2M' : '0 B/s'}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-0.5 text-[10px] text-neutral-400">
                  <ArrowUp className="h-3 w-3 text-emerald-400" /> Up
                </div>
                <div className="mt-1 font-mono text-xs font-bold text-white">
                  {tunnelState === 'connected' ? '21.6M' : '0 B/s'}
                </div>
              </div>
            </div>

            <div className="px-6 py-6 text-center">
              <p className="text-sm font-medium text-neutral-300">
                {tunnelState === 'idle' && (
                  <>
                    Hi, we are ready.
                    <br />
                    Tap the button below to start :)
                  </>
                )}
                {tunnelState === 'connecting' && `As Fast As Lightning (${profileMode})...`}
                {tunnelState === 'connected' &&
                  `Protected via ${selectedRegion.city} • ${profileMode} Mode`}
              </p>

              <div className="relative mx-auto my-5 flex h-28 w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/60">
                {tunnelState === 'connecting' && (
                  <div className="absolute inset-0 flex flex-col justify-center gap-2.5 opacity-80">
                    <div className="h-1.5 w-full animate-pulse bg-[#ff6a00]" />
                    <div className="h-1.5 w-full animate-pulse bg-amber-400" />
                    <div className="h-1.5 w-full animate-pulse bg-[#ff6a00]" />
                  </div>
                )}

                <div
                  className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full transition-all duration-300 ${
                    tunnelState === 'connected'
                      ? 'bg-emerald-500/20 ring-4 ring-emerald-500/50'
                      : tunnelState === 'connecting'
                        ? 'scale-110 bg-orange-500/25 ring-4 ring-[#ff6a00]'
                        : 'bg-orange-500/15 ring-2 ring-orange-500/40'
                  }`}
                >
                  <Zap
                    className={`h-10 w-10 transition-transform duration-300 ${
                      tunnelState === 'connected'
                        ? 'fill-emerald-400 text-emerald-400'
                        : tunnelState === 'connecting'
                          ? 'translate-x-1 scale-110 fill-amber-400 text-[#ff6a00]'
                          : 'fill-[#ff6a00] text-[#ff6a00]'
                    }`}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={tunnelState === 'connecting'}
                onClick={handleConnectToggle}
                className={`w-full rounded-full py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-lg transition ${
                  tunnelState === 'connected'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-[#ff6a00] shadow-orange-500/25 hover:bg-[#ff7b1c]'
                } disabled:opacity-70`}
              >
                {tunnelState === 'connected'
                  ? 'CONNECTED • TAP TO STOP'
                  : tunnelState === 'connecting'
                    ? 'CONNECTING...'
                    : 'CONNECT'}
              </button>
            </div>

            {/* Quick Protection & Mode Toggles */}
            <div className="border-t border-white/10 bg-black/50 px-4 py-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-1.5">
                {(['Standard', 'Streaming', 'Gaming'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setProfileMode(m)}
                    className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      profileMode === m
                        ? 'bg-[#ff6a00] text-white'
                        : 'bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setKillSwitch((v) => !v)}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2 font-medium transition ${
                    killSwitch
                      ? 'border-[#ff6a00]/60 bg-[#ff6a00]/15 text-orange-200'
                      : 'border-white/10 bg-white/5 text-neutral-400'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Kill Switch
                </button>
                <button
                  type="button"
                  onClick={() => setAdBlockDns((v) => !v)}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2 font-medium transition ${
                    adBlockDns
                      ? 'border-[#ff6a00]/60 bg-[#ff6a00]/15 text-orange-200'
                      : 'border-white/10 bg-white/5 text-neutral-400'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Ad-Block DNS
                </button>
                <button
                  type="button"
                  onClick={() => setAutoWifi((v) => !v)}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2 font-medium transition ${
                    autoWifi
                      ? 'border-[#ff6a00]/60 bg-[#ff6a00]/15 text-orange-200'
                      : 'border-white/10 bg-white/5 text-neutral-400'
                  }`}
                >
                  <Wifi className="h-3.5 w-3.5" />
                  Auto Wi-Fi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
