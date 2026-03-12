import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Monitor,
  Clipboard,
  ArrowUpDown,
  FolderOpen,
  Link2,
  Play,
  Activity,
  Settings,
} from 'lucide-react';
import { useDevices } from '../DeviceContext';
import { fetchTransfers, fetchDropZoneFiles, fetchShares, fetchMediaFiles } from '../api';

export function Sidebar() {
  const location = useLocation();
  const { devices } = useDevices();
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    Promise.allSettled([
      fetchTransfers().then(d => setCounts(c => ({ ...c, transfers: d.length }))),
      fetchDropZoneFiles().then(d => setCounts(c => ({ ...c, dropzone: d.length }))),
      fetchShares().then(d => setCounts(c => ({ ...c, shares: d.length }))),
      fetchMediaFiles().then(d => setCounts(c => ({ ...c, media: d.length }))),
    ]);
  }, []);

  const navItems = [
    { to: '/', icon: Monitor, label: 'DEVICES', count: devices.length },
    { to: '/clipboard', icon: Clipboard, label: 'CLIPBOARD', count: undefined },
    { to: '/transfers', icon: ArrowUpDown, label: 'TRANSFERS', count: counts.transfers },
    { to: '/dropzone', icon: FolderOpen, label: 'DROP ZONE', count: counts.dropzone },
    { to: '/public', icon: Link2, label: 'PUBLIC', count: counts.shares },
    { to: '/media', icon: Play, label: 'MEDIA', count: counts.media },
    { to: '/activity', icon: Activity, label: 'ACTIVITY', count: undefined },
    { to: '/settings', icon: Settings, label: 'SETTINGS', count: undefined },
  ];

  return (
    <aside className="w-16 hover:w-56 group/sidebar h-screen glass-2 border-r-0 flex flex-col flex-shrink-0 transition-all duration-300 overflow-hidden relative">
      {/* Cyan edge line */}
      <div className="absolute right-0 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-cyan/20 to-transparent" />

      {/* Logo */}
      <div className="h-16 flex items-center px-4 gap-3 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center relative flex-shrink-0">
          <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan/20 to-purple/20 animate-pulse-glow" />
          <span className="relative text-cyan font-bold text-sm">L</span>
        </div>
        <div className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
          <div className="text-[11px] font-bold tracking-[0.3em] text-gradient">LOCUS</div>
          <div className="text-[8px] tracking-[0.2em] text-text-3 -mt-0.5">CONTROL PLANE</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 relative ${isActive
                  ? 'text-cyan glow-cyan'
                  : 'text-text-3 hover:text-text-2 hover:bg-glass-2'
                }`}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-cyan rounded-r" />
              )}
              <Icon size={16} className="flex-shrink-0" />
              <span className="text-[10px] font-medium tracking-[0.15em] opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap flex-1">
                {item.label}
              </span>
              {item.count !== undefined && (
                <span className={`text-[9px] font-mono opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 ${isActive ? 'text-cyan/60' : 'text-text-3'
                  }`}>
                  {item.count}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-3 border-t border-glass-border opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan animate-pulse" />
          <span className="text-[9px] tracking-[0.15em] text-cyan">CONNECTED</span>
        </div>
        <div className="text-[9px] text-text-3 space-y-0.5">
          <div className="flex justify-between">
            <span>hub</span>
            <span className="text-text-2">locus.tail</span>
          </div>
          <div className="flex justify-between">
            <span>net</span>
            <span className="text-text-2">tailnet</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
