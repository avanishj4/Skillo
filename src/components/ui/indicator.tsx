"use client";

import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type IndicatorKind =
  | "status"
  | "level"
  | "deadline"
  | "streak"
  | "progress";

const KIND_DEFAULT_TONE: Record<IndicatorKind, BadgeTone> = {
  status: "slate-soft",
  level: "periwinkle",
  deadline: "periwinkle-soft",
  streak: "aqua",
  progress: "teal-soft",
};

const DOT_CLASSES: Partial<Record<BadgeTone, string>> = {
  "deep-green": "bg-white",
  teal: "bg-white",
  "deep-green-soft": "bg-deep-green",
  "teal-soft": "bg-teal",
  periwinkle: "bg-teal",
  "periwinkle-soft": "bg-teal",
  aqua: "bg-text-primary",
  "aqua-soft": "bg-teal",
  "slate-soft": "bg-slate",
  urgent: "bg-urgent-ink",
  warning: "bg-warning-ink",
};

export interface IndicatorProps {
  kind?: IndicatorKind;
  tone?: BadgeTone;
  label: string;
  value?: string | number;
  showDot?: boolean;
  size?: "sm" | "md";
  icon?: ReactNode;
  className?: string;
}

/**
 * Shared flat solid-fill Indicator for status, level, deadline, streak, and progress.
 * Built strictly on the shared Badge primitive with zero outlines or translucent tints.
 */
export function Indicator({
  kind = "status",
  tone,
  label,
  value,
  showDot = false,
  size = "md",
  icon,
  className,
}: IndicatorProps) {
  const resolvedTone = tone ?? KIND_DEFAULT_TONE[kind];

  return (
    <Badge tone={resolvedTone} size={size} className={cn(className)}>
      {showDot && (
        <span
          aria-hidden="true"
          className={cn(
            "w-2 h-2 rounded-full shrink-0",
            DOT_CLASSES[resolvedTone] ?? "bg-text-primary"
          )}
        />
      )}
      {icon}
      <span>{label}</span>
      {value !== undefined && (
        <span className="font-bold tabular-nums">{value}</span>
      )}
    </Badge>
  );
}
