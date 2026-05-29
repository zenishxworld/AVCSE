import { useEffect, useState } from 'react';
import type { ToastActionElement, ToastProps } from './toast';

const TOAST_LIMIT = 3;
const TOAST_REMOVE_DELAY = 4000;

type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
};

let count = 0;
function genId() {
  count = (count + 1) % Number.MAX_VALUE;
  return count.toString();
}

type Toast = Omit<ToasterToast, 'id'>;

let listeners: Array<(toasts: ToasterToast[]) => void> = [];
let memoryToasts: ToasterToast[] = [];

function dispatch(toasts: ToasterToast[]) {
  memoryToasts = toasts;
  listeners.forEach((l) => l(toasts));
}

export function toast(props: Toast) {
  const id = genId();
  const update = (p: ToasterToast) => dispatch(memoryToasts.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const dismiss = () => dispatch(memoryToasts.filter((t) => t.id !== id));

  dispatch([
    ...memoryToasts.slice(-TOAST_LIMIT + 1),
    { id, ...props, open: true, onOpenChange: (open) => { if (!open) { dismiss(); } } },
  ]);

  setTimeout(dismiss, TOAST_REMOVE_DELAY);
  return { id, dismiss, update };
}

export function useToast() {
  const [toasts, setToasts] = useState<ToasterToast[]>(memoryToasts);

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  return {
    toasts,
    toast,
    dismiss: (id?: string) => {
      if (id) dispatch(memoryToasts.filter((t) => t.id !== id));
      else dispatch([]);
    },
  };
}
