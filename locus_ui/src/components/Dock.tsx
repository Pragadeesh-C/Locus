import { NavLink, useLocation } from 'react-router-dom';
import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Monitor, Clipboard, ArrowUpDown, FolderOpen,
  Link2, Play, Activity, Settings
} from 'lucide-react';

const items = [
  { to: '/', icon: Monitor, label: 'DEV', fullLabel: 'Devices' },
  { to: '/clipboard', icon: Clipboard, label: 'CLIP', fullLabel: 'Clipboard' },
  { to: '/transfers', icon: ArrowUpDown, label: 'XFER', fullLabel: 'Transfers' },
  { to: '/dropzone', icon: FolderOpen, label: 'DROP', fullLabel: 'Drop Zone' },
  { to: '/public', icon: Link2, label: 'PUB', fullLabel: 'Public' },
  { to: '/media', icon: Play, label: 'MEDIA', fullLabel: 'Media' },
  { to: '/activity', icon: Activity, label: 'LOG', fullLabel: 'Activity' },

  { to: '/settings', icon: Settings, label: 'CFG', fullLabel: 'Settings' },
];

export function Dock() {
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const [animated, setAnimated] = useState(false);
  const prevIdx = useRef(-1);

  const activeIdx = items.findIndex(
    i => i.to === '/' ? location.pathname === '/' : location.pathname.startsWith(i.to)
  );

  const measure = useCallback(() => {
    const el = itemRefs.current[activeIdx];
    const container = containerRef.current;
    if (!el || !container) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    setPill({ left: eRect.left - cRect.left, width: eRect.width });
  }, [activeIdx]);

  useEffect(() => {
    measure();
    const t1 = setTimeout(measure, 50);
    const t2 = setTimeout(measure, 320);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [activeIdx, measure]);

  useEffect(() => {
    if (prevIdx.current === -1) {
      prevIdx.current = activeIdx;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimated(true));
      });
    } else {
      prevIdx.current = activeIdx;
    }
  }, [activeIdx]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  // Scroll active item into view on mount / route change
  useEffect(() => {
    const el = itemRefs.current[activeIdx];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeIdx]);

  return (
    <nav
      className="flex justify-center relative z-20 flex-shrink-0"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))', paddingTop: '0.5rem' }}
    >
      {/* Neon glow line above dock */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 h-[1px] w-64 sm:w-96"
        style={{ background: `linear-gradient(90deg, transparent, rgba(var(--accent-rgb),.2), rgba(var(--secondary-rgb),.15), transparent)` }}
      />

      <div
        ref={containerRef}
        className="relative flex items-center gap-0 px-0.5 sm:px-1.5 py-0.5 sm:py-1.5 rounded-xl pane-2 neon-border max-w-[calc(100vw-0.5rem)] overflow-x-auto scrollbar-none"
      >
        {/* Sliding pill with neon glow */}
        {pill.width > 0 && (
          <div
            className="absolute rounded-lg pointer-events-none"
            style={{
              left: pill.left,
              width: pill.width,
              top: 2,
              bottom: 2,
              background: `rgba(var(--accent-rgb),.08)`,
              boxShadow: `0 0 15px rgba(var(--accent-rgb),.1), inset 0 0 15px rgba(var(--accent-rgb),.03)`,
              border: `1px solid rgba(var(--accent-rgb),.15)`,
              transition: animated ? 'left .3s cubic-bezier(.4,0,.2,1), width .3s cubic-bezier(.4,0,.2,1)' : 'none',
            }}
          />
        )}
        {/* Sliding neon indicator */}
        {pill.width > 0 && (
          <div
            className="absolute bottom-0 rounded-full pointer-events-none"
            style={{
              left: pill.left + pill.width / 2 - 10,
              width: 20,
              height: 2,
              background: `var(--accent, #00e8d0)`,
              boxShadow: `0 0 8px rgba(var(--accent-rgb),.5), 0 0 20px rgba(var(--accent-rgb),.2)`,
              transition: animated ? 'left .3s cubic-bezier(.4,0,.2,1)' : 'none',
            }}
          />
        )}

        {items.map(({ to, icon: Icon, label, fullLabel }, i) => {
          const isActive = i === activeIdx;
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              ref={el => { itemRefs.current[i] = el; }}
              className={`relative flex flex-col items-center gap-0 sm:gap-0.5 rounded-lg text-[11px] z-[1] transition-all duration-200 px-2 sm:px-3 py-1 sm:py-2 flex-shrink-0 ${
                isActive ? 'text-acc' : 'text-t3 hover:text-t1'
              }`}
            >
              <Icon
                size={isActive ? 15 : 13}
                strokeWidth={isActive ? 2.2 : 1.6}
                className="flex-shrink-0"
              />
              <span className={`text-[6px] sm:text-[7px] tracking-[0.1em] sm:tracking-[0.15em] font-bold leading-none ${isActive ? 'text-acc' : 'text-t3'}`}>
                <span className="sm:hidden">{label}</span>
                <span className="hidden sm:inline">{isActive ? fullLabel.toUpperCase() : label}</span>
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
