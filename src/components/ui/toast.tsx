"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Undo2, X } from "lucide-react";
import { TOAST_VARIANTS } from "@/lib/motion";

export interface ToastItem {
  id: number;
  message: string;
  onUndo?: () => void;
  durationMs?: number;
}

interface ToastBannerProps {
  toast: ToastItem | null;
  onDismiss: () => void;
}

/**
 * Bottom-centre Undo Toast in Skillo's dark-teal surface with white text.
 * Replaces on rapid successive actions, announces politely to screen readers,
 * pauses auto-dismiss on hover/focus, and cleans up timers on unmount.
 */
export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!toast || paused) return;
    const ms = toast.durationMs ?? 4000;
    timerRef.current = window.setTimeout(() => {
      onDismiss();
    }, ms);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [toast, paused, onDismiss]);

  return (
    <div
      className="fixed bottom-24 lg:bottom-6 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            variants={TOAST_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className="pointer-events-auto max-w-md w-auto rounded-full bg-text-primary text-white shadow-[var(--shadow-overlay)] pl-5 pr-2 py-2 flex items-center gap-3"
          >
            <span className="text-[15px] font-medium leading-snug">
              {toast.message}
            </span>

            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  onDismiss();
                }}
                className="min-h-[36px] px-3.5 rounded-full bg-aqua text-text-primary text-sm font-bold hover:bg-periwinkle inline-flex items-center gap-1.5 shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="min-w-[36px] min-h-[36px] rounded-full text-white/80 hover:text-white hover:bg-white/10 inline-flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
