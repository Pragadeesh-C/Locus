const colors: Record<string, string> = {
  online: 'bg-ok',
  offline: 'bg-t3',
  pending: 'bg-amber',
  delivered: 'bg-ok',
  failed: 'bg-err',
  completed: 'bg-ok',
  in_progress: 'bg-sky',
};

export function StatusDot({ status, showLabel = true }: { status: string; showLabel?: boolean }) {
  const c = colors[status] ?? 'bg-t3';
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-1.5 h-1.5 rounded-full ${c} ${status === 'online' || status === 'in_progress' ? 'animate-pulse' : ''}`} />
      {showLabel && <span className="text-[9px] text-t2 uppercase tracking-wider font-medium">{status.replace('_', ' ')}</span>}
    </span>
  );
}
