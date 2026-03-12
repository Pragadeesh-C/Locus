import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type ColorScheme = 'neon' | 'crimson' | 'ember' | 'ocean' | 'emerald' | 'lavender';
export type Mode = 'dark' | 'light';
export type Gloss = 'subtle' | 'frosted';

interface SchemeColors {
  name: string;
  accent: string;      // primary color
  accentRgb: string;   // for rgba()
  secondary: string;   // secondary color
  secondaryRgb: string;
  preview: [string, string]; // gradient preview colors
}

export const COLOR_SCHEMES: Record<ColorScheme, SchemeColors> = {
  neon: {
    name: 'Neon',
    accent: '#00e8d0',
    accentRgb: '0,232,208',
    secondary: '#a855f7',
    secondaryRgb: '168,85,247',
    preview: ['#00e8d0', '#a855f7'],
  },
  crimson: {
    name: 'Crimson',
    accent: '#ff3d6e',
    accentRgb: '255,61,110',
    secondary: '#ff8c42',
    secondaryRgb: '255,140,66',
    preview: ['#ff3d6e', '#ff8c42'],
  },
  ember: {
    name: 'Ember',
    accent: '#f59e0b',
    accentRgb: '245,158,11',
    secondary: '#ef4444',
    secondaryRgb: '239,68,68',
    preview: ['#f59e0b', '#ef4444'],
  },
  ocean: {
    name: 'Ocean',
    accent: '#38bdf8',
    accentRgb: '56,189,248',
    secondary: '#6366f1',
    secondaryRgb: '99,102,241',
    preview: ['#38bdf8', '#6366f1'],
  },
  emerald: {
    name: 'Emerald',
    accent: '#10b981',
    accentRgb: '16,185,129',
    secondary: '#06b6d4',
    secondaryRgb: '6,182,212',
    preview: ['#10b981', '#06b6d4'],
  },
  lavender: {
    name: 'Lavender',
    accent: '#c084fc',
    accentRgb: '192,132,252',
    secondary: '#f472b6',
    secondaryRgb: '244,114,182',
    preview: ['#c084fc', '#f472b6'],
  },
};

export const SCHEME_KEYS: ColorScheme[] = ['neon', 'crimson', 'ember', 'ocean', 'emerald', 'lavender'];

interface ThemeContextValue {
  scheme: ColorScheme;
  mode: Mode;
  gloss: Gloss;
  colors: SchemeColors;
  setScheme: (s: ColorScheme) => void;
  setMode: (m: Mode) => void;
  setGloss: (g: Gloss) => void;
  toggleMode: () => void;
  isDark: boolean;
  isFrosted: boolean;
}

