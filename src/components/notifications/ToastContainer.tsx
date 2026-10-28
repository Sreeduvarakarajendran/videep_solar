import React from 'react';
import { useToastStore, ToastItem } from '@/stores/useToastStore';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none select-none"
    >
      {toasts.map((toast) => (
        <ToastItemCard key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
      ))}
    </div>
  );
};

const ToastItemCard: React.FC<{ toast: ToastItem; onDismiss: () => void }> = ({ toast, onDismiss }) => {
  const getStyles = () => {
    switch (toast.type) {
      case 'success':
        return {
          border: 'border-emerald-300 dark:border-emerald-800',
          bg: 'bg-white shadow-xl shadow-emerald-950/10',
          indicator: 'bg-emerald-500',
          icon: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />,
          title: 'text-emerald-950',
          text: 'text-slate-700',
        };
      case 'error':
        return {
          border: 'border-rose-300 dark:border-rose-800',
          bg: 'bg-white shadow-xl shadow-rose-950/10',
          indicator: 'bg-rose-500',
          icon: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />,
          title: 'text-rose-950',
          text: 'text-slate-700',
        };
      case 'warning':
        return {
          border: 'border-amber-300 dark:border-amber-800',
          bg: 'bg-white shadow-xl shadow-amber-950/10',
          indicator: 'bg-amber-500',
          icon: <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />,
          title: 'text-amber-950',
          text: 'text-slate-700',
        };
      case 'info':
      default:
        return {
          border: 'border-sky-300 dark:border-sky-800',
          bg: 'bg-white shadow-xl shadow-sky-950/10',
          indicator: 'bg-solar-500',
          icon: <Info className="h-5 w-5 text-solar-600 shrink-0 mt-0.5" />,
          title: 'text-navy-950',
          text: 'text-slate-700',
        };
    }
  };

  const style = getStyles();

  return (
    <div
      className={`pointer-events-auto relative overflow-hidden rounded-xl border ${style.border} ${style.bg} p-4 transition-all duration-300 animate-in fade-in slide-in-from-bottom-3`}
    >
      {/* Visual Accent Edge */}
      <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${style.indicator}`} />

      <div className="flex items-start gap-3 pl-1">
        {style.icon}
        <div className="flex-1 min-w-0 pr-2">
          {toast.title && (
            <h4 className={`text-xs font-bold leading-tight mb-0.5 ${style.title}`}>
              {toast.title}
            </h4>
          )}
          <p className={`text-xs leading-relaxed font-medium ${style.text}`}>
            {toast.message}
          </p>
          {toast.action && (
            <button
              onClick={toast.action.onClick}
              className="mt-2 text-xs font-bold text-solar-600 hover:text-solar-700 underline underline-offset-2 transition-colors cursor-pointer"
            >
              {toast.action.label}
            </button>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors hover:bg-slate-100 cursor-pointer -mr-1 -mt-1"
          title="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
