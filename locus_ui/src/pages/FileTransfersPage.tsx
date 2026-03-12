import { useState, useCallback, useEffect, useRef } from 'react';
import { fetchTransfers, deleteTransfer, getTransferDownloadUrl, createShare, subscribeSSE } from '../api';
import { getDeviceName, formatBytes, timeAgo } from '../utils';
import { useDevices } from '../DeviceContext';
import type { FileTransfer } from '../types';
import { StatusDot } from '../components/StatusDot';
import { ArrowRight, RotateCcw, X, Image, Film, Archive, File, FileText, HardDrive, Loader2, Send, Inbox, Download, Globe } from 'lucide-react';
import { useToast } from '../components/Toast';

type Scope = 'sent' | 'received';

function FileIcon({ name }: { name: string }) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'png', 'gif', 'webp', 'svg'].includes(ext)) return <Image size={14} className="text-pink" />;
  if (['mp4', 'mov', 'webm', 'avi'].includes(ext)) return <Film size={14} className="text-violet" />;
  if (['zip', 'tar', 'gz', '7z'].includes(ext)) return <Archive size={14} className="text-amber" />;
  if (['pdf', 'doc', 'txt', 'md'].includes(ext)) return <FileText size={14} className="text-sky" />;
  return <File size={14} className="text-t2" />;
}

