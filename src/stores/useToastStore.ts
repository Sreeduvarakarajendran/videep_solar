import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
  action?: ToastAction;
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => string;
  removeToast: (id: string) => void;
  clearAll: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newToast: ToastItem = { ...toast, id };
    
    set((state) => ({
      toasts: [...state.toasts, newToast],
    }));

    const duration = toast.duration ?? 4000;
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
    }

    return id;
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  clearAll: () => set({ toasts: [] }),
}));

// Ergonomic helper API for components & services
export const toast = {
  success: (message: string, title?: string, duration?: number) => {
    return useToastStore.getState().addToast({ type: 'success', message, title, duration });
  },
  error: (message: string, title?: string, duration?: number) => {
    return useToastStore.getState().addToast({ type: 'error', message, title, duration: duration ?? 6000 });
  },
  warning: (message: string, title?: string, duration?: number) => {
    return useToastStore.getState().addToast({ type: 'warning', message, title, duration: duration ?? 5000 });
  },
  info: (message: string, title?: string, duration?: number) => {
    return useToastStore.getState().addToast({ type: 'info', message, title, duration });
  },
  custom: (params: Omit<ToastItem, 'id'>) => {
    return useToastStore.getState().addToast(params);
  },
  dismiss: (id: string) => {
    useToastStore.getState().removeToast(id);
  },
};
