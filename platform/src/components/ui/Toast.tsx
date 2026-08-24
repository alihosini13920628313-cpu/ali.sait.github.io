'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Icon } from './Icon';

type Toast = { id: number; title: string; body?: string; kind: 'success' | 'error' | 'info' | 'warning' };
const ToastCtx = createContext<{ push: (t: Omit<Toast, 'id'>) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((s) => [...s, { ...t, id }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 inset-x-4 z-[100] flex flex-col items-center gap-2 sm:items-end" role="region" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-md border border-line bg-elevated p-3.5 shadow-lg">
            <span className={`mt-0.5 shrink-0 ${
              t.kind === 'success' ? 'text-success' : t.kind === 'error' ? 'text-danger' : t.kind === 'warning' ? 'text-warning' : 'text-brand-600'}`}>
              <Icon name={t.kind === 'success' ? 'check' : t.kind === 'error' ? 'warn' : t.kind === 'warning' ? 'warn' : 'info'} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.body && <p className="mt-0.5 text-xs leading-6 text-muted">{t.body}</p>}
            </div>
            <button onClick={() => setToasts((s) => s.filter((x) => x.id !== t.id))} className="icon-btn h-6 w-6" aria-label="بستن">
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
