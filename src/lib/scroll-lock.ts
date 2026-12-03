/**
 * Reference-counted body scroll lock that preserves scrollbar gutter
 * so opening/closing modals never causes horizontal layout shift.
 */

let lockCount = 0;
let prevOverflow = "";
let prevPaddingRight = "";

export function lockBodyScroll(): () => void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return () => {};
  }

  if (lockCount === 0) {
    const docEl = document.documentElement;
    const body = document.body;
    const scrollbarWidth = Math.max(0, window.innerWidth - docEl.clientWidth);

    prevOverflow = body.style.overflow;
    prevPaddingRight = body.style.paddingRight;

    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      const computedPad = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${computedPad + scrollbarWidth}px`;
    }
  }

  lockCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0 && typeof document !== "undefined") {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    }
  };
}
