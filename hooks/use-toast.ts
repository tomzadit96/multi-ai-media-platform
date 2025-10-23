import { useState, useCallback } from 'react';

export interface Toast {
  id?: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastState {
  toasts: Toast[];
}

let toastCount = 0;

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback(
    ({ title, description, variant = 'default', duration = 5000, action }: Toast) => {
      const id = (++toastCount).toString();
      const newToast: Toast = { id, title, description, variant, duration, action };

      setToasts((prevToasts) => [...prevToasts, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          setToasts((prevToasts) => prevToasts.filter((t) => t.id !== id));
        }, duration);
      }

      return id;
    },
    []
  );

  const dismiss = useCallback((toastId?: string) => {
    setToasts((prevToasts) =>
      toastId ? prevToasts.filter((t) => t.id !== toastId) : []
    );
  }, []);

  return {
    toast,
    dismiss,
    toasts,
  };
}