const ThemeContext = createContext<ThemeContextValue>(null!);

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setScheme] = useState<ColorScheme>(
    () => (localStorage.getItem('locus-scheme') as ColorScheme) || 'neon'
  );
  const [mode, setMode] = useState<Mode>(
    () => (localStorage.getItem('locus-mode') as Mode) || 'dark'
  );
  const [gloss, setGloss] = useState<Gloss>(
    () => (localStorage.getItem('locus-gloss') as Gloss) || 'subtle'
  );

  const colors = COLOR_SCHEMES[scheme];
  const isDark = mode === 'dark';
  const isFrosted = gloss === 'frosted';

  useEffect(() => {
    localStorage.setItem('locus-scheme', scheme);
    localStorage.setItem('locus-mode', mode);
    localStorage.setItem('locus-gloss', gloss);

    const root = document.documentElement;

    // Accent colors
    root.style.setProperty('--accent', colors.accent);
    root.style.setProperty('--accent-rgb', colors.accentRgb);
    root.style.setProperty('--secondary', colors.secondary);
    root.style.setProperty('--secondary-rgb', colors.secondaryRgb);

    // Mode-dependent colors
    if (isDark) {
      root.style.setProperty('--color-bg', '#07070e');
      root.style.setProperty('--color-surface', 'rgba(255,255,255,0.025)');
      root.style.setProperty('--color-surface-2', 'rgba(255,255,255,0.045)');
      root.style.setProperty('--color-surface-3', 'rgba(255,255,255,0.07)');
      root.style.setProperty('--color-border', 'rgba(255,255,255,0.06)');
      root.style.setProperty('--color-border-h', 'rgba(255,255,255,0.12)');
      root.style.setProperty('--color-t0', '#ffffff');
      root.style.setProperty('--color-t1', 'rgba(255,255,255,0.85)');
      root.style.setProperty('--color-t2', 'rgba(255,255,255,0.45)');
      root.style.setProperty('--color-t3', 'rgba(255,255,255,0.20)');
      root.style.setProperty('--dots-color', 'rgba(255,255,255,0.03)');
      root.style.setProperty('--scrollbar-color', 'rgba(255,255,255,0.05)');
      // HUD-specific
      root.style.setProperty('--hud-neon-border', `rgba(${colors.accentRgb},.2)`);
      root.style.setProperty('--hud-neon-glow', `rgba(${colors.accentRgb},.08)`);
      root.style.setProperty('--hud-neon-glow-in', `rgba(${colors.accentRgb},.03)`);
      root.style.setProperty('--hud-sec-border', `rgba(${colors.secondaryRgb},.2)`);
      root.style.setProperty('--hud-sec-glow', `rgba(${colors.secondaryRgb},.08)`);
      root.style.setProperty('--hud-sec-glow-in', `rgba(${colors.secondaryRgb},.03)`);
      root.style.setProperty('--hud-corner-color', `rgba(${colors.accentRgb},.3)`);
      root.style.setProperty('--hud-overlay-bg', 'rgba(7,7,14,.6)');
      root.style.setProperty('--hud-scanline', 'rgba(0,0,0,.03)');
      root.style.setProperty('--hud-vignette', 'rgba(0,0,0,.4)');
      root.style.setProperty('--hud-grid-color', `rgba(${colors.accentRgb},.03)`);
      root.style.setProperty('--hud-crosshair', `rgba(${colors.accentRgb},.06)`);
      root.style.setProperty('--hud-code-bg', 'rgba(0,0,0,.15)');
      root.style.setProperty('--hud-card-bg', 'rgba(7,7,14,.4)');
      document.body.style.background = '#07070e';
      document.body.style.color = 'rgba(255,255,255,0.85)';
    } else {
      root.style.setProperty('--color-bg', '#f5f5f7');
      root.style.setProperty('--color-surface', 'rgba(255,255,255,0.7)');
      root.style.setProperty('--color-surface-2', 'rgba(255,255,255,0.85)');
      root.style.setProperty('--color-surface-3', 'rgba(255,255,255,0.92)');
      root.style.setProperty('--color-border', 'rgba(0,0,0,0.08)');
      root.style.setProperty('--color-border-h', 'rgba(0,0,0,0.15)');
      root.style.setProperty('--color-t0', '#111111');
      root.style.setProperty('--color-t1', 'rgba(0,0,0,0.80)');
      root.style.setProperty('--color-t2', 'rgba(0,0,0,0.45)');
      root.style.setProperty('--color-t3', 'rgba(0,0,0,0.22)');
      root.style.setProperty('--dots-color', 'rgba(0,0,0,0.04)');
      root.style.setProperty('--scrollbar-color', 'rgba(0,0,0,0.08)');
      // HUD-specific — stronger borders on light bg for visibility
      root.style.setProperty('--hud-neon-border', `rgba(${colors.accentRgb},.35)`);
      root.style.setProperty('--hud-neon-glow', `rgba(${colors.accentRgb},.06)`);
      root.style.setProperty('--hud-neon-glow-in', `rgba(${colors.accentRgb},.02)`);
      root.style.setProperty('--hud-sec-border', `rgba(${colors.secondaryRgb},.35)`);
      root.style.setProperty('--hud-sec-glow', `rgba(${colors.secondaryRgb},.06)`);
      root.style.setProperty('--hud-sec-glow-in', `rgba(${colors.secondaryRgb},.02)`);
      root.style.setProperty('--hud-corner-color', `rgba(${colors.accentRgb},.4)`);
      root.style.setProperty('--hud-overlay-bg', 'rgba(245,245,247,.7)');
      root.style.setProperty('--hud-scanline', 'rgba(0,0,0,.015)');
      root.style.setProperty('--hud-vignette', 'rgba(0,0,0,.08)');
      root.style.setProperty('--hud-grid-color', `rgba(${colors.accentRgb},.05)`);
      root.style.setProperty('--hud-crosshair', `rgba(${colors.accentRgb},.08)`);
      root.style.setProperty('--hud-code-bg', 'rgba(0,0,0,.04)');
      root.style.setProperty('--hud-card-bg', 'rgba(255,255,255,.5)');
      document.body.style.background = '#f5f5f7';
      document.body.style.color = 'rgba(0,0,0,0.80)';
    }

    // Gloss level
    if (isFrosted) {
      // macOS / iOS-style frosted glass
      root.style.setProperty('--pane-blur', '48px');
      root.style.setProperty('--pane-sat', '1.8');
      root.style.setProperty('--pane-shine', '1');
      root.style.setProperty('--pane-noise', '1');        // enable noise grain
      root.style.setProperty('--pane-inner-glow', '1');   // inner highlight
      // Boost ambient blobs so they bleed through the glass beautifully
      if (isDark) {
        root.style.setProperty('--ambient-a', '0.14');
        root.style.setProperty('--ambient-b', '0.10');
        root.style.setProperty('--ambient-c', '0.07');
        root.style.setProperty('--ambient-d', '0.06');
      } else {
        root.style.setProperty('--ambient-a', '0.18');
        root.style.setProperty('--ambient-b', '0.12');
        root.style.setProperty('--ambient-c', '0.08');
        root.style.setProperty('--ambient-d', '0.07');
      }
      if (isDark) {
        // translucent dark surfaces — let ambient gradients bleed through
        root.style.setProperty('--color-surface', 'rgba(255,255,255,0.04)');
        root.style.setProperty('--color-surface-2', 'rgba(255,255,255,0.065)');
        root.style.setProperty('--color-surface-3', 'rgba(255,255,255,0.10)');
        root.style.setProperty('--color-border', 'rgba(255,255,255,0.12)');
        root.style.setProperty('--color-border-h', 'rgba(255,255,255,0.22)');
        root.style.setProperty('--pane-highlight', 'rgba(255,255,255,0.08)');
        root.style.setProperty('--pane-highlight-edge', 'rgba(255,255,255,0.04)');
        root.style.setProperty('--pane-shadow', '0 8px 32px rgba(0,0,0,.3), 0 2px 8px rgba(0,0,0,.2)');
        // HUD panels become glassy too
        root.style.setProperty('--hud-card-bg', 'rgba(255,255,255,.03)');
        root.style.setProperty('--hud-overlay-bg', 'rgba(255,255,255,.04)');
      } else {
        // translucent white — the classic macOS frosted look
        root.style.setProperty('--color-surface', 'rgba(255,255,255,0.55)');
        root.style.setProperty('--color-surface-2', 'rgba(255,255,255,0.65)');
        root.style.setProperty('--color-surface-3', 'rgba(255,255,255,0.78)');
        root.style.setProperty('--color-border', 'rgba(255,255,255,0.50)');
        root.style.setProperty('--color-border-h', 'rgba(255,255,255,0.70)');
        root.style.setProperty('--pane-highlight', 'rgba(255,255,255,0.60)');
        root.style.setProperty('--pane-highlight-edge', 'rgba(255,255,255,0.30)');
        root.style.setProperty('--pane-shadow', '0 8px 32px rgba(0,0,0,.06), 0 2px 8px rgba(0,0,0,.04)');
        // HUD panels become glassy too
        root.style.setProperty('--hud-card-bg', 'rgba(255,255,255,.45)');
        root.style.setProperty('--hud-overlay-bg', 'rgba(255,255,255,.50)');
      }
    } else {
      root.style.setProperty('--pane-blur', '20px');
      root.style.setProperty('--pane-sat', '1.2');
      root.style.setProperty('--pane-shine', '0');
      root.style.setProperty('--pane-noise', '0');
      root.style.setProperty('--pane-inner-glow', '0');
      root.style.setProperty('--pane-highlight', 'transparent');
      root.style.setProperty('--pane-highlight-edge', 'transparent');
      root.style.setProperty('--pane-shadow', 'none');
      // Reset ambient intensity to CSS defaults
      root.style.removeProperty('--ambient-a');
      root.style.removeProperty('--ambient-b');
      root.style.removeProperty('--ambient-c');
      root.style.removeProperty('--ambient-d');
    }
  }, [scheme, mode, gloss, colors, isDark, isFrosted]);

  function toggleMode() {
    setMode(m => m === 'dark' ? 'light' : 'dark');
  }

  return (
    <ThemeContext.Provider value={{ scheme, mode, gloss, colors, setScheme, setMode, setGloss, toggleMode, isDark, isFrosted }}>
      {children}
    </ThemeContext.Provider>
  );
}
