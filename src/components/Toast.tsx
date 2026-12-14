import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
  tone?: "success" | "error" | "info";
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className="pointer-events-none fixed top-14 left-0 right-0 z-50 flex justify-center px-4 pt-[env(safe-area-inset-top)]">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`max-w-[390px] w-auto px-4 py-2.5 rounded-2xl shadow-lg border text-xs font-medium flex items-center gap-2 ${
              toast.tone === "error"
                ? "bg-rose-950 text-rose-50 border-rose-800"
                : toast.tone === "info"
                ? "bg-slate-900 text-white border-slate-800"
                : "bg-teal-900 text-white border-teal-800"
            }`}
          >
            {toast.tone === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            ) : toast.tone === "info" ? (
              <Info className="w-4 h-4 text-teal-300 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
