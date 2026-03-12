import { Outlet } from 'react-router-dom';
import { Dock } from './Dock';
import { StatusStrip } from './StatusStrip';
import { CommandPalette } from './CommandPalette';
import { useTheme } from '../theme';

export function Layout() {
  const { isDark } = useTheme();

  return (
    <div
      className="h-[100dvh] overflow-hidden relative crt-flicker"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <div className={isDark ? 'ambient-dark' : 'ambient-light'} />
      {/* CRT vignette */}
      <div className="crt-vignette" />
      {/* Scanlines overlay */}
      <div className="scanlines" />
      <div className="relative z-10 flex flex-col h-full">
        <StatusStrip />
        <main className="flex-1 overflow-y-auto dots flex flex-col min-h-0">
          <Outlet />
        </main>
        <Dock />
      </div>
      <CommandPalette />
    </div>
  );
}
