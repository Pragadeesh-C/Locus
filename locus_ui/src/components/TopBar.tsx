import { Monitor, Signal, Clock, Zap } from 'lucide-react';
import { useDevices } from '../DeviceContext';
import { useState, useEffect } from 'react';

export function TopBar() {
  const { devices } = useDevices();
  const current = devices.find((d) => d.isCurrent);
  const onlineCount = devices.filter((d) => d.status === 'online').length;
  const totalCount = devices.length;
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="h-12 glass border-b-0 border-t-0 border-x-0 flex items-center justify-between px-6 flex-shrink-0 relative scan-line">
      {/* Bottom edge glow */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan/10 to-transparent" />

      {/* Left */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Monitor size={12} className="text-cyan" />
          <span className="text-[11px] font-medium text-text-0">{current?.name ?? '...'}</span>
        </div>
        <div className="h-3 w-px bg-glass-border" />
        <span className="text-[10px] text-text-3">{current?.tailscaleIp ?? ''}</span>
        <span className="text-[9px] px-2 py-0.5 rounded-full border border-glass-border text-text-3">
          {current?.os ?? ''}
        </span>
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        <div className="text-[10px] text-text-3 tabular-nums flex items-center gap-1.5">
          <Clock size={10} />
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </div>

        <div className="h-3 w-px bg-glass-border" />

        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          <span className="text-[10px] text-success">HUB</span>
        </div>

        <div className="h-3 w-px bg-glass-border" />

        <div className="flex items-center gap-1.5 text-[10px]">
          <Signal size={10} className="text-purple" />
          <span className="text-text-0">{onlineCount}</span>
          <span className="text-text-3">/ {totalCount}</span>
        </div>

        <div className="h-3 w-px bg-glass-border" />

        <div className="flex items-center gap-1.5 text-[10px] text-text-3">
          <Zap size={10} className="text-amber" />
          <span>0ms</span>
        </div>

        <div className="h-3 w-px bg-glass-border" />

        <div className="flex items-center gap-1 text-[9px] text-text-3 px-2 py-1 rounded-lg glass border border-glass-border cursor-pointer hover:border-glass-border-hover transition-colors">
          <span>⌘K</span>
        </div>
      </div>
    </header>
  );
}
