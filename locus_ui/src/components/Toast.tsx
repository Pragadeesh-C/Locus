import { useState, useEffect, useCallback, createContext, useContext, type ReactNode } from 'react';
import { Check, X, AlertTriangle, Info, Copy, Trash2 } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info' | 'copy' | 'delete';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
  leaving?: boolean;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>(null!);
export const useToast = () => useContext(ToastContext);

const icons: Record<ToastType, typeof Check> = {
  success: Check,
  error: X,
  warning: AlertTriangle,
  info: Info,
  copy: Copy,
  delete: Trash2,
};

const colors: Record<ToastType, string> = {
  success: 'text-ok',
  error: 'text-err',
  warning: 'text-amber',
  info: 'text-acc',
  copy: 'text-acc',
  delete: 'text-err',
};

let _id = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++_id;
    setToasts(prev => [...prev, { id, message, type }]);
    // start leave animation after 2.2s
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, leaving: true } : t));
    }, 2200);
    // remove after animation
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 2500);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast container */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[200] flex flex-col-reverse items-center gap-2 pointer-events-none">
        {toasts.map(t => {
          const Icon = icons[t.type];
          return (
            <div
              key={t.id}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl neon-border hud-panel hud-corners pointer-events-auto ${
                t.leaving ? 'animate-toast-out' : 'animate-toast-in'
              }`}
              style={{ position: 'relative' }}
            >
              <Icon size={12} className={colors[t.type]} />
              <span className="text-[9px] text-t1 font-bold tracking-wider font-mono whitespace-nowrap">{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
