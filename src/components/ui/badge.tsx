"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { DiffTag } from "@/lib/types";

export type BadgeTone =
  | "periwinkle"
  | "periwinkle-soft"
  | "teal"
  | "teal-soft"
  | "deep-green"
  | "deep-green-soft"
  | "aqua"
  | "aqua-soft"
  | "slate-soft"
  | "urgent"
  | "warning";

const TONE_CLASSES: Record<BadgeTone, string> = {
  periwinkle: "bg-periwinkle text-text-primary",
  "periwinkle-soft": "bg-periwinkle-soft text-text-primary",
  teal: "bg-teal text-white",
  "teal-soft": "bg-teal-soft text-text-primary",
  "deep-green": "bg-deep-green text-white",
  "deep-green-soft": "bg-deep-green-soft text-text-primary",
  aqua: "bg-aqua text-text-primary",
  "aqua-soft": "bg-aqua-soft text-text-primary",
  "slate-soft": "bg-slate-soft text-text-primary",
  urgent: "bg-urgent-bg text-urgent-ink",
  warning: "bg-warning-bg text-warning-ink",
};

export interface BadgeProps {
  tone?: BadgeTone;
  size?: "sm" | "md";
  children: ReactNode;
  className?: string;
}

/**
 * Shared flat solid-fill Badge / Label primitive.
 * Zero borders, zero outlines, zero translucent tints; WCAG AA verified per tone.
 */
export function Badge({
  tone = "slate-soft",
  size = "md",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold leading-none whitespace-nowrap select-none tabular-nums",
        size === "sm" ? "min-h-[28px] px-3 text-[13px]" : "min-h-[32px] px-3.5 text-[14px]",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export { Badge as Label };

const DIFF_META: Record<DiffTag, { label: string; tone: BadgeTone }> = {
  KEPT: { label: "Kept", tone: "slate-soft" },
  SCOPED_DOWN: { label: "Made lighter", tone: "warning" },
  SWAPPED: { label: "Swapped", tone: "aqua" },
  UPDATED: { label: "Updated", tone: "periwinkle" },
  ADDED: { label: "Added", tone: "deep-green-soft" },
  DROPPED: { label: "Removed", tone: "urgent" },
};

export function DiffBadge({ tag }: { tag?: DiffTag }) {
  if (!tag) return null;
  const meta = DIFF_META[tag];
  return (
    <Badge tone={meta.tone} size="sm">
      {meta.label}
    </Badge>
  );
}
