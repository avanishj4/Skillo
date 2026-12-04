"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import {
  BACKDROP_TRANSITION,
  EXPAND_SPRING,
  MODAL_PANEL_VARIANTS,
  MOTION_EASE_ENTER,
  prefersReducedMotion,
} from "@/lib/motion";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

export type ModalHeaderTone =
  | "periwinkle-soft"
  | "teal-soft"
  | "aqua-soft"
  | "deep-green-soft"
  | "slate-soft";

const HEADER_TONE_CLASSES: Record<ModalHeaderTone, string> = {
  "periwinkle-soft": "bg-periwinkle-soft",
  "teal-soft": "bg-teal-soft",
  "aqua-soft": "bg-aqua-soft",
  "deep-green-soft": "bg-deep-green-soft",
  "slate-soft": "bg-slate-soft",
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface AppModalProps {
  title: string;
  subtitle?: string;
  headerMeta?: ReactNode;
  headerTone?: ModalHeaderTone;
  size?: "sm" | "md" | "lg" | "xl";
  fullScreenMobile?: boolean;
  layoutId?: string;
  closeDisabled?: boolean;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppModalProps["size"]>, string> = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
};

/**
 * Shared Modal / Mobile Sheet system:
 * - Coloured header band with short title + close button
 * - Scrollable content area only (no nested scrollbars)
 * - Fixed footer for primary actions
 * - 240ms enter / 160ms exit with scale(0.96) + 12px rise (or shared-element layoutId)
 * - Focus trap + restoration, body scroll lock without scrollbar shift, Esc & backdrop close
 * - Mobile bottom sheet with 1:1 drag-to-dismiss
 */
export function AppModal({
  title,
  subtitle,
  headerMeta,
  headerTone = "periwinkle-soft",
  size = "md",
  fullScreenMobile = false,
  layoutId,
  closeDisabled = false,
  closeLabel = "Close",
  onClose,
  children,
  footer,
  bodyClassName,
}: AppModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Mobile sheet drag-to-dismiss state (transform-only)
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; t: number; pointerId: number } | null>(
    null
  );

  useEffect(() => {
    const unlock = lockBodyScroll();
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Defer focus slightly so portal content is mounted
    const raf = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      unlock();
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!closeDisabled) {
          e.preventDefault();
          onClose();
        }
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter(
          (el) =>
            window.getComputedStyle(el).visibility !== "hidden" &&
            !el.closest('[aria-hidden="true"]')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeDisabled, onClose]);

  const isMobileViewport = () =>
    typeof window !== "undefined" && window.innerWidth < 640;

  function handleHeaderPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (closeDisabled || !isMobileViewport()) return;
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select")) {
      return;
    }
    dragStartRef.current = {
      y: e.clientY,
      t: e.timeStamp,
      pointerId: e.pointerId,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleHeaderPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const rawDy = e.clientY - start.y;
    // Apply friction if pulling upward past 0
    const nextY = rawDy < 0 ? rawDy * 0.18 : rawDy;
    setDragY(nextY);
  }

  function handleHeaderPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    dragStartRef.current = null;
    setDragging(false);

    const dy = e.clientY - start.y;
    const dt = Math.max(1, e.timeStamp - start.t);
    const velocity = dy / dt;

    if ((dy >= 100 || (dy > 32 && velocity > 0.35)) && !closeDisabled) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  }

  function handleHeaderPointerCancel() {
    dragStartRef.current = null;
    setDragging(false);
    setDragY(0);
  }

  const reduced = prefersReducedMotion();

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: BACKDROP_TRANSITION.enter }}
        exit={{ opacity: 0, transition: BACKDROP_TRANSITION.exit }}
        className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget && !closeDisabled) onClose();
        }}
      >
        <motion.div
          ref={panelRef}
          layoutId={layoutId}
          initial={layoutId || reduced ? { opacity: 0 } : MODAL_PANEL_VARIANTS.initial}
          animate={
            layoutId
              ? { opacity: 1 }
              : reduced
                ? { opacity: 1, transition: { duration: 0.14 } }
                : MODAL_PANEL_VARIANTS.animate
          }
          exit={
            layoutId
              ? { opacity: 0, transition: { duration: 0.16 } }
              : reduced
                ? { opacity: 0, transition: { duration: 0.12 } }
                : MODAL_PANEL_VARIANTS.exit
          }
          transition={layoutId ? EXPAND_SPRING : undefined}
          style={
            dragY !== 0
              ? {
                  transform: `translate3d(0, ${dragY}px, 0)`,
                  transition: dragging
                    ? "none"
                    : `transform 220ms cubic-bezier(${MOTION_EASE_ENTER.join(",")})`,
                }
              : undefined
          }
          className={cn(
            "w-full bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col",
            fullScreenMobile
              ? "h-[100dvh] max-h-[100dvh] rounded-none sm:h-auto sm:max-h-[90dvh] sm:rounded-3xl"
              : "rounded-t-3xl sm:rounded-3xl max-h-[90dvh]",
            SIZE_CLASSES[size]
          )}
        >
          {/* Coloured Header Band (drag-to-dismiss handle on mobile) */}
          <div
            onPointerDown={handleHeaderPointerDown}
            onPointerMove={handleHeaderPointerMove}
            onPointerUp={handleHeaderPointerUp}
            onPointerCancel={handleHeaderPointerCancel}
            className={cn(
              "px-6 sm:px-7 pt-3 sm:pt-5 pb-5 shrink-0 touch-none sm:touch-auto",
              HEADER_TONE_CLASSES[headerTone]
            )}
          >
            <div
              aria-hidden="true"
              className="sm:hidden w-10 h-1 rounded-full bg-text-primary/20 mx-auto mb-3"
            />
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-2">
                {headerMeta}
                <div className="space-y-0.5">
                  <h2
                    id={titleId}
                    className="text-xl sm:text-2xl font-bold text-text-primary leading-snug"
                  >
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-sm font-semibold text-text-secondary truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                disabled={closeDisabled}
                onClick={onClose}
                aria-label={closeLabel}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-primary hover:bg-periwinkle shrink-0"
              >
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Content Area */}
          <div
            className={cn(
              "p-6 sm:p-7 space-y-5 overflow-y-auto flex-1 min-h-0",
              bodyClassName
            )}
          >
            {children}
          </div>

          {/* Fixed Footer */}
          {footer && (
            <div className="px-6 sm:px-7 py-4 bg-periwinkle-soft flex flex-wrap items-center justify-end gap-3 shrink-0">
              {footer}
            </div>
          )}
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
}