export function FileTransfersPage() {
  const [scope, setScope] = useState<Scope>('received');
  const [transfers, setTransfers] = useState<FileTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);
  const { devices } = useDevices();
  const { toast } = useToast();

  const loadTransfers = useCallback((sc?: string) => {
    setLoading(true);
    fetchTransfers(undefined, sc)
      .then((data) => setTransfers(data))
      .catch((err) => {
        console.error('Failed to load transfers:', err);
        setTransfers([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadTransfers(scope);
  }, [scope, loadTransfers]);

  const scopeRef = useRef(scope);
  scopeRef.current = scope;

  useEffect(() => {
    const es = subscribeSSE((eventName) => {
      if (eventName === 'transfer.progress' || eventName === 'transfer.complete') {
        loadTransfers(scopeRef.current);
      }
    });

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    return () => es.close();
  }, [loadTransfers]);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteTransfer(id);
      setTransfers(prev => prev.filter(t => t.id !== id));
      toast('TRANSFER PURGED', 'delete');
    } catch (err) {
      console.error('Delete failed:', err);
      toast('DELETE FAILED', 'error');
    }
  }, [toast]);

  const handleShare = useCallback(async (id: string) => {
    try {
      const share = await createShare({ type: 'file', sourceId: id, expiresIn: '24h' });
      try {
        await navigator.clipboard.writeText(share.publicUrl);
        toast('PUBLIC LINK COPIED', 'success');
      } catch {
        toast('SHARE CREATED', 'success');
      }
    } catch (err) {
      console.error('Share failed:', err);
      toast('SHARE FAILED', 'error');
    }
  }, [toast]);

  const stats = [
    { label: 'TOTAL', val: transfers.length },
    { label: 'ACTIVE', val: transfers.filter(t => t.status === 'in_progress').length, color: 'text-sky' },
    { label: 'DONE', val: transfers.filter(t => t.status === 'completed').length, color: 'text-ok' },
    { label: 'FAIL', val: transfers.filter(t => t.status === 'failed').length, color: 'text-err' },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4 sm:space-y-5 anim-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HardDrive size={14} className="text-sec" />
          <div>
            <h1 className="text-[11px] font-black tracking-[0.3em] text-sec">FILE TRANSFERS</h1>
            <p className="text-[8px] text-t3 mt-0.5 font-mono">DEVICE-TO-DEVICE ROUTING PROTOCOL</p>
          </div>
        </div>
        <div className="neon-border hud-panel rounded px-2.5 py-1 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
          <span
            className={`w-1.5 h-1.5 rounded-full ${sseConnected ? 'bg-ok animate-pulse' : 'bg-err'}`}
            style={{ boxShadow: sseConnected ? '0 0 6px rgba(0,230,138,.5)' : '0 0 6px rgba(255,80,80,.5)' }}
          />
          <span className={`text-[7px] font-bold tracking-[0.2em] ${sseConnected ? 'text-ok' : 'text-err'}`}>
            {sseConnected ? 'LIVE SYNC' : 'DISCONNECTED'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {stats.map(s => (
            <div key={s.label} className="neon-border hud-panel rounded px-2.5 sm:px-3 py-1.5 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
              <span className={`text-sm sm:text-base font-black tabular-nums font-mono ${s.color ?? 'text-t1'}`}>{s.val}</span>
              <span className="text-[7px] text-t3 tracking-[0.15em] font-bold">{s.label}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-0.5 neon-border hud-panel rounded-lg p-0.5 w-fit hud-corners" style={{ position: 'relative' }}>
          {(['received', 'sent'] as Scope[]).map(s => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded text-[8px] font-bold tracking-[0.15em] transition-all ${
                scope === s ? 'bg-sec/10 text-sec neon-border' : 'text-t3 hover:text-t2'
              }`}
            >
              {s === 'received' ? <Inbox size={9} /> : <Send size={9} />}
              {s.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {loading ? (
          <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
            <div className="flex items-center justify-center gap-2">
              <Loader2 size={14} className="text-sec animate-spin" />
              <span className="text-[10px] text-t3 font-mono">LOADING TRANSFERS...</span>
            </div>
          </div>
        ) : transfers.length === 0 ? (
          <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
            <p className="text-[10px] text-t3 font-mono">// NO TRANSFERS FOUND</p>
          </div>
        ) : (
          transfers.map(t => (
            <div key={t.id} className="group neon-border hud-panel rounded-lg p-3 sm:p-4 hud-corners" style={{ position: 'relative' }}>
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 neon-border-sec" style={{ position: 'relative' }}>
                  <FileIcon name={t.filename} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] text-t0 font-bold truncate font-mono">{t.filename}</span>
                    <span className="text-[8px] text-t3 font-mono tabular-nums">[{formatBytes(t.fileSize)}]</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[8px] font-bold tracking-wider">
                    <span className="text-acc uppercase">{getDeviceName(t.sourceDevice, devices)}</span>
                    <ArrowRight size={8} className="text-t3" />
                    <span className="text-sec uppercase">{t.targetDevices.map(id => getDeviceName(id, devices)).join(', ')}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                  <StatusDot status={t.status} />
                  <span className="text-[8px] text-t3 tabular-nums font-mono hidden sm:inline">{timeAgo(t.createdAt)}</span>
                  <div className="flex gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    {t.status === 'completed' && (
                      <>
                        <button
                          onClick={() => handleShare(t.id)}
                          className="p-1.5 rounded text-t3 hover:text-pink active:text-pink transition-colors neon-border"
                          title="Share publicly"
                        >
                          <Globe size={10} />
                        </button>
                        <a
                          href={getTransferDownloadUrl(t.id)}
                          className="p-1.5 rounded text-t3 hover:text-sec active:text-sec transition-colors neon-border"
                          title="Download"
                        >
                          <Download size={10} />
                        </a>
                      </>
                    )}
                    {t.status === 'failed' && (
                      <button className="p-1.5 rounded text-t3 hover:text-acc active:text-acc transition-colors neon-border"><RotateCcw size={10} /></button>
                    )}
                    {(t.status === 'pending' || t.status === 'failed') && (
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 rounded text-t3 hover:text-err active:text-err transition-colors neon-border"
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {t.status === 'in_progress' && (
                <div className="mt-3 h-1.5 rounded-full overflow-hidden neon-border" style={{ position: 'relative' }}>
                  <div className="h-full rounded-full flow-bar" style={{ width: `${t.progress}%` }} />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
