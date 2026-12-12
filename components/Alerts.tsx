"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import MButton from "@/components/MButton";
import { plainButton, primaryButton } from "@/lib/styles";

type ToastType = "success" | "error";

type Toast = {
  id: number;
  type: ToastType;
  message: string;
};

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean; // red confirm button, for deletes
};

type Alerts = {
  success: (message: string) => void;
  error: (message: string) => void;
  // Asks a yes/no question in a dialog. Resolves true when confirmed.
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const AlertsContext = createContext<Alerts | null>(null);

// const alerts = useAlerts();  alerts.success("Saved");  await alerts.confirm({ title: "Delete?" })
export const useAlerts = () => {
  const alerts = useContext(AlertsContext);
  if (!alerts) throw new Error("useAlerts must be used inside AlertsProvider");
  return alerts;
};

const TOAST_TIME = 3500; // ms a toast stays on screen

export function AlertsProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<
    (ConfirmOptions & { resolve: (confirmed: boolean) => void }) | null
  >(null);
  const nextId = useRef(0);

  const dismiss = useCallback(
    (id: number) => setToasts((list) => list.filter((toast) => toast.id !== id)),
    []
  );

  const show = useCallback(
    (type: ToastType, message: string) => {
      const id = nextId.current++;
      // Keep at most three on screen
      setToasts((list) => [...list.slice(-2), { id, type, message }]);
      window.setTimeout(() => dismiss(id), TOAST_TIME);
    },
    [dismiss]
  );

  const alerts = useMemo<Alerts>(
    () => ({
      success: (message) => show("success", message),
      error: (message) => show("error", message),
      confirm: (options) =>
        new Promise<boolean>((resolve) => setDialog({ ...options, resolve })),
    }),
    [show]
  );

  const answer = useCallback(
    (confirmed: boolean) => {
      dialog?.resolve(confirmed);
      setDialog(null);
    },
    [dialog]
  );

  // Escape cancels the confirm dialog
  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && answer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, answer]);

  return (
    <AlertsContext.Provider value={alerts}>
      {children}

      {/* Toasts: top of the screen on phones (clear of the action bar), bottom-right on larger screens */}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:items-end">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              role={toast.type === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              onClick={() => dismiss(toast.id)}
              className="pointer-events-auto flex w-full max-w-sm cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-lg sm:w-80"
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  toast.type === "error" ? "bg-danger-bg text-danger" : "bg-accent/15 text-accent"
                }`}
              >
                {toast.type === "error" ? "!" : "✓"}
              </span>
              <p className="min-w-0 flex-1 break-words text-sm font-medium text-fg">
                {toast.message}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Confirm dialog */}
      <AnimatePresence>
        {dialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => answer(false)}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-title"
              aria-describedby={dialog.message ? "confirm-message" : undefined}
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl sm:p-6"
            >
              <h2 id="confirm-title" className="break-words text-lg font-semibold text-fg">
                {dialog.title}
              </h2>
              {dialog.message && (
                <p id="confirm-message" className="mt-2 break-words text-sm text-muted">
                  {dialog.message}
                </p>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <MButton type="button" onClick={() => answer(false)} className={plainButton}>
                  {dialog.cancelLabel || "Cancel"}
                </MButton>
                <MButton
                  type="button"
                  autoFocus
                  onClick={() => answer(true)}
                  className={
                    dialog.danger
                      ? "h-11 rounded-lg bg-danger px-5 font-medium text-bg transition-opacity hover:opacity-90"
                      : primaryButton
                  }
                >
                  {dialog.confirmLabel || "Confirm"}
                </MButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AlertsContext.Provider>
  );
}
