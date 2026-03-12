import { useState, useRef, useEffect, useCallback } from 'react';
import { useDevices } from '../DeviceContext';
import { DeviceIcon } from '../components/DeviceIcon';
import { Terminal, ChevronRight, Wifi, Clock, Cpu, HardDrive, MemoryStick } from 'lucide-react';

interface TermLine {
  id: number;
  type: 'input' | 'output' | 'error' | 'system';
  text: string;
  device?: string;
  ts: Date;
}

// Simulated command responses
const fakeResponses: Record<string, string | string[]> = {
  'help': [
    'Available commands:',
    '  help          Show this help',
    '  status        Show device status',
    '  ping <host>   Ping a device',
    '  uptime        System uptime',
    '  df            Disk usage',
    '  free          Memory usage',
    '  ps            Running processes',
    '  docker ps     List containers',
    '  whoami        Current user',
    '  hostname      Device hostname',
    '  uname -a      System info',
    '  neofetch      System summary',
    '  clear         Clear terminal',
  ].join('\n'),
  'status': 'All systems nominal. Hub connected. 4/6 nodes online.',
  'uptime': ' 14:32:01 up 6 days, 14:32,  2 users,  load average: 0.42, 0.38, 0.35',
  'whoami': 'root',
  'hostname': 'macbook-pro.tail',
  'uname -a': 'Darwin macbook-pro.tail 24.2.0 Darwin Kernel Version 24.2.0 arm64',
  'df': [
    'Filesystem      Size  Used Avail Use% Mounted on',
    '/dev/disk1s1    460G  128G  332G  28% /',
    '/dev/disk1s2    460G   12G  448G   3% /System/Volumes/Data',
    'tmpfs           8.0G  1.2G  6.8G  15% /private/tmp',
  ].join('\n'),
  'free': [
    '              total        used        free      shared  buff/cache   available',
    'Mem:          16384       10240        2048         512       4096        5632',
    'Swap:          4096         256        3840',
  ].join('\n'),
  'ps': [
    '  PID TTY          TIME CMD',
    '    1 ?        00:00:12 systemd',
    '  342 ?        00:02:45 tailscaled',
    '  456 ?        00:01:23 locus-hub',
    '  789 ?        00:00:34 node',
    ' 1024 ?        00:00:08 nginx',
    ' 1337 pts/0    00:00:00 bash',
  ].join('\n'),
  'docker ps': [
    'CONTAINER ID   IMAGE              STATUS          PORTS                  NAMES',
    'a1b2c3d4e5f6   nginx:latest       Up 6 days       0.0.0.0:80->80/tcp     web-proxy',
    'f6e5d4c3b2a1   postgres:16        Up 6 days       5432/tcp               locus-db',
    '112233445566   redis:7-alpine     Up 6 days       6379/tcp               cache',
    'aabbccddeeff   locus:latest       Up 6 days       8080/tcp               locus-hub',
  ].join('\n'),
  'neofetch': [
    '         .\'          macbook-pro@tail',
    '        .\'\'          ─────────────────',
    '       .\'\'\'          OS: macOS 15.2 Sequoia arm64',
    '      .\'\'\'\'          Host: MacBook Pro (M3 Pro)',
    '     .\'\'\'\'\'          Kernel: Darwin 24.2.0',
    '    .\'\'\'\'\'\'          Uptime: 6 days, 14 hours',
    '   .\'\'\'\'\'\'\'          Shell: zsh 5.9',
    '  .\'\'\'\'\'\'\'\'          Terminal: locus-term',
    ' .\'\'\'\'\'\'\'\'\'          CPU: Apple M3 Pro (12) @ 4.05 GHz',
    '.\'\'\'\'\'\'\'\'\'\'          Memory: 10240MiB / 16384MiB',
    '  ..........          Disk: 128G / 460G (28%)',
    '                      Tailscale: 100.64.0.1',
  ].join('\n'),
};

