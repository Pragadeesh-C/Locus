import { useState, useEffect, useCallback } from 'react';
import { fetchShares, deleteShare } from '../api';
import { timeAgo, timeRemaining } from '../utils';
import { useDevices } from '../DeviceContext';
import type { PublicShare } from '../types';
import { Link2, Copy, Trash2, Clock, Eye, FileText, Clipboard, ExternalLink, Globe, Loader2, AlertTriangle, RefreshCw, Check } from 'lucide-react';

function fullUrl(publicUrl: string): string {
  if (publicUrl.startsWith('http')) return publicUrl;
  return window.location.origin + publicUrl;
}

function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return fallbackCopy(text);
}

function fallbackCopy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

export function PublicSharesPage() {
  const [shares, setShares] = useState<PublicShare[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const { devices } = useDevices();

  const load = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await fetchShares();
      setShares(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shares');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const getDeviceName = (id: string) => devices.find(d => d.id === id)?.name ?? id;

  const handleCopy = async (share: PublicShare) => {
    try {
      await copyText(fullUrl(share.publicUrl));
      setCopied(share.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteShare(id);
      setShares(prev => prev.filter(s => s.id !== id));
    } catch {
      // ignore
    }
  };

  const expired = shares.filter(s => new Date(s.expiresAt).getTime() < Date.now());
  const active = shares.filter(s => new Date(s.expiresAt).getTime() >= Date.now());
  const stats = [
    { label: 'ACTIVE', val: active.length, color: 'text-acc' },
    { label: 'EXPIRED', val: expired.length, color: 'text-t3' },
    { label: 'VIEWS', val: shares.reduce((a, s) => a + s.accessCount, 0), color: 'text-sec' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={20} className="animate-spin text-acc" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertTriangle size={20} className="text-err" />
        <p className="text-[9px] text-t3 font-mono">{error}</p>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[8px] font-bold text-acc neon-border hud-panel">
          <RefreshCw size={10} /> RETRY
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4 sm:space-y-5 anim-in">
      <div className="flex items-center gap-3">
        <Globe size={14} className="text-pink" />
        <div>
          <h1 className="text-[11px] font-black tracking-[0.3em] text-pink">PUBLIC SHARES</h1>
          <p className="text-[8px] text-t3 mt-0.5 font-mono">MANAGE PUBLIC ACCESS LINKS</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {stats.map(s => (
          <div key={s.label} className="neon-border hud-panel rounded px-2.5 sm:px-3 py-1.5 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
            <span className={`text-sm sm:text-base font-black tabular-nums font-mono ${s.color}`}>{s.val}</span>
            <span className="text-[7px] text-t3 tracking-[0.15em] font-bold">{s.label}</span>
          </div>
        ))}
      </div>

      {shares.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-2">
          <Globe size={24} className="text-t3 opacity-30" />
          <p className="text-[9px] text-t3 font-mono">NO PUBLIC SHARES YET</p>
        </div>
      )}

      <div className="space-y-2">
        {shares.map(share => {
          const isExpired = new Date(share.expiresAt).getTime() < Date.now();
          return (
            <div key={share.id} className={`group neon-border hud-panel rounded-lg p-3 sm:p-4 hud-corners ${isExpired ? 'opacity-40' : ''}`} style={{ position: 'relative' }}>
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 neon-border" style={{ position: 'relative' }}>
                  {share.type === 'file' ? (
                    <FileText size={14} className="text-sky" />
                  ) : (
                    <Clipboard size={14} className="text-acc" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] text-t0 font-bold truncate font-mono">{share.name}</span>
                    <span className={`text-[7px] font-black tracking-[0.15em] px-1.5 py-0.5 rounded neon-border ${
                      share.type === 'file' ? 'text-sky' : 'text-acc'
                    }`} style={{ position: 'relative' }}>
                      {share.type.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[8px] text-t3 font-bold tracking-wider">
                    <span className="text-acc uppercase">{getDeviceName(share.createdBy)}</span>
                    <span className="font-mono">·</span>
                    <span className="font-mono tabular-nums">{timeAgo(share.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 text-[8px]">
                  <span className="flex items-center gap-1 text-sec font-bold font-mono">
                    <Eye size={8} /> {share.accessCount}
                  </span>
                  <span className="hidden sm:flex items-center gap-1 text-t3 font-mono">
                    <Clock size={8} />
                    {isExpired ? 'EXPIRED' : timeRemaining(share.expiresAt)}
                  </span>
                </div>

                <div className="flex gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleCopy(share)}
                    className="p-2 sm:p-1.5 rounded text-t3 hover:text-acc active:text-acc transition-colors neon-border"
                    title="Copy link"
                  >
                    {copied === share.id ? <Check size={11} className="text-ok" /> : <Copy size={11} />}
                  </button>
                  <button
                    onClick={() => handleDelete(share.id)}
                    className="p-2 sm:p-1.5 rounded text-t3 hover:text-err active:text-err transition-colors neon-border"
                    title="Revoke"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>

              {!isExpired && (
                <div className="mt-3 flex items-center gap-2 rounded px-3 py-1.5 neon-border font-mono" style={{ position: 'relative' }}>
                  <Link2 size={9} className="text-acc flex-shrink-0" />
                  <span className="text-[9px] text-acc truncate flex-1">{fullUrl(share.publicUrl)}</span>
                  <a href={fullUrl(share.publicUrl)} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={8} className="text-t3 hover:text-acc transition-colors" />
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
