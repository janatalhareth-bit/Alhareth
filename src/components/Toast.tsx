import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 end-4 z-[60] flex flex-col gap-2 max-w-sm w-full no-print pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#0F8A5F] dark:text-emerald-400 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#0B4F9E] dark:text-blue-400 shrink-0" />
          );
        const borderClass =
          t.type === 'success'
            ? 'border-emerald-200 dark:border-emerald-800'
            : t.type === 'error'
              ? 'border-red-200 dark:border-red-800'
              : 'border-blue-200 dark:border-blue-800';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border ${borderClass} bg-white dark:bg-[#111B2E] px-4 py-3 text-sm text-slate-800 dark:text-slate-100 shadow-lg animate-view`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 text-xs leading-relaxed font-medium">{t.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