let _lineId = 0;

export function TerminalPage() {
  const { devices } = useDevices();
  const onlineDevices = devices.filter(d => d.status === 'online');
  const [selectedDevice, setSelectedDevice] = useState(onlineDevices[0]?.id ?? '');
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<TermLine[]>([
    { id: ++_lineId, type: 'system', text: 'LOCUS TERMINAL v0.5.0 — Type "help" for commands', ts: new Date() },
    { id: ++_lineId, type: 'system', text: `Connected to ${onlineDevices[0]?.name ?? 'unknown'} via Tailscale`, ts: new Date() },
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const dev = devices.find(d => d.id === selectedDevice);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [lines]);

  const execute = useCallback((cmd: string) => {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    setHistory(prev => [trimmed, ...prev.slice(0, 49)]);
    setHistIdx(-1);

    // Add input line
    setLines(prev => [...prev, { id: ++_lineId, type: 'input', text: trimmed, device: dev?.name, ts: new Date() }]);

    if (trimmed === 'clear') {
      setLines([{ id: ++_lineId, type: 'system', text: 'Terminal cleared.', ts: new Date() }]);
      return;
    }

    // Simulate delay
    setTimeout(() => {
      const key = trimmed.toLowerCase();
      if (key.startsWith('ping ')) {
        const target = key.replace('ping ', '');
        const found = devices.find(d => d.name.toLowerCase().includes(target) || d.tailscaleIp.includes(target));
        if (found) {
          const ms = Math.floor(Math.random() * 15) + 1;
          setLines(prev => [...prev, {
            id: ++_lineId, type: 'output', ts: new Date(),
            text: `PING ${found.name} (${found.tailscaleIp}): 56 data bytes\n64 bytes from ${found.tailscaleIp}: icmp_seq=0 ttl=64 time=${ms}.${Math.floor(Math.random() * 999)}ms\n64 bytes from ${found.tailscaleIp}: icmp_seq=1 ttl=64 time=${ms + 1}.${Math.floor(Math.random() * 999)}ms\n--- ${found.name} ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss`,
          }]);
        } else {
          setLines(prev => [...prev, { id: ++_lineId, type: 'error', text: `ping: cannot resolve ${target}: Unknown host`, ts: new Date() }]);
        }
      } else if (fakeResponses[key]) {
        const resp = fakeResponses[key];
        setLines(prev => [...prev, { id: ++_lineId, type: 'output', text: typeof resp === 'string' ? resp : resp.join('\n'), ts: new Date() }]);
      } else {
        setLines(prev => [...prev, { id: ++_lineId, type: 'error', text: `zsh: command not found: ${trimmed.split(' ')[0]}`, ts: new Date() }]);
      }
    }, 150 + Math.random() * 300);
  }, [dev]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      execute(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const next = Math.min(histIdx + 1, history.length - 1);
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx > 0) {
        setHistIdx(histIdx - 1);
        setInput(history[histIdx - 1]);
      } else {
        setHistIdx(-1);
        setInput('');
      }
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4 sm:space-y-5 anim-in flex flex-col" style={{ height: 'calc(100vh - 8rem)' }}>
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <Terminal size={14} className="text-ok" />
          <div>
            <h1 className="text-[11px] font-black tracking-[0.3em] text-ok">TERMINAL</h1>
            <p className="text-[8px] text-t3 mt-0.5 font-mono">REMOTE SHELL // TAILSCALE MESH</p>
          </div>
        </div>

        {/* Device selector */}
        <div className="flex items-center gap-1.5">
          {onlineDevices.map(d => (
            <button
              key={d.id}
              onClick={() => {
                setSelectedDevice(d.id);
                setLines(prev => [...prev, { id: ++_lineId, type: 'system', text: `Switched to ${d.name} (${d.tailscaleIp})`, ts: new Date() }]);
              }}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-[8px] font-bold tracking-wider transition-all ${selectedDevice === d.id
                  ? 'neon-border hud-panel text-acc'
                  : 'text-t3 hover:text-t1 neon-border'
                }`}
              style={{ position: 'relative' }}
            >
              <DeviceIcon type={d.type} size={9} className={selectedDevice === d.id ? 'text-acc' : 'text-t3'} />
              <span className="hidden sm:inline">{d.name.toUpperCase()}</span>
            </button>
          ))}
        </div>
      </div>

      {/* System stats bar */}
      {dev && (
        <div className="flex flex-wrap gap-1.5 flex-shrink-0">
          {[
            { icon: Wifi, label: dev.tailscaleIp, color: 'text-ok' },
            { icon: Clock, label: 'UP 6d 14h', color: 'text-acc' },
            { icon: Cpu, label: 'M3 PRO @ 0.42', color: 'text-amber' },
            { icon: MemoryStick, label: '10.2/16 GB', color: 'text-sec' },
            { icon: HardDrive, label: '128/460 GB', color: 'text-sky' },
          ].map((s, i) => (
            <div key={i} className="neon-border hud-panel rounded px-2 py-1 flex items-center gap-1.5 hud-corners" style={{ position: 'relative' }}>
              <s.icon size={8} className={s.color} />
              <span className="text-[7px] text-t3 font-bold font-mono tabular-nums">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Terminal body */}
      <div
        className="flex-1 min-h-0 neon-border hud-panel rounded-xl overflow-hidden hud-corners flex flex-col"
        style={{ position: 'relative' }}
        onClick={() => inputRef.current?.focus()}
      >
        {/* Terminal header */}
        <div className="flex items-center gap-2 px-3 sm:px-4 py-2 border-b flex-shrink-0" style={{ borderColor: 'rgba(var(--accent-rgb),.08)' }}>
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-err/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-ok/60" />
          </div>
          <span className="text-[7px] text-acc tracking-[0.2em] font-bold">
            {dev?.name ?? 'unknown'}@tail — zsh
          </span>
          <div className="flex-1" />
          <span className="text-[6px] text-t3 font-mono">ssh {dev?.tailscaleIp ?? '0.0.0.0'}</span>
        </div>

        {/* Output area */}
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-3 scrollbar-none" style={{ background: 'var(--hud-code-bg, rgba(0,0,0,.15))' }}>
          {lines.map(line => (
            <div key={line.id} className="flex items-start gap-0 py-0.5">
              {line.type === 'input' && (
                <span className="text-[10px] font-mono whitespace-pre-wrap">
                  <span className="text-ok font-bold">{line.device ?? 'user'}</span>
                  <span className="text-t3">@</span>
                  <span className="text-acc font-bold">tail</span>
                  <span className="text-t3 mx-1">$</span>
                  <span className="text-t1">{line.text}</span>
                </span>
              )}
              {line.type === 'output' && (
                <pre className="text-[10px] font-mono text-t2 whitespace-pre-wrap leading-relaxed">{line.text}</pre>
              )}
              {line.type === 'error' && (
                <pre className="text-[10px] font-mono text-err whitespace-pre-wrap">{line.text}</pre>
              )}
              {line.type === 'system' && (
                <span className="text-[9px] font-mono text-acc/50 italic">{line.text}</span>
              )}
            </div>
          ))}

          {/* Active prompt */}
          <div className="flex items-center gap-0 py-0.5">
            <span className="text-[10px] font-mono flex-shrink-0">
              <span className="text-ok font-bold">{dev?.name ?? 'user'}</span>
              <span className="text-t3">@</span>
              <span className="text-acc font-bold">tail</span>
              <span className="text-t3 mx-1">$</span>
            </span>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKey}
              className="flex-1 bg-transparent text-[10px] font-mono text-t1 outline-none caret-acc"
              autoFocus
              spellCheck={false}
            />
            <span className="w-[6px] h-[14px] bg-acc/60 animate-pulse flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
