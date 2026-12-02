"use client";

import type { DiffTag } from "@/lib/types";

const DIFF_META: Record<DiffTag, { label: string; classes: string }> = {
  KEPT: {
    label: "Kept",
    classes: "bg-diff-kept-bg border-diff-kept-border text-diff-kept-ink",
  },
  SCOPED_DOWN: {
    label: "Made lighter",
    classes: "bg-diff-scoped-bg border-diff-scoped-border text-diff-scoped-ink",
  },
  SWAPPED: {
    label: "Swapped",
    classes: "bg-diff-swapped-bg border-diff-swapped-border text-diff-swapped-ink",
  },
  UPDATED: {
    label: "Updated",
    classes: "bg-diff-updated-bg border-diff-updated-border text-diff-updated-ink",
  },
  ADDED: {
    label: "Added",
    classes: "bg-diff-added-bg border-diff-added-border text-diff-added-ink",
  },
  DROPPED: {
    label: "Removed",
    classes: "bg-diff-dropped-bg border-diff-dropped-border text-diff-dropped-ink",
  },
};

export function DiffBadge({ tag }: { tag?: DiffTag }) {
  if (!tag) return null;
  const meta = DIFF_META[tag];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-sm font-medium ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
