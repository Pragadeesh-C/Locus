import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchMediaFiles, getMediaStreamUrl } from '../api';
import { formatBytes } from '../utils';
import type { MediaFile } from '../types';
import { Play, Pause, SkipBack, SkipForward, Volume2, Maximize2, X, Music, Film, Image, Radio, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';

function getMediaType(mimeType: string): 'video' | 'audio' | 'image' {
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'image';
}

const typeColors = { video: 'text-violet', audio: 'text-neon', image: 'text-pink' } as const;
const typeIcons = { video: Film, audio: Music, image: Image } as const;

function MediaIcon({ mimeType, size = 18 }: { mimeType: string; size?: number }) {
  const t = getMediaType(mimeType);
  const Icon = typeIcons[t];
  return <Icon size={size} className={typeColors[t]} />;
}

function formatTime(s: number): string {
  if (!isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export function MediaPage() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [filter, setFilter] = useState<'all' | 'video' | 'audio' | 'image'>('all');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await fetchMediaFiles();
      setFiles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load media');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!playing) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          if (!mediaRef.current) return;
          if (mediaRef.current.paused) { mediaRef.current.play(); } else { mediaRef.current.pause(); }
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (mediaRef.current) mediaRef.current.currentTime = Math.max(0, mediaRef.current.currentTime - 10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (mediaRef.current) mediaRef.current.currentTime = Math.min(duration, mediaRef.current.currentTime + 10);
          break;
        case 'KeyF':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'Escape':
          setPlaying(null); setCurrentTime(0); setDuration(0);
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [playing, duration]);

  const toggleFullscreen = useCallback(() => {
    if (!playerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      playerRef.current.requestFullscreen();
    }
  }, []);

  const current = files.find(m => m.id === playing);
  const filtered = filter === 'all' ? files : files.filter(m => getMediaType(m.mimeType) === filter);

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
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-4 sm:space-y-5 anim-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Radio size={14} className="text-violet" />
          <div>
            <h1 className="text-[11px] font-black tracking-[0.3em] text-violet">MEDIA LIBRARY</h1>
            <p className="text-[8px] text-t3 mt-0.5 font-mono">STREAM // BROWSE // ALL NODES</p>
          </div>
        </div>
        <div className="neon-border hud-panel rounded px-2.5 py-1 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
          <span className="text-[8px] text-t1 font-black font-mono">{files.length}</span>
          <span className="text-[7px] text-t3 font-bold tracking-[0.15em]">FILES</span>
        </div>
      </div>

      {/* Filter tabs + stats */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-0.5 neon-border hud-panel rounded-lg p-0.5 hud-corners" style={{ position: 'relative' }}>
          {(['all', 'video', 'audio', 'image'] as const).map(t => {
            const count = t === 'all' ? files.length : files.filter(m => getMediaType(m.mimeType) === t).length;
            return (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`px-2.5 sm:px-3 py-1.5 rounded text-[8px] font-bold tracking-[0.15em] transition-all ${
                  filter === t ? 'bg-acc/10 text-acc neon-border' : 'text-t3 hover:text-t2'
                }`}
              >
                {t.toUpperCase()}
                <span className="ml-1 opacity-50 font-mono">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Quick stats */}
        <div className="flex gap-1.5 ml-auto">
          {(['video', 'audio', 'image'] as const).map(type => {
            const Icon = typeIcons[type];
            const count = files.filter(m => getMediaType(m.mimeType) === type).length;
            return (
              <div key={type} className="neon-border hud-panel rounded px-2 py-1 flex items-center gap-1.5 hud-corners" style={{ position: 'relative' }}>
                <Icon size={9} className={typeColors[type]} />
                <span className="text-[9px] font-black font-mono text-t1">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Media grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
        {filtered.map((m, idx) => (
          <div
            key={m.id}
            onClick={() => { setPlaying(m.id); setIsPlaying(true); }}
            className="group neon-border hud-panel rounded-xl overflow-hidden cursor-pointer transition-all duration-200 hover:scale-[1.02] hud-corners"
            style={{ position: 'relative' }}
          >
            {/* Thumbnail */}
            <div className="aspect-video flex items-center justify-center relative" style={{ background: 'var(--hud-code-bg, rgba(0,0,0,.15))' }}>
              <MediaIcon mimeType={m.mimeType} />
              {/* Hover play overlay */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors">
                <div className="w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity neon-border hud-panel">
                  <Play size={12} className="text-acc ml-0.5" />
                </div>
              </div>
              {/* Duration badge */}
              {m.duration && (
                <span className="absolute bottom-1.5 right-1.5 text-[7px] px-1.5 py-0.5 rounded font-bold tabular-nums font-mono neon-border hud-panel text-t1" style={{ position: 'relative' }}>
                  {m.duration}
                </span>
              )}
              {/* Index marker */}
              <span className="absolute top-1 left-1.5 text-[6px] text-t3 font-mono opacity-30">#{(idx + 1).toString().padStart(2, '0')}</span>
            </div>

            {/* Info */}
            <div className="p-2 sm:p-3">
              <p className="text-[9px] text-t0 font-bold truncate font-mono">{m.filename}</p>
              <div className="flex items-center gap-2 mt-1 text-[7px] text-t3 font-mono">
                <span>[{formatBytes(m.fileSize)}]</span>
                <span className="text-acc uppercase font-bold tracking-wider">{m.sourceStorage}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Player modal */}
      {current && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 anim-in" onClick={() => { setPlaying(null); setCurrentTime(0); setDuration(0); }}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <div ref={playerRef} className="relative w-full sm:max-w-2xl pane-3 rounded-2xl anim-up neon-border" onClick={e => e.stopPropagation()}>
            {/* Close */}
            <button
              onClick={() => { setPlaying(null); setCurrentTime(0); setDuration(0); }}
              className="absolute -top-3 -right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center text-t3 hover:text-t1 bg-black/80 neon-border hud-panel"
            >
              <X size={14} />
            </button>

            {/* Video/Audio/Image area */}
            <div className="aspect-video bg-black flex items-center justify-center relative rounded-t-2xl overflow-hidden">
              {getMediaType(current.mimeType) === 'video' ? (
                <video
                  ref={el => { mediaRef.current = el; }}
                  src={getMediaStreamUrl(current.id)}
                  className="w-full h-full object-contain"
                  autoPlay
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={e => setCurrentTime((e.target as HTMLVideoElement).currentTime)}
                  onLoadedMetadata={e => setDuration((e.target as HTMLVideoElement).duration)}
                  onEnded={() => setIsPlaying(false)}
                />
              ) : getMediaType(current.mimeType) === 'audio' ? (
                <>
                  <MediaIcon mimeType={current.mimeType} size={32} />
                  <audio
                    ref={el => { mediaRef.current = el; }}
                    src={getMediaStreamUrl(current.id)}
                    autoPlay
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={e => setCurrentTime((e.target as HTMLAudioElement).currentTime)}
                    onLoadedMetadata={e => setDuration((e.target as HTMLAudioElement).duration)}
                    onEnded={() => setIsPlaying(false)}
                  />
                </>
              ) : (
                <img
                  src={getMediaStreamUrl(current.id)}
                  className="w-full h-full object-contain"
                  alt={current.filename}
                />
              )}
              {/* Now playing badge */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 neon-border hud-panel rounded px-2 py-1 hud-corners" style={{ position: 'relative' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" style={{ boxShadow: '0 0 6px rgba(0,230,138,.5)' }} />
                <span className="text-[7px] text-ok font-bold tracking-[0.2em]">NOW PLAYING</span>
              </div>
            </div>

            {/* Controls */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-t0 font-bold truncate font-mono">{current.filename}</p>
                  <p className="text-[8px] text-t3 mt-0.5 font-mono">[{formatBytes(current.fileSize)}] // {current.sourceStorage.toUpperCase()}</p>
                </div>
                <Maximize2 size={12} className="text-t3 cursor-pointer hover:text-t1 flex-shrink-0 ml-3" onClick={toggleFullscreen} />
              </div>

              {/* Progress bar */}
              {getMediaType(current.mimeType) !== 'image' && (
                <div
                  className="h-1.5 rounded-full overflow-hidden neon-border mb-3 cursor-pointer"
                  style={{ position: 'relative' }}
                  onClick={e => {
                    if (!mediaRef.current || !duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = (e.clientX - rect.left) / rect.width;
                    mediaRef.current.currentTime = pct * duration;
                  }}
                >
                  <div className="h-full rounded-full flow-bar" style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }} />
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[8px] text-t3 tabular-nums font-mono">
                  <span>{formatTime(currentTime)}</span><span className="text-t3/50">/</span><span>{formatTime(duration)}</span>
                </div>
                {getMediaType(current.mimeType) !== 'image' && (
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => { if (mediaRef.current) mediaRef.current.currentTime = Math.max(0, mediaRef.current.currentTime - 10); }}
                      className="text-t3 hover:text-t1 active:text-t1 transition-colors p-1"
                    >
                      <SkipBack size={14} />
                    </button>
                    <button
                      onClick={() => {
                        if (!mediaRef.current) return;
                        if (isPlaying) { mediaRef.current.pause(); } else { mediaRef.current.play(); }
                      }}
                      className="w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors neon-border hud-panel"
                      style={{ position: 'relative' }}
                    >
                      {isPlaying ? <Pause size={14} className="text-acc" /> : <Play size={14} className="ml-0.5 text-acc" />}
                    </button>
                    <button
                      onClick={() => { if (mediaRef.current) mediaRef.current.currentTime = Math.min(duration, mediaRef.current.currentTime + 10); }}
                      className="text-t3 hover:text-t1 active:text-t1 transition-colors p-1"
                    >
                      <SkipForward size={14} />
                    </button>
                  </div>
                )}
                {getMediaType(current.mimeType) !== 'image' && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    <Volume2 size={12} className="text-t3" />
                    <div
                      className="w-16 h-1 rounded-full overflow-hidden neon-border cursor-pointer"
                      style={{ position: 'relative' }}
                      onClick={e => {
                        if (!mediaRef.current) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        mediaRef.current.volume = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      }}
                    >
                      <div className="h-full rounded-full flow-bar" style={{ width: `${(mediaRef.current?.volume ?? 0.67) * 100}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
