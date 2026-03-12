import { Monitor, Signal, Clock, Zap, Command, Sun, Moon, Radio, Shield } from 'lucide-react';
import { useDevices } from '../DeviceContext';
import { useState, useEffect } from 'react';
import { useTheme } from '../theme';

export function StatusStrip() {
  const { devices } = useDevices();
  const current = devices.find(d => d.isCurrent);
  const online = devices.filter(d => d.status === 'online').length;
  const [time, setTime] = useState(new Date());
  const { isDark, toggleMode } = useTheme();
  const [uptick, setUptick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setTime(new Date());
      setUptick(p => p + 1);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const uptime = `${Math.floor(uptick / 3600).toString().padStart(2, '0')}:${Math.floor((uptick % 3600) / 60).toString().padStart(2, '0')}:${(uptick % 60).toString().padStart(2, '0')}`;

  return (
    <header className="relative flex-shrink-0 z-20">
      {/* Glass background */}
      <div className="absolute inset-0 pane-2 rounded-none border-0 border-b border-border" />
      {/* Neon accent line at top */}
      <div
        className="absolute top-0 left-0 right-0 h-[1px]"
        style={{ background: `linear-gradient(90deg, transparent, rgba(var(--accent-rgb),.5), rgba(var(--secondary-rgb),.3), transparent)` }}
      />
      {/* Secondary glow line */}
      <div
        className="absolute top-[1px] left-0 right-0 h-[1px] opacity-50"
        style={{ background: `linear-gradient(90deg, transparent 20%, rgba(var(--accent-rgb),.15), transparent 80%)` }}
      />

      {/* Content */}
      <div className="relative flex items-center justify-between px-2 sm:px-5 h-10 sm:h-11">
        {/* Left: Brand + device */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {/* Logo with neon pulse */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div className="w-5 h-5 rounded-md flex items-center justify-center neon-pulse" style={{ background: `linear-gradient(135deg, rgba(var(--accent-rgb),.3), rgba(var(--secondary-rgb),.3))` }}>
              <span className="text-[9px] font-black text-acc">L</span>
            </div>
            <span className="text-[10px] font-bold tracking-[0.25em] tg hidden sm:inline glitch-text" data-text="LOCUS">LOCUS</span>
          </div>

          {/* Separator */}
          <div className="w-px h-4 hidden sm:block" style={{ background: `linear-gradient(to bottom, transparent, rgba(var(--accent-rgb),.2), transparent)` }} />

          {/* Device with HUD corners */}
          <div className="flex items-center gap-1.5 min-w-0 hud-corners px-1.5 sm:px-2 py-0.5 rounded-sm">
            <Monitor size={10} className="text-acc flex-shrink-0" />
            <span className="text-[8px] sm:text-[9px] text-acc font-bold truncate uppercase tracking-wider max-w-[80px] sm:max-w-none">{current?.name ?? '...'}</span>
            <span className="text-[8px] text-t3 tabular-nums hidden md:inline font-mono">{current?.tailscaleIp ?? ''}</span>
          </div>
        </div>

        {/* Right: Telemetry pills */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          {/* Uptime counter */}
          <div className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded text-[8px] text-t3 tabular-nums font-mono neon-border hud-panel">
            <Radio size={7} className="text-acc anim-pulse" />
            <span>UP {uptime}</span>
          </div>

          {/* Time */}
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded text-[8px] text-t2 tabular-nums font-mono neon-border hud-panel">
            <Clock size={8} />
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>

          {/* Hub status -- compact on mobile */}
          <div className="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-[7px] sm:text-[8px] neon-border hud-panel">
            <Shield size={7} className="text-ok sm:hidden" />
            <Shield size={8} className="text-ok hidden sm:block" />
            <span className="text-ok font-bold tracking-wider hidden sm:inline">HUB</span>
            <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />
          </div>

          {/* Online / Offline -- compact on mobile */}
          <div className="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-[7px] sm:text-[8px] neon-border-sec hud-panel">
            <Signal size={7} className="text-sec sm:hidden" />
            <Signal size={8} className="text-sec hidden sm:block" />
            <span className="text-ok font-bold tabular-nums">{online}</span>
            <span className="text-t3 hidden sm:inline">/</span>
            <span className="text-t3 tabular-nums hidden sm:inline">{devices.length}</span>
          </div>

          {/* Latency */}
          <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded text-[8px] text-t3 neon-border hud-panel">
            <Zap size={8} className="text-amber" />
            <span className="tabular-nums font-mono">0ms</span>
          </div>

          {/* Separator */}
          <div className="w-px h-4 hidden sm:block" style={{ background: `linear-gradient(to bottom, transparent, rgba(var(--accent-rgb),.15), transparent)` }} />

          {/* Light/dark toggle */}
          <button
            onClick={toggleMode}
            className="w-7 h-7 sm:w-7 sm:h-7 rounded flex items-center justify-center text-t3 hover:text-acc hover:bg-surface-2 transition-all neon-border hud-panel"
            title={isDark ? 'Switch to light' : 'Switch to dark'}
          >
            {isDark ? <Sun size={11} /> : <Moon size={11} />}
          </button>

          {/* Cmd+K */}
          <button className="hidden sm:flex items-center gap-1 px-2 py-1 rounded text-[7px] text-t3 hover:text-acc transition-colors neon-border hud-panel font-mono">
            <Command size={8} /> K
          </button>
        </div>
      </div>
    </header>
  );
}
