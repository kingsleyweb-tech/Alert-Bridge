import { create } from 'zustand';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface Toast {
  id: number;
  title: string;
  body?: string;
  tone: ToastTone;
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let n = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = ++n;
    set({ toasts: [...get().toasts.slice(-3), { ...t, id }] });
    setTimeout(() => get().dismiss(id), t.tone === 'error' || t.tone === 'warning' ? 6500 : 4200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}));

/** Fire-and-forget toast helper usable outside React components. */
export const toast = {
  success: (title: string, body?: string) => useToastStore.getState().push({ title, body, tone: 'success' }),
  info: (title: string, body?: string) => useToastStore.getState().push({ title, body, tone: 'info' }),
  warning: (title: string, body?: string) => useToastStore.getState().push({ title, body, tone: 'warning' }),
  error: (title: string, body?: string) => useToastStore.getState().push({ title, body, tone: 'error' }),
};
