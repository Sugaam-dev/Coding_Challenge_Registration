"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastInput {
  type?: ToastType;
  title?: string;
  message: string;
  durationMs?: number;
}

interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  durationMs: number;
}

interface ToastContextValue {
  notify: (input: ToastInput) => void;
  success: (message: string, title?: string, durationMs?: number) => void;
  error: (message: string, title?: string, durationMs?: number) => void;
  warning: (message: string, title?: string, durationMs?: number) => void;
  info: (message: string, title?: string, durationMs?: number) => void;
  dismiss: (id: string) => void;
}

const noop = () => {};
const ToastContext = createContext<ToastContextValue>({
  notify: noop,
  success: noop,
  error: noop,
  warning: noop,
  info: noop,
  dismiss: noop,
});

const DEFAULT_DURATION: Record<ToastType, number> = {
  success: 4000,
  info: 4500,
  warning: 5500,
  error: 6000,
};

const STYLES: Record<
  ToastType,
  {
    border: string;
    bg: string;
    iconColor: string;
    bar: string;
    titleDefault: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  success: {
    border: "border-emerald-400/40",
    bg: "bg-[#091c18]/95",
    iconColor: "text-emerald-400",
    bar: "bg-emerald-400",
    titleDefault: "Success",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-rose-400/45",
    bg: "bg-[#1f0b14]/95",
    iconColor: "text-rose-400",
    bar: "bg-rose-400",
    titleDefault: "Error",
    Icon: AlertCircle,
  },
  warning: {
    border: "border-amber-400/45",
    bg: "bg-[#1f1708]/95",
    iconColor: "text-amber-300",
    bar: "bg-amber-400",
    titleDefault: "Warning",
    Icon: AlertTriangle,
  },
  info: {
    border: "border-[#00D4FF]/45",
    bg: "bg-[#09162b]/95",
    iconColor: "text-[#00D4FF]",
    bar: "bg-[#00D4FF]",
    titleDefault: "Notice",
    Icon: Info,
  },
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.durationMs);
  const startedAtRef = useRef(Date.now());

  useEffect(() => {
    if (paused) {
      remainingRef.current = Math.max(200, remainingRef.current - (Date.now() - startedAtRef.current));
      return;
    }
    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, remainingRef.current);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss, paused]);

  const st = STYLES[item.type];
  const Icon = st.Icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.96 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      role={item.type === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative w-full overflow-hidden rounded-2xl border ${st.border} ${st.bg} px-4 py-3 text-white shadow-[0_18px_40px_-10px_rgba(0,0,0,0.75)] backdrop-blur-xl`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${st.iconColor}`} />
        <div className="min-w-0 flex-1">
          {item.title && <p className="text-xs font-bold tracking-wide text-white">{item.title}</p>}
          <p className={`text-xs leading-relaxed text-slate-100 ${item.title ? "mt-0.5" : "font-medium"}`}>
            {item.message}
          </p>
        </div>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => onDismiss(item.id)}
          className="rounded-lg p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {!paused && (
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: item.durationMs / 1000, ease: "linear" }}
          className={`absolute bottom-0 left-0 right-0 h-0.5 origin-left opacity-80 ${st.bar}`}
        />
      )}
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastShownRef = useRef<{ key: string; at: number } | null>(null);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((input: ToastInput) => {
    const cleanMsg = (input.message || "").trim();
    if (!cleanMsg) return;
    const type: ToastType = input.type || "info";
    const key = `${type}:${cleanMsg}`;
    const now = Date.now();
    if (lastShownRef.current && lastShownRef.current.key === key && now - lastShownRef.current.at < 1500) {
      return;
    }
    lastShownRef.current = { key, at: now };

    const id = `${now}_${Math.random().toString(36).slice(2, 8)}`;
    const durationMs = input.durationMs ?? DEFAULT_DURATION[type];

    setToasts((prev) => [...prev.slice(-2), { id, type, title: input.title, message: cleanMsg, durationMs }]);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      notify,
      success: (message, title, durationMs) => notify({ type: "success", message, title, durationMs }),
      error: (message, title, durationMs) => notify({ type: "error", message, title, durationMs }),
      warning: (message, title, durationMs) => notify({ type: "warning", message, title, durationMs }),
      info: (message, title, durationMs) => notify({ type: "info", message, title, durationMs }),
      dismiss,
    }),
    [dismiss, notify]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[120] flex flex-col items-center gap-2.5 px-3 sm:top-4 sm:px-6"
      >
        <div className="flex w-full max-w-md flex-col gap-2.5">
          <AnimatePresence initial={false}>
            {toasts.map((item) => (
              <ToastCard key={item.id} item={item} onDismiss={dismiss} />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
