import type { KeyboardEvent } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Handles WAI-ARIA ArrowLeft/ArrowRight/Home/End keyboard navigation across segmented tabs.
 */
export function handleTabListKeyDown<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  tabs: readonly T[],
  current: T,
  onSelect: (next: T) => void
): void {
  const idx = tabs.indexOf(current);
  if (idx < 0 || tabs.length < 2) return;
  let nextIdx = idx;
  if (e.key === "ArrowRight") {
    nextIdx = (idx + 1) % tabs.length;
  } else if (e.key === "ArrowLeft") {
    nextIdx = (idx - 1 + tabs.length) % tabs.length;
  } else if (e.key === "Home") {
    nextIdx = 0;
  } else if (e.key === "End") {
    nextIdx = tabs.length - 1;
  } else {
    return;
  }
  e.preventDefault();
  onSelect(tabs[nextIdx]);
  const list = e.currentTarget.closest('[role="tablist"]');
  const tabButtons = list?.querySelectorAll<HTMLElement>('[role="tab"]');
  tabButtons?.[nextIdx]?.focus();
}

/**
 * Returns a trimmed http/https URL safe for <a href>, or null for unsafe/invalid schemes.
 */
export function safeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
