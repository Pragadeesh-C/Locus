import { useState, useEffect } from 'react';
import { X, Send, Upload, Loader2 } from 'lucide-react';
import type { Device, ActivityEvent } from '../types';
import { DeviceIcon } from './DeviceIcon';
import { StatusDot } from './StatusDot';
import { timeAgo } from '../utils';
import { fetchActivity } from '../api';

interface Props {
  device: Device | null;
  onClose: () => void;
  onSendClipboard: (id: string) => void;
  onSendFile: (id: string) => void;
}

const activityColor: Record<string, string> = {
  clipboard_send: 'bg-acc',
  file_transfer: 'bg-sec',
  dropzone_upload: 'bg-sky',
  share_created: 'bg-pink',
  share_accessed: 'bg-violet',
};

export function DeviceDrawer({ device, onClose, onSendClipboard, onSendFile }: Props) {
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);

  useEffect(() => {
    if (!device) return;
    setLoadingActivity(true);
    fetchActivity(50)
      .then(events => {
        const filtered = events.filter(
          e => e.sourceId === device.id || e.targetId === device.id
        );
        setActivity(filtered.slice(0, 5));
      })
      .catch(() => setActivity([]))
      .finally(() => setLoadingActivity(false));
  }, [device]);

  if (!device) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end anim-in" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative w-full sm:w-[360px] max-w-full h-full pane-3 border-l border-border overflow-y-auto anim-right"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <StatusDot status={device.status} />
            <button onClick={onClose} className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-t3 hover:text-t1 hover:bg-surface-2 transition-colors">
              <X size={14} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-surface-2 flex items-center justify-center">
              <DeviceIcon type={device.type} size={20} className="text-acc" />
            </div>
            <div>
              <h2 className="text-sm text-t0 font-bold">{device.name}</h2>
              <div className="flex items-center gap-2 mt-0.5 text-[10px] sm:text-[9px] text-t3">
                <span>{device.tailscaleIp}</span><span>·</span><span>{device.os}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        {device.status === 'online' && !device.isCurrent && (
          <div className="p-4 sm:p-5 border-b border-border">
            <h3 className="text-[9px] text-t3 uppercase tracking-widest font-bold mb-3">Quick Actions</h3>
            <div className="flex gap-2">
              <button onClick={() => onSendClipboard(device.id)} className="flex-1 flex items-center justify-center gap-2 py-3 sm:py-2.5 rounded-xl bg-acc/8 text-acc text-[10px] font-bold tracking-wider hover:bg-acc/15 active:bg-acc/20 transition-colors">
                <Send size={12} /> CLIPBOARD
              </button>
              <button onClick={() => onSendFile(device.id)} className="flex-1 flex items-center justify-center gap-2 py-3 sm:py-2.5 rounded-xl bg-sec/8 text-sec text-[10px] font-bold tracking-wider hover:bg-sec/15 active:bg-sec/20 transition-colors">
                <Upload size={12} /> FILE
              </button>
            </div>
          </div>
        )}

        {/* Info grid */}
        <div className="p-4 sm:p-5 border-b border-border">
          <h3 className="text-[9px] text-t3 uppercase tracking-widest font-bold mb-3">Details</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Type', val: device.type },
              { label: 'OS', val: device.os },
              { label: 'IP', val: device.tailscaleIp },
              { label: 'Last seen', val: timeAgo(device.lastSeen) },
            ].map(item => (
              <div key={item.label} className="bg-surface rounded-lg px-3 py-2">
                <span className="text-[8px] text-t3 uppercase tracking-wider block">{item.label}</span>
                <span className="text-[10px] text-t0 mt-0.5 block">{item.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent activity */}
        <div className="p-4 sm:p-5">
          <h3 className="text-[9px] text-t3 uppercase tracking-widest font-bold mb-3">Recent Activity</h3>
          <div className="space-y-2">
            {loadingActivity ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 size={14} className="text-acc animate-spin" />
              </div>
            ) : activity.length === 0 ? (
              <p className="text-[9px] text-t3 font-mono py-2">// NO ACTIVITY</p>
            ) : (
              activity.map(a => (
                <div key={a.id} className="flex items-center gap-2 text-[10px]">
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activityColor[a.type] ?? 'bg-t3'}`} />
                  <span className="text-t1 flex-1 truncate">{a.label}</span>
                  <span className="text-t3 text-[9px] tabular-nums flex-shrink-0">{timeAgo(a.ts)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
