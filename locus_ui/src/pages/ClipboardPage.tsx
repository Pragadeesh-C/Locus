import { useState, useCallback, useEffect, useRef } from 'react';
import { fetchClipboardEntries, deleteClipboardEntry, resendClipboardEntry, createShare, subscribeSSE } from '../api';
import { getDeviceName, timeAgo, timeRemaining } from '../utils';
import { useDevices } from '../DeviceContext';
import type { ClipboardEntry } from '../types';
import { VisibilityBadge } from '../components/VisibilityBadge';
import { StatusDot } from '../components/StatusDot';
import { Copy, RotateCcw, Trash2, ArrowRight, ExternalLink, Terminal, Maximize2, Minimize2, X, Loader2, Send, Inbox, Globe } from 'lucide-react';
import { useToast } from '../components/Toast';

type Tab = 'private' | 'shared';
type Scope = 'sent' | 'received';

export function ClipboardPage() {
  const [tab, setTab] = useState<Tab>('private');
  const [scope, setScope] = useState<Scope>('received');
  const { toast } = useToast();
  const { devices } = useDevices();

  // Real data state
  const [entries, setEntries] = useState<ClipboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabCounts, setTabCounts] = useState({ private: 0, shared: 0 });

  const [sseConnected, setSseConnected] = useState(false);

  // Per-entry state: collapsed, expanded
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string | null>(null);

  // Fetch entries from backend
  const loadEntries = useCallback((visibility?: string, sc?: string) => {
    setLoading(true);
    fetchClipboardEntries(visibility, sc)
      .then((data) => {
        setEntries(data);
      })
      .catch((err) => {
        console.error('Failed to load clipboard entries:', err);
        setEntries([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // Fetch counts for all tabs
  const refreshCounts = useCallback((sc: string) => {
    Promise.all([
      fetchClipboardEntries('private', sc).then(d => d.length).catch(() => 0),
      fetchClipboardEntries('shared', sc).then(d => d.length).catch(() => 0),
    ]).then(([p, s]) => {
      setTabCounts({ private: p, shared: s });
    });
  }, []);

  useEffect(() => {
    refreshCounts(scope);
  }, [scope, refreshCounts]);

  // Reload when tab or scope changes
  useEffect(() => {
    loadEntries(tab, scope);
  }, [tab, scope, loadEntries]);

  // SSE: live sync for clipboard events
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const scopeRef = useRef(scope);
  scopeRef.current = scope;

  useEffect(() => {
    const es = subscribeSSE((eventName) => {
      if (eventName === 'clipboard.new' || eventName === 'clipboard.delivered') {
        loadEntries(tabRef.current, scopeRef.current);
        refreshCounts(scopeRef.current);
      }
    });

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    return () => es.close();
  }, [loadEntries, refreshCounts]);

  const toggleCollapse = useCallback((id: string) => {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    setExpanded(prev => prev === id ? null : prev);
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteClipboardEntry(id);
      setEntries(prev => prev.filter(e => e.id !== id));
      setTabCounts(prev => ({ ...prev, [tab]: Math.max(0, prev[tab] - 1) }));
      toast('BUFFER PURGED', 'delete');
    } catch (err) {
      console.error('Delete failed:', err);
      toast('DELETE FAILED', 'error');
    }
  }, [toast, tab]);

  const handleResend = useCallback(async (id: string) => {
    try {
      await resendClipboardEntry(id);
      toast('BUFFER RESENT', 'success');
    } catch (err) {
      console.error('Resend failed:', err);
      toast('RESEND FAILED', 'error');
    }
  }, [toast]);

  const handleExpand = useCallback((id: string) => {
    setExpanded(prev => prev === id ? null : id);
    setCollapsed(prev => { const n = new Set(prev); n.delete(id); return n; });
  }, []);

  const handleCopy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('COPIED TO CLIPBOARD', 'copy');
    } catch {
      toast('COPY FAILED', 'error');
    }
  }, [toast]);

  const handleShare = useCallback(async (id: string) => {
    try {
      const share = await createShare({ type: 'clipboard', sourceId: id, expiresIn: '24h' });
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

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4 sm:space-y-5 anim-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Terminal size={14} className="text-acc" />
          <div>
            <h1 className="text-[11px] font-black tracking-[0.3em] text-acc">CLIPBOARD</h1>
            <p className="text-[8px] text-t3 mt-0.5 font-mono">{entries.length} ENTRIES // {tab.toUpperCase()} // {scope.toUpperCase()}</p>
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

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-0.5 neon-border hud-panel rounded-lg p-0.5 w-fit hud-corners" style={{ position: 'relative' }}>
          {(['private', 'shared'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 sm:px-4 py-1.5 rounded text-[8px] font-bold tracking-[0.15em] transition-all ${tab === t ? 'bg-acc/10 text-acc neon-border' : 'text-t3 hover:text-t2'
                }`}
            >
              {t.toUpperCase()}
              <span className="ml-1.5 text-[8px] opacity-50 font-mono">
                {tabCounts[t]}
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-0.5 neon-border hud-panel rounded-lg p-0.5 w-fit hud-corners" style={{ position: 'relative' }}>
          {(['received', 'sent'] as Scope[]).map(s => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded text-[8px] font-bold tracking-[0.15em] transition-all ${
                scope === s ? 'bg-acc/10 text-acc neon-border' : 'text-t3 hover:text-t2'
              }`}
            >
              {s === 'received' ? <Inbox size={9} /> : <Send size={9} />}
              {s.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Entries */}
      <div className="space-y-3">
        {loading ? (
          <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
            <div className="flex items-center justify-center gap-2">
              <Loader2 size={14} className="text-acc animate-spin" />
              <span className="text-[10px] text-t3 font-mono">LOADING BUFFERS...</span>
            </div>
          </div>
        ) : entries.length === 0 ? (
          <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
            <p className="text-[10px] text-t3 font-mono">// NO {tab.toUpperCase()} ENTRIES FOUND</p>
          </div>
        ) : (
          entries.map((entry, idx) => {
            const isCollapsed = collapsed.has(entry.id);
            const isExpanded = expanded === entry.id;

            return (
              <div
                key={entry.id}
                className={`group neon-border hud-panel rounded-lg overflow-hidden hud-corners transition-all duration-300 ${isExpanded ? 'ring-1 ring-acc/20' : ''
                  }`}
                style={{ position: 'relative' }}
              >
                {/* Terminal-style header bar */}
                <div className="flex items-center gap-2 px-3 sm:px-4 py-2 border-b" style={{ borderColor: 'rgba(var(--accent-rgb),.08)' }}>
                  {/* Interactive window controls */}
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="w-2.5 h-2.5 rounded-full bg-err/60 hover:bg-err transition-colors group/btn relative"
                      title="Delete"
                    >
                      <X size={6} className="absolute inset-0 m-auto text-err/0 group-hover/btn:text-white transition-colors" />
                    </button>
                    <button
                      onClick={() => toggleCollapse(entry.id)}
                      className="w-2.5 h-2.5 rounded-full bg-amber/60 hover:bg-amber transition-colors group/btn relative"
                      title={isCollapsed ? 'Expand' : 'Collapse'}
                    >
                      <Minimize2 size={5} className="absolute inset-0 m-auto text-amber/0 group-hover/btn:text-white transition-colors" />
                    </button>
                    <button
                      onClick={() => handleExpand(entry.id)}
                      className="w-2.5 h-2.5 rounded-full bg-ok/60 hover:bg-ok transition-colors group/btn relative"
                      title={isExpanded ? 'Restore' : 'Expand'}
                    >
                      <Maximize2 size={5} className="absolute inset-0 m-auto text-ok/0 group-hover/btn:text-white transition-colors" />
                    </button>
                  </div>
                  <span className="text-[7px] text-acc tracking-[0.2em] font-bold">BUFFER::{(idx + 1).toString().padStart(2, '0')}</span>
                  {isCollapsed && (
                    <span className="text-[7px] text-t3 font-mono truncate max-w-[150px] sm:max-w-[250px]">{entry.text}</span>
                  )}
                  <div className="flex-1" />
                  <button
                    onClick={() => handleCopy(entry.text)}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-1.5 rounded text-t3 hover:text-acc active:text-acc neon-border mr-1"
                    title="Copy to clipboard"
                  >
                    <Copy size={10} />
                  </button>
                  <VisibilityBadge visibility={entry.visibility} />
                </div>

                {/* Collapsible code content area */}
                <div className={`collapse-content ${isCollapsed ? 'collapsed' : ''}`}>
                  <div>
                    <div className="relative" style={{ background: 'var(--hud-code-bg, rgba(0,0,0,.15))' }}>
                      <pre className={`px-3 sm:px-4 py-3 text-[10px] text-t1 overflow-x-auto leading-relaxed font-mono transition-all duration-300 ${isExpanded ? 'max-h-[60vh]' : 'max-h-24'
                        }`}>
                        {entry.text}
                      </pre>
                      {/* Line number gutter effect */}
                      <div className="absolute top-0 left-0 w-8 h-full opacity-[0.03]" style={{ background: `linear-gradient(to right, rgba(var(--accent-rgb),1), transparent)` }} />
                      {/* Expand indicator when truncated */}
                      {!isExpanded && !isCollapsed && (
                        <div
                          className="absolute bottom-0 left-0 right-0 h-6 pointer-events-none"
                          style={{ background: 'linear-gradient(to top, var(--hud-code-bg, rgba(0,0,0,.15)), transparent)' }}
                        />
                      )}
                    </div>

                    {/* Footer with metadata */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 border-t text-[8px]" style={{ borderColor: 'rgba(var(--accent-rgb),.08)' }}>
                      <span className="text-acc font-bold tracking-wider uppercase">{getDeviceName(entry.sourceDevice, devices)}</span>
                      {entry.targetDevices && entry.targetDevices.length > 0 && (
                        <>
                          <ArrowRight size={8} className="text-t3" />
                          <span className="text-sec font-bold tracking-wider uppercase">
                            {entry.targetDevices.map(id => getDeviceName(id, devices)).join(', ')}
                          </span>
                        </>
                      )}
                      {entry.publicUrl && (
                        <span className="flex items-center gap-1 text-acc font-mono">
                          <ExternalLink size={7} /> <span className="truncate max-w-[100px] sm:max-w-none">{entry.publicUrl}</span>
                        </span>
                      )}
                      <div className="flex-1" />
                      <StatusDot status={entry.status} />
                      <span className="text-t3 font-mono tabular-nums">{timeAgo(entry.createdAt)}</span>
                      <span className="text-t3 font-mono tabular-nums hidden sm:inline">{timeRemaining(entry.expiresAt)}</span>

                      {/* Action buttons */}
                      <div className="flex gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleShare(entry.id)}
                          className="p-1.5 rounded text-t3 hover:text-pink active:text-pink transition-colors neon-border"
                          title="Share publicly"
                        >
                          <Globe size={10} />
                        </button>
                        <button
                          onClick={() => handleResend(entry.id)}
                          className="p-1.5 rounded text-t3 hover:text-acc active:text-acc transition-colors neon-border"
                          title="Resend"
                        >
                          <RotateCcw size={10} />
                        </button>
                        <button
                          onClick={() => handleDelete(entry.id)}
                          className="p-1.5 rounded text-t3 hover:text-err active:text-err transition-colors neon-border"
                          title="Delete"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
