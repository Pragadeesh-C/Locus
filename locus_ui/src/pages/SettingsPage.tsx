import { useDevices } from '../DeviceContext';
import { DeviceIcon } from '../components/DeviceIcon';
import { useTheme, COLOR_SCHEMES, SCHEME_KEYS } from '../theme';
import { Check, Sun, Moon, Palette, Monitor, Sparkles, Circle, Settings, Command, Keyboard, Info } from 'lucide-react';

export function SettingsPage() {
  const { scheme, mode, gloss, setScheme, setMode, setGloss, colors, isDark } = useTheme();
  const { devices } = useDevices();
  const current = devices.find(d => d.isCurrent);

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6 sm:space-y-8 anim-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Settings size={14} className="text-acc" />
        <div>
          <h1 className="text-[11px] font-black tracking-[0.3em] text-acc">SETTINGS</h1>
          <p className="text-[8px] text-t3 mt-0.5 font-mono">APPEARANCE // PREFERENCES</p>
        </div>
      </div>

      {/* Color Scheme */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Palette size={10} className="text-acc" />
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">Color Scheme</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {SCHEME_KEYS.map(key => {
            const s = COLOR_SCHEMES[key];
            const active = scheme === key;
            return (
              <button
                key={key}
                onClick={() => setScheme(key)}
                className={`relative neon-border hud-panel rounded-xl p-3 text-left transition-all hud-corners ${active ? 'ring-1 ring-acc/30' : 'hover:ring-1 hover:ring-acc/10'
                  }`}
                style={{ position: 'relative' }}
              >
                {/* Preview gradient */}
                <div
                  className="w-full h-8 rounded-lg mb-2.5 neon-border"
                  style={{ background: `linear-gradient(135deg, ${s.preview[0]}, ${s.preview[1]})`, position: 'relative' }}
                />
                <div className="flex items-center justify-between">
                  <span className="text-[8px] text-t0 font-bold tracking-[0.15em] font-mono">{s.name.toUpperCase()}</span>
                  {active && (
                    <div className="w-4 h-4 rounded-full bg-acc/20 flex items-center justify-center neon-border" style={{ position: 'relative' }}>
                      <Check size={8} className="text-acc" />
                    </div>
                  )}
                </div>
                {/* Color dots */}
                <div className="flex gap-1.5 mt-1.5">
                  <span className="w-3 h-3 rounded-full" style={{ background: s.accent, boxShadow: `0 0 6px ${s.accent}40` }} />
                  <span className="w-3 h-3 rounded-full" style={{ background: s.secondary, boxShadow: `0 0 6px ${s.secondary}40` }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Toggle */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {isDark ? <Moon size={10} className="text-acc" /> : <Sun size={10} className="text-acc" />}
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">Mode</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {([
            { key: 'dark' as const, icon: Moon, label: 'DARK', desc: 'Dark ambient background' },
            { key: 'light' as const, icon: Sun, label: 'LIGHT', desc: 'Light ambient background' },
          ]).map(opt => {
            const active = mode === opt.key;
            const Icon = opt.icon;
            return (
              <button
                key={opt.key}
                onClick={() => setMode(opt.key)}
                className={`relative neon-border hud-panel rounded-xl p-3 sm:p-4 text-left transition-all hud-corners ${active ? 'ring-1 ring-acc/30' : 'hover:ring-1 hover:ring-acc/10'
                  }`}
                style={{ position: 'relative' }}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center neon-border ${opt.key === 'dark' ? 'bg-[#07070e]' : 'bg-[#f5f5f7]'
                    }`} style={{ position: 'relative' }}>
                    <Icon size={14} className={opt.key === 'dark' ? 'text-white/60' : 'text-black/60'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] text-t0 font-bold tracking-[0.15em] font-mono block">{opt.label}</span>
                    <span className="text-[7px] text-t3 block mt-0.5 font-mono">{opt.desc}</span>
                  </div>
                  {active && (
                    <div className="w-4 h-4 rounded-full bg-acc/20 flex items-center justify-center flex-shrink-0 neon-border" style={{ position: 'relative' }}>
                      <Check size={8} className="text-acc" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Glass Style */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles size={10} className="text-acc" />
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">Glass Style</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {([
            { key: 'subtle' as const, icon: Circle, label: 'SUBTLE', desc: 'Minimal transparency, clean' },
            { key: 'frosted' as const, icon: Sparkles, label: 'FROSTED', desc: 'macOS-style glass, blur & grain' },
          ]).map(opt => {
            const active = gloss === opt.key;
            const Icon = opt.icon;
            return (
              <button
                key={opt.key}
                onClick={() => setGloss(opt.key)}
                className={`relative neon-border hud-panel rounded-xl p-3 sm:p-4 text-left transition-all hud-corners ${active ? 'ring-1 ring-acc/30' : 'hover:ring-1 hover:ring-acc/10'
                  }`}
                style={{ position: 'relative' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center neon-border" style={{ position: 'relative' }}>
                    <Icon size={14} className={active ? 'text-acc' : 'text-t3'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] text-t0 font-bold tracking-[0.15em] font-mono block">{opt.label}</span>
                    <span className="text-[7px] text-t3 block mt-0.5 font-mono">{opt.desc}</span>
                  </div>
                  {active && (
                    <div className="w-4 h-4 rounded-full bg-acc/20 flex items-center justify-center flex-shrink-0 neon-border" style={{ position: 'relative' }}>
                      <Check size={8} className="text-acc" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Monitor size={10} className="text-acc" />
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">Live Preview</h2>
        </div>
        <div className="neon-border hud-panel rounded-xl p-4 space-y-3 hud-corners" style={{ position: 'relative' }}>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full" style={{ background: colors.accent, boxShadow: `0 0 8px ${colors.accent}40` }} />
            <span className="text-[9px] text-t0 font-mono">ACCENT</span>
            <span className="text-[8px] text-acc ml-auto font-bold font-mono">{colors.accent}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full" style={{ background: colors.secondary, boxShadow: `0 0 8px ${colors.secondary}40` }} />
            <span className="text-[9px] text-t0 font-mono">SECONDARY</span>
            <span className="text-[8px] text-sec ml-auto font-bold font-mono">{colors.secondary}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden neon-border" style={{ position: 'relative' }}>
            <div className="h-full rounded-full flow-bar" style={{ width: '60%' }} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="px-3 py-2 sm:py-1.5 rounded-lg text-[8px] font-bold tracking-wider neon-border hud-panel text-acc" style={{ position: 'relative' }}>PRIMARY</button>
            <button className="px-3 py-2 sm:py-1.5 rounded-lg text-[8px] font-bold tracking-wider neon-border-sec hud-panel text-sec" style={{ position: 'relative' }}>SECONDARY</button>
            <button className="px-3 py-2 sm:py-1.5 rounded-lg text-[8px] font-bold tracking-wider neon-border hud-panel text-t2" style={{ position: 'relative' }}>NEUTRAL</button>
          </div>
        </div>
      </div>

      {/* Current Device */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Monitor size={10} className="text-acc" />
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">This Device</h2>
        </div>
        <div className="neon-border hud-panel rounded-xl p-4 flex items-center gap-4 hud-corners" style={{ position: 'relative' }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center neon-border" style={{ position: 'relative' }}>
            <DeviceIcon type={current?.type ?? 'laptop'} size={18} className="text-acc" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-t0 font-bold font-mono tracking-wider">{(current?.name ?? '...').toUpperCase()}</p>
            <div className="flex items-center gap-2 sm:gap-3 mt-1 text-[8px] text-t3 flex-wrap font-mono">
              <span>{current?.tailscaleIp ?? ''}</span>
              <span>{current?.os ?? ''}</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-ok" style={{ boxShadow: '0 0 4px rgba(0,230,138,.5)' }} />
                <span className="text-ok font-bold tracking-wider">ONLINE</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard size={10} className="text-acc" />
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">Keyboard Shortcuts</h2>
        </div>
        <div className="neon-border hud-panel rounded-xl divide-y hud-corners" style={{ position: 'relative', borderColor: undefined }}>
          {[
            { keys: '⌘ K', desc: 'Open command palette' },
            { keys: '⌘ 1-8', desc: 'Navigate to page' },
            { keys: 'Esc', desc: 'Close modal / drawer' },
          ].map(s => (
            <div key={s.keys} className="flex items-center justify-between px-4 py-3 sm:py-2.5" style={{ borderColor: 'rgba(var(--accent-rgb),.06)' }}>
              <span className="text-[9px] text-t2 font-mono">{s.desc}</span>
              <kbd className="text-[8px] text-acc font-bold font-mono neon-border hud-panel rounded px-2 py-0.5" style={{ position: 'relative' }}>{s.keys}</kbd>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Info size={10} className="text-acc" />
          <h2 className="text-[8px] text-t3 uppercase tracking-[0.2em] font-bold">About</h2>
        </div>
        <div className="neon-border hud-panel rounded-xl p-4 hud-corners" style={{ position: 'relative' }}>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md flex items-center justify-center neon-pulse" style={{ background: `linear-gradient(135deg, rgba(var(--accent-rgb),.3), rgba(var(--secondary-rgb),.3))` }}>
              <span className="text-[8px] font-black text-acc">L</span>
            </div>
            <span className="text-[10px] tg font-bold tracking-[0.2em] glitch-text" data-text="LOCUS">LOCUS</span>
          </div>
          <p className="text-[9px] text-t3 mt-2 font-mono">Personal device control plane. Self-hosted cross-device data sharing over Tailscale.</p>
          <p className="text-[8px] text-t3 mt-1 font-mono">v0.5.0 // THEMEABLE SPATIAL INTERFACE</p>
        </div>
      </div>
    </div>
  );
}
