/**
 * Shared Skillo v3.1 Motion Configuration
 * - Transform & opacity only (GPU-composited, zero layout thrash)
 * - Durations: 180–320ms for UI, up to 450ms for large expansions
 * - Enter curve: cubic-bezier(0.22, 1, 0.36, 1)
 * - Exit curve: cubic-bezier(0.4, 0, 1, 1)
 * - One well-damped spring for card/carousel movement
 */

export const MOTION_EASE_ENTER = [0.22, 1, 0.36, 1] as const;
export const MOTION_EASE_EXIT = [0.4, 0, 1, 1] as const;

export const MOTION_DURATION = {
  uiFast: 0.18,
  uiBase: 0.24,
  uiSlow: 0.32,
  modalEnter: 0.24,
  modalExit: 0.16,
  expansion: 0.42,
} as const;

export const CARD_SPRING = {
  type: "spring" as const,
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

export const EXPAND_SPRING = {
  type: "spring" as const,
  duration: 0.42,
  bounce: 0.08,
};

export const BACKDROP_TRANSITION = {
  enter: { duration: 0.22, ease: MOTION_EASE_ENTER },
  exit: { duration: 0.16, ease: MOTION_EASE_EXIT },
};

export const MODAL_PANEL_VARIANTS = {
  initial: { opacity: 0, scale: 0.96, y: 12 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.modalEnter, ease: MOTION_EASE_ENTER },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 12,
    transition: { duration: MOTION_DURATION.modalExit, ease: MOTION_EASE_EXIT },
  },
};

export const TOAST_VARIANTS = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: MOTION_EASE_ENTER },
  },
  exit: {
    opacity: 0,
    y: 12,
    transition: { duration: 0.16, ease: MOTION_EASE_EXIT },
  },
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
