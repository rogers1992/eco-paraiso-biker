"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, Info, TriangleAlert, X } from "lucide-react";

export type ToastTone = "default" | "success" | "error";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  tone?: ToastTone;
  action?: ToastAction;
  /** Milisegundos antes de cerrarse automáticamente. `0` lo mantiene abierto. */
  duration?: number;
}

interface ToastItem extends Required<Omit<ToastOptions, "action">> {
  id: number;
  message: string;
  action?: ToastAction;
}

interface ToastContextValue {
  toast: (message: string, options?: ToastOptions) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION = 4000;

/**
 * Detecta el montaje sin setState dentro de un efecto.
 * El portal solo puede crearse en el cliente.
 */
const emptySubscribe = () => () => {};

function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

const TONE_STYLES: Record<ToastTone, string> = {
  default: "border-border bg-card text-foreground",
  success: "border-success-200 bg-success-50 text-success-700",
  error: "border-destructive/30 bg-destructive/10 text-destructive",
};

const TONE_ICONS: Record<ToastTone, typeof Check> = {
  default: Info,
  success: Check,
  error: TriangleAlert,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const isMounted = useIsMounted();
  const counterRef = useRef(0);
  const timersRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      counterRef.current += 1;
      const id = counterRef.current;
      const duration = options.duration ?? DEFAULT_DURATION;
      const item: ToastItem = {
        id,
        message,
        tone: options.tone ?? "default",
        duration,
        action: options.action,
      };

      setToasts((current) => [...current.slice(-2), item]);

      if (duration > 0) {
        timersRef.current.set(
          id,
          setTimeout(() => dismiss(id), duration)
        );
      }
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {isMounted &&
        createPortal(
          <div
            aria-live="polite"
            aria-atomic="false"
            className="pointer-events-none fixed inset-x-0 bottom-[max(5rem,calc(env(safe-area-inset-bottom)+5rem))] z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6"
          >
            {toasts.map((item) => {
              const Icon = TONE_ICONS[item.tone];
              return (
                <div
                  key={item.id}
                  className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${TONE_STYLES[item.tone]}`}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  <p className="min-w-0 flex-1 text-sm font-medium">{item.message}</p>
                  {item.action && (
                    <button
                      type="button"
                      onClick={() => {
                        item.action?.onClick();
                        dismiss(item.id);
                      }}
                      className="shrink-0 rounded-full px-3 py-1 text-sm font-bold underline-offset-4 hover:underline"
                    >
                      {item.action.label}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => dismiss(item.id)}
                    aria-label="Cerrar aviso"
                    className="shrink-0 rounded-full p-1 opacity-60 transition-opacity hover:opacity-100"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de ToastProvider");
  }
  return context;
}
