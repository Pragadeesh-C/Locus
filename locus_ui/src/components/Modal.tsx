import { X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, subtitle, children }: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center anim-in"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative w-full sm:max-w-md pane-3 rounded-t-2xl sm:rounded-2xl overflow-hidden anim-up max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-border">
          <div>
            <h2 className="text-[11px] font-bold tracking-[0.2em] text-t0">{title}</h2>
            {subtitle && <p className="text-[10px] text-t3 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-t3 hover:text-t1 hover:bg-surface-2 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
        {/* Body */}
        <div className="px-4 sm:px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
