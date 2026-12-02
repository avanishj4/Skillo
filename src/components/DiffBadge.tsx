"use client";

import type { DiffTag } from "@/lib/types";

interface DiffBadgeProps {
  tag?: DiffTag;
}

const STYLE_MAP: Record<DiffTag, string> = {
  KEPT: "bg-diff-kept-bg border-diff-kept-border text-diff-kept-ink",
  SCOPED_DOWN:
    "bg-diff-scoped-bg border-diff-scoped-border text-diff-scoped-ink",
  SWAPPED:
    "bg-diff-swapped-bg border-diff-swapped-border text-diff-swapped-ink",
  UPDATED:
    "bg-diff-updated-bg border-diff-updated-border text-diff-updated-ink",
  ADDED: "bg-diff-added-bg border-diff-added-border text-diff-added-ink",
  DROPPED:
    "bg-diff-dropped-bg border-diff-dropped-border text-diff-dropped-ink",
};

export function DiffBadge({ tag }: DiffBadgeProps) {
  if (!tag) return null;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-[11px] font-mono font-semibold tracking-wider uppercase ${STYLE_MAP[tag]}`}
    >
      {tag.replace("_", " ")}
    </span>
  );
}
