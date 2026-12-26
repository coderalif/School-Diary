"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (options: Omit<ToastItem, "id">) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const ICONS = {
  success: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />,
  error:   <AlertCircle  className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />,
  info:    <Info         className="mt-0.5 h-4 w-4 shrink-0 text-primary" />,
};

const STYLES = {
  success: "border-emerald-200/70 bg-white dark:bg-card dark:border-emerald-900/50",
  error:   "border-red-200/70 bg-white dark:bg-card dark:border-red-900/50",
  info:    "border-primary/20 bg-white dark:bg-card dark:border-primary/20",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    ({ title, description, type }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, type }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="fixed bottom-5 right-5 z-50 flex w-full max-w-[360px] flex-col gap-2.5"
        aria-live="polite"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={cn(
              "animate-fade-up flex items-start gap-3 rounded-2xl border p-4 shadow-lg backdrop-blur-sm",
              STYLES[item.type]
            )}
          >
            {ICONS[item.type]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground leading-snug">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
}
