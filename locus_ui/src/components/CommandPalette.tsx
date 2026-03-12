import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Monitor, Clipboard, ArrowUpDown, FolderOpen, Link2, Play, Settings, Activity, Send, Upload } from 'lucide-react';
import { useDevices } from '../DeviceContext';

interface CmdItem {
  id: string;
  label: string;
  icon: typeof Search;
  category: string;
  action: (nav: (p: string) => void) => void;
}

const navCommands: CmdItem[] = [
  { id: 'nav-devices', label: 'Devices', icon: Monitor, category: 'Navigate', action: n => n('/') },
  { id: 'nav-clip', label: 'Clipboard', icon: Clipboard, category: 'Navigate', action: n => n('/clipboard') },
  { id: 'nav-transfers', label: 'File Transfers', icon: ArrowUpDown, category: 'Navigate', action: n => n('/transfers') },
  { id: 'nav-drop', label: 'Drop Zone', icon: FolderOpen, category: 'Navigate', action: n => n('/dropzone') },
  { id: 'nav-pub', label: 'Public Shares', icon: Link2, category: 'Navigate', action: n => n('/public') },
  { id: 'nav-media', label: 'Media', icon: Play, category: 'Navigate', action: n => n('/media') },
  { id: 'nav-activity', label: 'Activity', icon: Activity, category: 'Navigate', action: n => n('/activity') },
  { id: 'nav-settings', label: 'Settings', icon: Settings, category: 'Navigate', action: n => n('/settings') },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const nav = useNavigate();
  const { devices } = useDevices();

  // Build commands dynamically from real devices
  const commands = useMemo<CmdItem[]>(() => {
    const deviceCmds = devices
      .filter(d => !d.isCurrent && d.status === 'online')
      .flatMap(d => [
        { id: `clip-${d.id}`, label: `Send clipboard → ${d.name}`, icon: Send, category: 'Actions', action: () => { } },
        { id: `file-${d.id}`, label: `Send file → ${d.name}`, icon: Upload, category: 'Actions', action: () => { } },
      ]);
    return [...navCommands, ...deviceCmds];
  }, [devices]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setOpen(p => !p); setQ(''); setIdx(0); }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  useEffect(() => { if (open) ref.current?.focus(); }, [open]);

  if (!open) return null;

  const filtered = commands.filter(c => c.label.toLowerCase().includes(q.toLowerCase()));
  const categories = [...new Set(filtered.map(c => c.category))];

  function run(cmd: CmdItem) {
    cmd.action(nav);
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(i + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && filtered[idx]) { run(filtered[idx]); }
  }

  let flatIdx = 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] sm:pt-[18vh] px-3 sm:px-0 anim-in" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg pane-3 rounded-2xl overflow-hidden anim-up" onClick={e => e.stopPropagation()}>
        {/* Search */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search size={14} className="text-t3" />
          <input
            ref={ref}
            value={q}
            onChange={e => { setQ(e.target.value); setIdx(0); }}
            onKeyDown={onKey}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-[12px] text-t0 placeholder:text-t3 outline-none"
          />
          <kbd className="text-[8px] text-t3 border border-border rounded px-1.5 py-0.5">ESC</kbd>
        </div>

        {/* Results */}
        <div className="max-h-64 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-[11px] text-t3">No results</p>
          ) : (
            categories.map(cat => (
              <div key={cat}>
                <p className="px-4 py-1 text-[8px] text-t3 uppercase tracking-widest font-bold">{cat}</p>
                {filtered.filter(c => c.category === cat).map(cmd => {
                  const i = flatIdx++;
                  const Icon = cmd.icon;
                  return (
                    <button
                      key={cmd.id}
                      onClick={() => run(cmd)}
                      onMouseEnter={() => setIdx(i)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 sm:py-2 text-left transition-colors ${i === idx ? 'bg-surface-2 text-t0' : 'text-t2 hover:bg-surface'
                        }`}
                    >
                      <Icon size={13} className={i === idx ? 'text-acc' : 'text-t3'} />
                      <span className="text-[11px]">{cmd.label}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="hidden sm:flex items-center gap-3 px-4 py-2 border-t border-border text-[8px] text-t3">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
