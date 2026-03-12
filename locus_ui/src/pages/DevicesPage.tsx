import { useState, useEffect, useRef } from 'react';
import { createClipboardEntry, createTransfer } from '../api';
import { getDeviceName, formatBytes } from '../utils';
import { useDevices } from '../DeviceContext';
import type { Device, Visibility } from '../types';
import { DeviceIcon } from '../components/DeviceIcon';
import { VisibilitySelector } from '../components/VisibilitySelector';
import { DeviceSelector } from '../components/DeviceSelector';
import { TTLSelector } from '../components/TTLSelector';
import { Modal } from '../components/Modal';
import { DeviceDrawer } from '../components/DeviceDrawer';
import { Send, Upload, Wifi, WifiOff, Loader2, X } from 'lucide-react';
import { useTheme } from '../theme';
import { useToast } from '../components/Toast';

type ModalType = null | 'clipboard' | 'file';

// Map TTL seconds → backend string
const TTL_MAP: Record<number, string> = {
  300: '5m',
  3600: '1h',
  86400: '24h',
  604800: '7d',
  0: 'never',
};

export function DevicesPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [drawerDevice, setDrawerDevice] = useState<Device | null>(null);
  const [modal, setModal] = useState<ModalType>(null);
  const [modalTargetId, setModalTargetId] = useState<string>('');
  const [clipText, setClipText] = useState('');
  const [vis, setVis] = useState<Visibility>('private');
  const [targets, setTargets] = useState<string[]>([]);
  const [ttl, setTtl] = useState(3600);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tappedIdx, setTappedIdx] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileSending, setFileSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { devices, loading } = useDevices();
  const { colors, isDark } = useTheme();
  const { toast } = useToast();

  const currentDevice = devices.find(d => d.isCurrent) ?? null;
  const otherDevices = devices.filter(d => !d.isCurrent);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setDims({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cx = dims.w / 2;
  const cy = dims.h * 0.47;
  const isMobile = dims.w < 500;
  const radius = Math.min(dims.w * 0.42, dims.h * 0.40);
  const innerR = radius * 0.55;

  function getNodePos(i: number, total: number, r: number) {
    const angle = (2 * Math.PI * i) / total - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  function openModal(type: ModalType, devId: string) {
    setModal(type);
    setModalTargetId(devId);
    setClipText('');
    setVis('private');
    setTargets([devId]);
    setTtl(3600);
    setSelectedFile(null);
  }

  function handleNodeTap(dev: Device, i: number, _isOnline: boolean, isSelected: boolean) {
    if (tappedIdx === i) {
      setSelectedDevice(isSelected ? null : dev.id);
      setDrawerDevice(dev);
      setTappedIdx(null);
    } else {
      setTappedIdx(i);
      setSelectedDevice(dev.id);
      setTimeout(() => setTappedIdx(prev => prev === i ? null : prev), 3000);
    }
  }

  async function handleTransmit() {
    if (!clipText.trim()) return;
    setSending(true);
    try {
      await createClipboardEntry({
        text: clipText,
        targetDevices: targets,
        visibility: vis,
        ttl: TTL_MAP[ttl] ?? '1h',
      });
      toast('TRANSMITTED', 'success');
      setModal(null);
    } catch (err) {
      toast('TRANSMIT FAILED', 'error');
      console.error('Clipboard send failed:', err);
    } finally {
      setSending(false);
    }
  }

  async function handleFileSend() {
    if (!selectedFile) return;
    setFileSending(true);
    try {
      await createTransfer({
        file: selectedFile,
        targetDevices: targets,
        visibility: vis,
      });
      toast('FILE TRANSFER INITIATED', 'success');
      setModal(null);
    } catch (err) {
      toast('TRANSFER FAILED', 'error');
      console.error('File transfer failed:', err);
    } finally {
      setFileSending(false);
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) setSelectedFile(file);
  }

  const offlineLineColor = isDark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.04)';
  const showActions = (i: number) => hoverIdx === i || tappedIdx === i;

  const hexCoords = [
    { x: 20, y: 20, label: `0x${Math.floor(cx).toString(16).toUpperCase()}` },
    { x: dims.w - 20, y: 20, label: `SYS::${otherDevices.length}N` },
    { x: 20, y: dims.h - 20, label: `R:${radius.toFixed(0)}px` },
    { x: dims.w - 20, y: dims.h - 20, label: `${dims.w}×${dims.h}` },
  ];

  // Show loading state
  if (loading && devices.length === 0) {
    return (
      <div className="h-full flex-1 flex items-center justify-center anim-in">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="text-acc animate-spin" />
          <span className="text-[10px] text-t3 font-mono tracking-wider">SCANNING NETWORK...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex-1 flex flex-col anim-in">
      {/* Topology */}
      <div ref={containerRef} className="flex-1 min-h-0 relative select-none cyber-grid overflow-hidden">
        {dims.w === 0 ? null : <>
        <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 0 }}>
          <defs>
            <linearGradient id="connGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={`rgba(${colors.accentRgb},.25)`} />
              <stop offset="50%" stopColor={`rgba(${colors.secondaryRgb},.3)`} />
              <stop offset="100%" stopColor={`rgba(${colors.accentRgb},.15)`} />
            </linearGradient>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={`rgba(${colors.accentRgb},.18)`} />
              <stop offset="40%" stopColor={`rgba(${colors.accentRgb},.06)`} />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            <radialGradient id="hubGlow2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={`rgba(${colors.secondaryRgb},.10)`} />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            {/* Scan sweep gradient */}
            <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="transparent" />
              <stop offset="70%" stopColor={`rgba(${colors.accentRgb},.04)`} />
              <stop offset="100%" stopColor={`rgba(${colors.accentRgb},.12)`} />
            </linearGradient>
            {/* Packet glow */}
            <radialGradient id="packetGlow">
              <stop offset="0%" stopColor={`rgba(${colors.accentRgb},.9)`} />
              <stop offset="100%" stopColor={`rgba(${colors.accentRgb},0)`} />
            </radialGradient>
            <radialGradient id="packetGlow2">
              <stop offset="0%" stopColor={`rgba(${colors.secondaryRgb},.9)`} />
              <stop offset="100%" stopColor={`rgba(${colors.secondaryRgb},0)`} />
            </radialGradient>
            <filter id="softGlow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Concentric decorative rings */}
          {[0.15, 0.25, 0.45, 0.65, 0.85].map((f, i) => {
            const r = Math.min(dims.w, dims.h) * f;
            return (
              <circle
                key={`deco-${i}`}
                cx={cx} cy={cy} r={r}
                stroke={`rgba(${i % 2 === 0 ? colors.accentRgb : colors.secondaryRgb},${0.02 + i * 0.005})`}
                strokeWidth={0.5}
                fill="none"
                strokeDasharray={i % 2 === 0 ? 'none' : '3 8'}
              />
            );
          })}

          {/* Orbit rings with animation */}
          <g className="orbit-breathe">
            <circle cx={cx} cy={cy} r={innerR} className="orbit-ring orbit-spin" />
          </g>
          <g className="orbit-breathe-2">
            <circle cx={cx} cy={cy} r={radius} className="orbit-ring orbit-ring-2 orbit-spin-reverse" />
          </g>

          {/* Scanning sweep */}
          <g className="scan-sweep" style={{ transformOrigin: `${cx}px ${cy}px` }}>
            <path
              d={`M ${cx} ${cy} L ${cx + radius * 1.2} ${cy} A ${radius * 1.2} ${radius * 1.2} 0 0 1 ${cx + radius * 1.2 * Math.cos(Math.PI / 6)} ${cy - radius * 1.2 * Math.sin(Math.PI / 6)} Z`}
              fill={`rgba(${colors.accentRgb},.03)`}
              stroke="none"
            />
            <line
              x1={cx} y1={cy}
              x2={cx + radius * 1.2} y2={cy}
              stroke={`rgba(${colors.accentRgb},.08)`}
              strokeWidth={0.5}
            />
          </g>

          {/* Connection lines */}
          {otherDevices.map((dev, i) => {
            const pos = getNodePos(i, otherDevices.length, radius);
            const isOnline = dev.status === 'online';
            return (
              <g key={dev.id}>
                <line
                  x1={cx} y1={cy} x2={pos.x} y2={pos.y}
                  stroke={isOnline ? 'url(#connGrad)' : offlineLineColor}
                  strokeWidth={isOnline ? 1 : 0.5}
                  strokeDasharray={isOnline ? '6 4' : '2 4'}
                  className={isOnline ? 'conn-line' : ''}
                />
                {/* Data packets flowing along online connections */}
                {isOnline && (
                  <>
                    <circle r={isMobile ? 2 : 2.5} fill={`url(#${i % 2 === 0 ? 'packetGlow' : 'packetGlow2'})`} filter="url(#softGlow)">
                      <animateMotion
                        dur={`${2 + i * 0.4}s`}
                        repeatCount="indefinite"
                        path={`M${cx},${cy} L${pos.x},${pos.y}`}
                        keyTimes="0;1"
                        keySplines="0.42 0 0.58 1"
                        calcMode="spline"
                      />
                      <animate attributeName="opacity" values="0;.8;.8;0" keyTimes="0;0.1;0.85;1" dur={`${2 + i * 0.4}s`} repeatCount="indefinite" />
                    </circle>
                    {/* Second packet, offset */}
                    <circle r={isMobile ? 1.5 : 2} fill={`url(#${i % 2 === 0 ? 'packetGlow2' : 'packetGlow'})`} filter="url(#softGlow)">
                      <animateMotion
                        dur={`${3 + i * 0.3}s`}
                        repeatCount="indefinite"
                        path={`M${pos.x},${pos.y} L${cx},${cy}`}
                        keyTimes="0;1"
                        keySplines="0.42 0 0.58 1"
                        calcMode="spline"
                        begin={`${1 + i * 0.2}s`}
                      />
                      <animate attributeName="opacity" values="0;.6;.6;0" keyTimes="0;0.1;0.85;1" dur={`${3 + i * 0.3}s`} repeatCount="indefinite" begin={`${1 + i * 0.2}s`} />
                    </circle>
                  </>
                )}
              </g>
            );
          })}

          {/* Floating particles */}
          {Array.from({ length: isMobile ? 6 : 12 }).map((_, i) => {
            const px = cx + (Math.cos(i * 1.3) * radius * 0.8);
            const py = cy + (Math.sin(i * 1.7) * radius * 0.7);
            const dx = Math.cos(i * 2.1) * 40;
            const dy = Math.sin(i * 1.5) * 35;
            return (
              <circle
                key={`particle-${i}`}
                cx={px} cy={py}
                r={1 + (i % 3) * 0.5}
                fill={`rgba(${i % 2 === 0 ? colors.accentRgb : colors.secondaryRgb},${0.3 + (i % 3) * 0.1})`}
                className="topo-particle"
                style={{
                  animationDelay: `${i * 0.9}s`,
                  animationDuration: `${8 + (i % 4) * 3}s`,
                  ['--dx' as string]: `${dx}px`,
                  ['--dy' as string]: `${-dy}px`,
                  ['--dx2' as string]: `${-dx * 0.6}px`,
                  ['--dy2' as string]: `${dy * 0.8}px`,
                }}
              />
            );
          })}

          {/* Hub glow — layered for depth */}
          <circle cx={cx} cy={cy} r={isMobile ? 60 : 90} fill="url(#hubGlow)" className="orbit-breathe" />
          <circle cx={cx} cy={cy} r={isMobile ? 40 : 60} fill="url(#hubGlow2)" className="orbit-breathe-2" />
          <circle cx={cx} cy={cy} r={isMobile ? 15 : 20} fill={`rgba(${colors.accentRgb},.06)`} />

          {/* Crosshair lines through center */}
          <line x1={cx} y1={0} x2={cx} y2={dims.h} className="crosshair-line" />
          <line x1={0} y1={cy} x2={dims.w} y2={cy} className="crosshair-line" />
          {/* Diagonal crosshairs */}
          <line x1={cx - radius * 0.3} y1={cy - radius * 0.3} x2={cx + radius * 0.3} y2={cy + radius * 0.3}
            stroke={`rgba(${colors.secondaryRgb},.04)`} strokeWidth={0.5} strokeDasharray="2 6" />
          <line x1={cx + radius * 0.3} y1={cy - radius * 0.3} x2={cx - radius * 0.3} y2={cy + radius * 0.3}
            stroke={`rgba(${colors.secondaryRgb},.04)`} strokeWidth={0.5} strokeDasharray="2 6" />

          {/* Center target reticle */}
          {!isMobile && (
            <g opacity={0.15}>
              <circle cx={cx} cy={cy} r={6} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} fill="none" />
              <line x1={cx - 12} y1={cy} x2={cx - 7} y2={cy} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
              <line x1={cx + 7} y1={cy} x2={cx + 12} y2={cy} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
              <line x1={cx} y1={cy - 12} x2={cx} y2={cy - 7} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
              <line x1={cx} y1={cy + 7} x2={cx} y2={cy + 12} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
            </g>
          )}

          {/* Hex coordinate labels at corners */}
          {!isMobile && hexCoords.map((c, i) => (
            <text
              key={`hex-${i}`}
              x={c.x}
              y={c.y}
              textAnchor={c.x < dims.w / 2 ? 'start' : 'end'}
              className="text-[7px]"
              fill={`rgba(${i % 2 === 0 ? colors.accentRgb : colors.secondaryRgb},.15)`}
              fontFamily="JetBrains Mono, monospace"
              fontSize={7}
            >
              {c.label}
            </text>
          ))}

          {/* Tick marks along the edges */}
          {!isMobile && Array.from({ length: Math.floor(dims.w / 80) }).map((_, i) => {
            const tx = (i + 1) * 80;
            return (
              <g key={`tick-x-${i}`} opacity={0.06}>
                <line x1={tx} y1={0} x2={tx} y2={5} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
                <line x1={tx} y1={dims.h - 5} x2={tx} y2={dims.h} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
              </g>
            );
          })}
          {!isMobile && Array.from({ length: Math.floor(dims.h / 80) }).map((_, i) => {
            const ty = (i + 1) * 80;
            return (
              <g key={`tick-y-${i}`} opacity={0.06}>
                <line x1={0} y1={ty} x2={5} y2={ty} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
                <line x1={dims.w - 5} y1={ty} x2={dims.w} y2={ty} stroke={`rgba(${colors.accentRgb},1)`} strokeWidth={0.5} />
              </g>
            );
          })}
        </svg>

        {/* Hub center node */}
        {currentDevice && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            style={{ left: cx, top: cy }}
          >
            <div className="relative group">
              {/* Triple pulse rings */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`${isMobile ? 'w-14 h-14' : 'w-20 h-20'} rounded-full ring-pulse`} style={{ border: `1px solid rgba(${colors.accentRgb},.2)` }} />
                <div className={`absolute ${isMobile ? 'w-14 h-14' : 'w-20 h-20'} rounded-full ring-pulse`} style={{ border: `1px solid rgba(${colors.accentRgb},.12)`, animationDelay: '0.7s' }} />
                <div className={`absolute ${isMobile ? 'w-16 h-16' : 'w-24 h-24'} rounded-full ring-pulse`} style={{ border: `1px solid rgba(${colors.secondaryRgb},.08)`, animationDelay: '1.4s' }} />
              </div>
              {/* Hub card with intense neon glow */}
              <div
                className={`relative ${isMobile ? 'w-12 h-12 rounded-xl' : 'w-16 h-16 rounded-2xl'} pane-2 flex flex-col items-center justify-center cursor-pointer anim-float hud-corners`}
                style={{
                  boxShadow: `0 0 30px rgba(${colors.accentRgb},.15), 0 0 60px rgba(${colors.accentRgb},.05), inset 0 0 20px rgba(${colors.accentRgb},.03)`,
                  border: `1px solid rgba(${colors.accentRgb},.25)`,
                }}
                onClick={() => setDrawerDevice(currentDevice)}
              >
                <DeviceIcon type={currentDevice.type} size={isMobile ? 16 : 20} className="text-acc" />
                <span className={`${isMobile ? 'text-[5px]' : 'text-[6px]'} text-acc mt-1 font-black tracking-[0.3em]`}>HUB</span>
              </div>
            </div>
            <span className={`block text-center ${isMobile ? 'text-[7px]' : 'text-[8px]'} text-acc/60 mt-2 font-mono uppercase tracking-wider`}>{currentDevice.name}</span>
          </div>
        )}

        {/* Satellite nodes */}
        {otherDevices.map((dev, i) => {
          const pos = getNodePos(i, otherDevices.length, radius);
          const isOnline = dev.status === 'online';
          const isSelected = selectedDevice === dev.id;

          return (
            <div
              key={dev.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: pos.x, top: pos.y, zIndex: (hoverIdx === i || tappedIdx === i) ? 15 : 10 }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <div className="relative group">
                {isOnline && (
                  <div className="absolute -inset-2 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" style={{ border: `1px solid rgba(${colors.accentRgb},.10)` }} />
                )}
                <div
                  className={`relative ${isMobile ? 'w-11 h-11 rounded-lg' : 'w-14 h-14 rounded-xl'} pane flex flex-col items-center justify-center cursor-pointer transition-all duration-200 hud-corners ${isOnline ? 'pane-h' : 'opacity-50 hover:opacity-70'
                    } ${isSelected ? 'neon-pulse' : ''}`}
                  style={isOnline ? {
                    border: `1px solid rgba(${colors.accentRgb},.12)`,
                    boxShadow: isSelected ? `0 0 20px rgba(${colors.accentRgb},.15)` : 'none',
                  } : undefined}
                  onClick={() => handleNodeTap(dev, i, isOnline, isSelected)}
                >
                  <DeviceIcon type={dev.type} size={isMobile ? 13 : 16} className={isOnline ? 'text-t1' : 'text-t3'} />
                  {/* Status indicator with glow */}
                  <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-bg ${isOnline ? 'bg-ok' : 'bg-t3'
                    }`} style={isOnline ? { boxShadow: `0 0 6px rgba(0,230,138,.4)` } : undefined} />
                </div>
                <div className="flex flex-col items-center mt-1.5">
                  <span className={`${isMobile ? 'text-[7px]' : 'text-[8px]'} font-bold tracking-wider uppercase ${isOnline ? 'text-t1' : 'text-t3'}`}>{dev.name}</span>
                  {!isMobile && <span className="text-[7px] text-t3 font-mono tabular-nums">{dev.tailscaleIp}</span>}
                </div>
                {showActions(i) && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-8 flex gap-1 anim-in">
                    <button
                      onClick={(e) => { e.stopPropagation(); openModal('clipboard', dev.id); }}
                      className="pane-2 pane-h p-2 sm:p-1.5 rounded-lg text-acc"
                      title="Send Clipboard"
                    >
                      <Send size={isMobile ? 13 : 11} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); openModal('file', dev.id); }}
                      className="pane-2 pane-h p-2 sm:p-1.5 rounded-lg text-sec"
                      title="Send File"
                    >
                      <Upload size={isMobile ? 13 : 11} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Stats overlay — HUD style */}
        <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 z-10 flex gap-1 sm:gap-1.5" style={{ position: 'absolute' }}>
          {[
            { label: 'NODES', val: devices.length, color: 'text-t1' },
            { label: 'ONLINE', val: devices.filter(d => d.status === 'online').length, color: 'text-ok' },
            { label: 'OFFLINE', val: devices.filter(d => d.status === 'offline').length, color: 'text-t3' },
          ].map(s => (
            <div key={s.label} className="neon-border rounded px-2 sm:px-2.5 py-1 sm:py-1.5 flex items-center gap-1.5 hud-corners" style={{ position: 'relative', background: 'var(--hud-overlay-bg)', backdropFilter: 'blur(12px)' }}>
              <span className={`text-sm sm:text-base font-black tabular-nums font-mono ${s.color}`}>{s.val}</span>
              <span className="text-[6px] sm:text-[7px] text-t3 uppercase tracking-[0.15em] font-bold">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Legend — HUD style */}
        <div className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4 z-10 neon-border rounded px-2 sm:px-2.5 py-1 sm:py-1.5 flex items-center gap-2 sm:gap-3 hud-corners" style={{ position: 'absolute', background: 'var(--hud-overlay-bg)', backdropFilter: 'blur(12px)' }}>
          <span className="flex items-center gap-1.5 text-[7px] sm:text-[8px] tracking-wider font-bold">
            <Wifi size={8} className="text-ok" />
            <span className="text-ok">ONLINE</span>
          </span>
          <span className="flex items-center gap-1.5 text-[7px] sm:text-[8px] tracking-wider font-bold">
            <WifiOff size={8} className="text-t3" />
            <span className="text-t3">OFFLINE</span>
          </span>
        </div>

        {/* Top-right HUD: live coordinate readout */}
        {!isMobile && (
          <div className="absolute top-3 right-3 z-10 text-[7px] text-t3 font-mono tabular-nums space-y-0.5 opacity-30">
            <div>GRID: {dims.w}×{dims.h}</div>
            <div>CENTER: [{cx.toFixed(0)},{cy.toFixed(0)}]</div>
            <div>RADIUS: {radius.toFixed(0)}u</div>
          </div>
        )}
        </>}
      </div>

      {/* Clipboard Modal */}
      <Modal
        open={modal === 'clipboard'}
        onClose={() => setModal(null)}
        title="SEND CLIPBOARD"
        subtitle={`Target → ${getDeviceName(modalTargetId, devices)}`}
      >
        <div className="space-y-4 p-1">
          <textarea
            value={clipText}
            onChange={e => setClipText(e.target.value)}
            placeholder="Paste or type content..."
            className="w-full h-28 bg-surface rounded-xl border border-border p-3 text-[12px] text-t0 placeholder:text-t3 focus:border-acc/30 focus:outline-none resize-none transition-colors"
          />
          <VisibilitySelector value={vis} onChange={setVis} />
          {vis === 'private' && <DeviceSelector selected={targets} onChange={setTargets} />}
          <TTLSelector value={ttl} onChange={setTtl} />
          <button
            onClick={handleTransmit}
            disabled={sending || !clipText.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 sm:py-2.5 rounded-xl bg-acc/10 text-acc text-[11px] font-bold tracking-wider hover:bg-acc/20 active:bg-acc/20 transition-colors disabled:opacity-40"
          >
            {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {sending ? 'TRANSMITTING...' : 'TRANSMIT'}
          </button>
        </div>
      </Modal>

      {/* File Modal */}
      <Modal
        open={modal === 'file'}
        onClose={() => setModal(null)}
        title="SEND FILE"
        subtitle={`Target → ${getDeviceName(modalTargetId, devices)}`}
      >
        <div className="space-y-4 p-1">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={e => { if (e.target.files?.[0]) setSelectedFile(e.target.files[0]); }}
          />
          {selectedFile ? (
            <div className="neon-border hud-panel rounded-xl p-4 flex items-center gap-3 hud-corners" style={{ position: 'relative' }}>
              <Upload size={16} className="text-sec flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-[10px] text-t0 font-bold font-mono truncate block">{selectedFile.name}</span>
                <span className="text-[8px] text-t3 font-mono">{formatBytes(selectedFile.size)}</span>
              </div>
              <button onClick={() => setSelectedFile(null)} className="p-1 rounded text-t3 hover:text-err transition-colors">
                <X size={12} />
              </button>
            </div>
          ) : (
            <div
              className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center gap-2 hover:border-sec/30 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={handleFileDrop}
            >
              <Upload size={20} className="text-sec" />
              <span className="text-[10px] text-t2">Drop files or click to browse</span>
            </div>
          )}
          <VisibilitySelector value={vis} onChange={setVis} />
          {vis === 'private' && <DeviceSelector selected={targets} onChange={setTargets} />}
          <button
            onClick={handleFileSend}
            disabled={fileSending || !selectedFile}
            className="w-full flex items-center justify-center gap-2 py-3 sm:py-2.5 rounded-xl bg-sec/10 text-sec text-[11px] font-bold tracking-wider hover:bg-sec/15 active:bg-sec/20 transition-colors disabled:opacity-40"
          >
            {fileSending ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
            {fileSending ? 'TRANSMITTING...' : 'UPLOAD & SEND'}
          </button>
        </div>
      </Modal>

      {/* Device Drawer */}
      <DeviceDrawer
        device={drawerDevice}
        onClose={() => setDrawerDevice(null)}
        onSendClipboard={(id) => { setDrawerDevice(null); openModal('clipboard', id); }}
        onSendFile={(id) => { setDrawerDevice(null); openModal('file', id); }}
      />
    </div>
  );
}
