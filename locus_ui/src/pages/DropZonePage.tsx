import { useState, useCallback, useEffect, useRef } from 'react';
import { fetchDropZoneFiles, uploadDropZoneFile, deleteDropZoneFile, getDropZoneDownloadUrl } from '../api';
import { getDeviceName, formatBytes, timeAgo } from '../utils';
import { useDevices } from '../DeviceContext';
import type { DropZoneFile } from '../types';
import { CloudUpload, Download, Trash2, File, Image, Film, Archive, FileText, Database, Loader2 } from 'lucide-react';
import { useToast } from '../components/Toast';

function typeIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'png', 'gif', 'webp', 'svg'].includes(ext)) return <Image size={14} className="text-pink" />;
  if (['mp4', 'mov', 'webm'].includes(ext)) return <Film size={14} className="text-violet" />;
  if (['zip', 'tar', 'gz'].includes(ext)) return <Archive size={14} className="text-amber" />;
  if (['pdf', 'doc', 'txt', 'md'].includes(ext)) return <FileText size={14} className="text-sky" />;
  return <File size={14} className="text-t2" />;
}

export function DropZonePage() {
  const [drag, setDrag] = useState(false);
  const [files, setFiles] = useState<DropZoneFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { devices } = useDevices();
  const { toast } = useToast();

  const loadFiles = useCallback(() => {
    setLoading(true);
    fetchDropZoneFiles()
      .then((data) => setFiles(data))
      .catch((err) => {
        console.error('Failed to load dropzone files:', err);
        setFiles([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const newFile = await uploadDropZoneFile(file);
      setFiles(prev => [newFile, ...prev]);
      toast('FILE UPLOADED', 'success');
    } catch (err) {
      console.error('Upload failed:', err);
      toast('UPLOAD FAILED', 'error');
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = '';
  }

  async function handleDelete(id: string) {
    try {
      await deleteDropZoneFile(id);
      setFiles(prev => prev.filter(f => f.id !== id));
      toast('FILE DELETED', 'delete');
    } catch (err) {
      console.error('Delete failed:', err);
      toast('DELETE FAILED', 'error');
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4 sm:space-y-5 anim-in">
      <div className="flex items-center gap-3">
        <Database size={14} className="text-amber" />
        <div>
          <h1 className="text-[11px] font-black tracking-[0.3em] text-amber">DROP ZONE</h1>
          <p className="text-[8px] text-t3 mt-0.5 font-mono">SHARED HUB STORAGE // ALL DEVICES</p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileSelect}
      />

      <div
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-xl p-6 sm:p-10 flex flex-col items-center gap-3 border-2 border-dashed transition-all cursor-pointer hud-corners ${
          drag ? 'border-acc/30 neon-pulse' : 'neon-border'
        }`}
        style={{ position: 'relative', background: drag ? 'rgba(var(--accent-rgb),.03)' : 'transparent' }}
      >
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-transform neon-border ${drag ? 'scale-110' : ''}`} style={{ position: 'relative' }}>
          {uploading ? (
            <Loader2 size={20} className="text-acc animate-spin" />
          ) : (
            <CloudUpload size={20} className={drag ? 'text-acc' : 'text-t2'} />
          )}
        </div>
        <div className="text-center">
          <p className="text-[10px] text-t1 font-bold tracking-wider">
            {uploading ? 'UPLOADING...' : 'DROP FILES HERE OR CLICK TO BROWSE'}
          </p>
          <p className="text-[8px] text-t3 mt-1 font-mono">// FILES PERSIST UNTIL MANUAL DELETE</p>
        </div>
      </div>

      <div className="flex gap-1.5">
        <div className="neon-border hud-panel rounded px-2.5 sm:px-3 py-1.5 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
          <span className="text-sm sm:text-base font-black text-t1 font-mono">{files.length}</span>
          <span className="text-[7px] text-t3 tracking-[0.15em] font-bold">FILES</span>
        </div>
        <div className="neon-border-sec hud-panel rounded px-2.5 sm:px-3 py-1.5 flex items-center gap-2 hud-corners" style={{ position: 'relative' }}>
          <span className="text-sm sm:text-base font-black text-sec tabular-nums font-mono">
            {formatBytes(files.reduce((a, f) => a + f.fileSize, 0))}
          </span>
          <span className="text-[7px] text-t3 tracking-[0.15em] font-bold">TOTAL</span>
        </div>
      </div>

      <div className="space-y-1.5">
        {loading ? (
          <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
            <div className="flex items-center justify-center gap-2">
              <Loader2 size={14} className="text-amber animate-spin" />
              <span className="text-[10px] text-t3 font-mono">LOADING FILES...</span>
            </div>
          </div>
        ) : files.length === 0 ? (
          <div className="neon-border hud-panel rounded-xl p-12 text-center hud-corners" style={{ position: 'relative' }}>
            <p className="text-[10px] text-t3 font-mono">// DROP ZONE EMPTY</p>
          </div>
        ) : (
          files.map(f => (
            <div key={f.id} className="group neon-border hud-panel rounded-lg px-3 sm:px-4 py-3 flex items-center gap-3 hud-corners" style={{ position: 'relative' }}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 neon-border" style={{ position: 'relative' }}>
                {typeIcon(f.filename)}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] text-t0 font-bold truncate block font-mono">{f.filename}</span>
                <div className="flex items-center gap-2 mt-0.5 text-[8px] text-t3 font-mono">
                  <span>[{formatBytes(f.fileSize)}]</span>
                  <span className="hidden sm:inline text-acc uppercase font-bold tracking-wider">{getDeviceName(f.uploadedBy, devices)}</span>
                  <span className="tabular-nums">{timeAgo(f.uploadedAt)}</span>
                </div>
              </div>
              <div className="flex gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <a
                  href={getDropZoneDownloadUrl(f.id)}
                  className="p-2 sm:p-1.5 rounded text-t3 hover:text-acc active:text-acc transition-colors neon-border"
                  onClick={e => e.stopPropagation()}
                >
                  <Download size={12} />
                </a>
                <button
                  onClick={() => handleDelete(f.id)}
                  className="p-2 sm:p-1.5 rounded text-t3 hover:text-err active:text-err transition-colors neon-border"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
