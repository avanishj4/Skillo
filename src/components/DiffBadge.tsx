"use client";

import type { DiffTag } from "@/lib/types";

const DIFF_META: Record<
  DiffTag,
  { label: string; classes: string }
> = {
  KEPT: {
    label: "KEPT",
    classes: "bg-diff-kept-bg border-diff-kept-border text-diff-kept-ink",
  },
  SCOPED_DOWN: {
    label: "SCOPED DOWN",
    classes: "bg-diff-scoped-bg border-diff-scoped-border text-diff-scoped-ink",
  },
  SWAPPED: {
    label: "SWAPPED",
    classes: "bg-diff-swapped-bg border-diff-swapped-border text-diff-swapped-ink",
  },
  UPDATED: {
    label: "UPDATED",
    classes: "bg-diff-updated-bg border-diff-updated-border text-diff-updated-ink",
  },
  ADDED: {
    label: "ADDED",
    classes: "bg-diff-added-bg border-diff-added-border text-diff-added-ink",
  },
  DROPPED: {
    label: "DROPPED",
    classes: "bg-diff-dropped-bg border-diff-dropped-border text-diff-dropped-ink",
  },
};

export function DiffBadge({ tag }: { tag?: DiffTag }) {
  if (!tag) return null;
  const meta = DIFF_META[tag];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[6px] border text-[11px] font-mono font-semibold tracking-wide ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
