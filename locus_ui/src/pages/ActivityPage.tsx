import { useState, useEffect, useCallback } from 'react';
import { fetchActivity, subscribeSSE } from '../api';
import { useDevices } from '../DeviceContext';
import { DeviceIcon } from '../components/DeviceIcon';
import { VisibilityBadge } from '../components/VisibilityBadge';
import type { ActivityEvent } from '../types';
import { Send, Upload, Download, Link, Trash2, RefreshCw, ArrowRight, Radio, Loader2 } from 'lucide-react';

const typeIcons: Record<string, typeof Send> = {
  clipboard_send: Send,
  file_send: Upload,
  file_receive: Download,
  public_create: Link,
  public_revoke: Trash2,
  hub_upload: Upload,
  hub_download: Download,
};
const typeColors: Record<string, string> = {
  clipboard_send: 'text-neon bg-neon/10',
  file_send: 'text-violet bg-violet/10',
  file_receive: 'text-sky bg-sky/10',
  public_create: 'text-pink bg-pink/10',
  public_revoke: 'text-err bg-err/10',
  hub_upload: 'text-amber bg-amber/10',
  hub_download: 'text-lime bg-lime/10',
};

function ago(ts: string) {
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

export function ActivityPage() {
  const { devices } = useDevices();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);

  const loadEvents = useCallback(() => {
    fetchActivity(100)
      .then(setEvents)
      .catch((err) => {
        console.error('Failed to load activity:', err);
        setEvents([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    const es = subscribeSSE((eventName) => {
      if (eventName === 'activity.new') {
        loadEvents();
      }
    });

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    return () => es.close();
  }, [loadEvents]);

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-4 sm:space-y-5 anim-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Radio size={14} className="text-ok" />
          <div>
            <h1 className="text-[11px] font-black tracking-[0.3em] text-ok">ACTIVITY LOG</h1>
            <p className="text-[8px] text-t3 mt-0.5 font-mono">{events.length} EVENTS // SYSTEM TIMELINE</p>
          </div>
        </div>
        <div className="neon-border hud-panel rounded px-2.5 py-1 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
          <span
            className={`w-1.5 h-1.5 rounded-full ${sseConnected ? 'bg-ok animate-pulse' : 'bg-err'}`}
            style={{ boxShadow: sseConnected ? '0 0 6px rgba(0,230,138,.5)' : '0 0 6px rgba(255,80,80,.5)' }}
          />
          <span className={`text-[7px] font-bold tracking-[0.2em] ${sseConnected ? 'text-ok' : 'text-err'}`}>
            {sseConnected ? 'LIVE' : 'DISCONNECTED'}
          </span>
        </div>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
          <div className="flex items-center justify-center gap-2">
            <Loader2 size={14} className="text-ok animate-spin" />
            <span className="text-[10px] text-t3 font-mono">LOADING EVENTS...</span>
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
          <p className="text-[10px] text-t3 font-mono">// NO ACTIVITY RECORDED</p>
        </div>
      ) : (
      <div className="relative">
        {/* Vertical neon line */}
        <div className="absolute left-[17px] sm:left-[19px] top-0 bottom-0 w-px" style={{ background: `linear-gradient(to bottom, rgba(var(--accent-rgb),.2), rgba(var(--accent-rgb),.05), transparent)` }} />

        <div className="space-y-1">
          {events.map((ev, idx) => {
            const Icon = typeIcons[ev.type] || RefreshCw;
            const colors = typeColors[ev.type] || 'text-t2 bg-surface-2';
            const src = devices.find(d => d.id === ev.sourceId);
            const tgt = ev.targetId ? devices.find(d => d.id === ev.targetId) : null;

            return (
              <div key={ev.id} className="flex items-start gap-2 sm:gap-3 py-1.5 sm:py-2 pl-1 group">
                {/* Icon node */}
                <div className={`w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-lg ${colors} flex items-center justify-center flex-shrink-0 relative z-10 neon-border`} style={{ position: 'relative' }}>
                  <Icon size={13} />
                </div>

                {/* Content card */}
                <div className="flex-1 min-w-0 neon-border hud-panel rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 hud-corners" style={{ position: 'relative' }}>
                  {/* Event index */}
                  <span className="absolute top-1 right-2 text-[6px] text-t3 font-mono opacity-30">#{(idx + 1).toString().padStart(3, '0')}</span>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[9px] text-t0 font-bold truncate font-mono">{ev.label}</span>
                    {ev.visibility && <VisibilityBadge visibility={ev.visibility} />}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-[8px] text-t3 flex-wrap font-bold tracking-wider">
                    {src && (
                      <span className="flex items-center gap-1">
                        <DeviceIcon type={src.type} size={9} />
                        <span className="text-acc uppercase">{src.name}</span>
                      </span>
                    )}
                    {tgt && (
                      <>
                        <ArrowRight size={7} className="text-t3" />
                        <span className="flex items-center gap-1">
                          <DeviceIcon type={tgt.type} size={9} />
                          <span className="text-sec uppercase">{tgt.name}</span>
                        </span>
                      </>
                    )}
                    <span className="ml-auto tabular-nums font-mono text-[7px] text-t3">T-{ago(ev.ts)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}
