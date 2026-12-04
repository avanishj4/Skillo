"use client";

import { useId, useMemo, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AppModal } from "@/components/ui/modal";
import {
  LIGHTER_CHANGES,
  LIGHTER_REASONS,
  previewCustomLighterDay,
  previewLighterPlan,
} from "@/lib/lighter-plan";
import { getActiveRoadmapPointers } from "@/lib/roadmap";
import { toLocalDateKey } from "@/lib/schedule";
import { handleTabListKeyDown } from "@/lib/utils";
import type {
  LighterChangeId,
  LighterReasonId,
  Roadmap,
  WeeklySprint,
} from "@/lib/types";

interface LighterChooserModalProps {
  roadmap: Roadmap | null;
  sprint: WeeklySprint;
  onClose: () => void;
  onApplyAuto: () => void;
  onApplyCustom: (
    reason: LighterReasonId,
    changes: LighterChangeId[],
    otherText: string
  ) => void;
}

/**
 * Compact two-mode "Make it lighter" modal:
 * A) Automatic (existing deterministic reduction)
 * B) Let me choose (reason + multi-select changes + instant preview line)
 */
export function LighterChooserModal({
  roadmap,
  sprint,
  onClose,
  onApplyAuto,
  onApplyCustom,
}: LighterChooserModalProps) {
  const [mode, setMode] = useState<"auto" | "custom">("auto");
  const [reason, setReason] = useState<LighterReasonId>("short_on_time");
  const [otherText, setOtherText] = useState("");
  const [changes, setChanges] = useState<LighterChangeId[]>([
    "shorten_durations",
  ]);
  const modeHelpId = useId();
  const previewHelpId = useId();

  const todayKey = toLocalDateKey();
  const activeDayTasks = useMemo(() => {
    if (roadmap) {
      return getActiveRoadmapPointers(roadmap)?.day.tasks ?? [];
    }
    return [];
  }, [roadmap]);

  const autoPreview = useMemo(() => {
    if (roadmap) {
      const p = previewCustomLighterDay(activeDayTasks, [
        "reduce_count",
        "shorten_durations",
      ]);
      return {
        canLighten: p.canApply,
        reason: p.canApply
          ? "Keeps your streak-critical task today, shortens estimates, and shifts the rest to tomorrow."
          : p.reasonSummary,
        beforeMinutes: p.beforeMinutes,
        afterMinutes: p.afterMinutes,
        movedCount: p.movedTasks.length,
      };
    }
    return previewLighterPlan(sprint, todayKey);
  }, [activeDayTasks, roadmap, sprint, todayKey]);

  const customPreview = useMemo(
    () => previewCustomLighterDay(activeDayTasks, changes),
    [activeDayTasks, changes]
  );

  function toggleChange(id: LighterChangeId) {
    setChanges((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const footer =
    mode === "auto" ? (
      <>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
        >
          Cancel
        </button>
        {autoPreview.canLighten ? (
          <button
            type="button"
            onClick={onApplyAuto}
            className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Apply automatic</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
          >
            Close
          </button>
        )}
      </>
    ) : (
      <>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!customPreview.canApply}
          onClick={() => onApplyCustom(reason, changes, otherText.trim())}
          className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          <span>Apply changes</span>
        </button>
      </>
    );

  return (
    <AppModal
      title="Make today lighter"
      headerTone="periwinkle-soft"
      size="md"
      headerMeta={
        <Badge tone="teal-soft" size="sm">
          Two ways to adjust
        </Badge>
      }
      onClose={onClose}
      footer={footer}
    >
      {/* Mode selector */}
      <div className="space-y-1.5">
        <div
          role="tablist"
          aria-label="Make it lighter options"
          aria-describedby={modeHelpId}
          className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-soft p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "auto"}
            tabIndex={mode === "auto" ? 0 : -1}
            onClick={() => setMode("auto")}
            onKeyDown={(e) =>
              handleTabListKeyDown(
                e,
                ["auto", "custom"] as const,
                mode,
                setMode
              )
            }
            className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
              mode === "auto"
                ? "bg-teal text-white"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Automatic
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "custom"}
            tabIndex={mode === "custom" ? 0 : -1}
            onClick={() => setMode("custom")}
            onKeyDown={(e) =>
              handleTabListKeyDown(
                e,
                ["auto", "custom"] as const,
                mode,
                setMode
              )
            }
            className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
              mode === "custom"
                ? "bg-teal text-white"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Let me choose
          </button>
        </div>
        <p id={modeHelpId} className="text-xs font-medium text-text-muted">
          Both options include Undo and never delete your progress.
        </p>
      </div>

      {mode === "auto" ? (
        <div className="space-y-4">
          <p className="text-[17px] text-text-secondary leading-relaxed">
            {autoPreview.reason}
          </p>

          {autoPreview.canLighten && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-teal-soft p-4 space-y-1">
                <p className="text-xs font-semibold text-text-muted">
                  Today&apos;s load
                </p>
                <p className="font-[family-name:var(--font-display-stack)] text-xl font-bold text-text-primary tabular-nums inline-flex items-center gap-2">
                  <span>{autoPreview.beforeMinutes} min</span>
                  <ArrowRight className="w-4 h-4 text-teal" aria-hidden="true" />
                  <span>{autoPreview.afterMinutes} min</span>
                </p>
              </div>

              <div className="rounded-2xl bg-periwinkle-soft p-4 space-y-1">
                <p className="text-xs font-semibold text-text-muted">
                  Moved to next day
                </p>
                <p className="font-[family-name:var(--font-display-stack)] text-xl font-bold text-text-primary tabular-nums">
                  {autoPreview.movedCount}{" "}
                  {autoPreview.movedCount === 1 ? "task" : "tasks"}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Reason (single select) */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-text-primary">
              Why lighten today?
            </p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Reason">
              {LIGHTER_REASONS.map((item) => {
                const selected = reason === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setReason(item.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
                      selected
                        ? "bg-teal text-white"
                        : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            {reason === "other" && (
              <input
                type="text"
                value={otherText}
                onChange={(e) => setOtherText(e.target.value)}
                maxLength={120}
                placeholder="Optional short note"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-soft text-sm text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft"
              />
            )}
          </div>

          {/* What to change (multi select) */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-text-primary">
              What should change?
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Changes">
              {LIGHTER_CHANGES.map((item) => {
                const selected = changes.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleChange(item.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition-colors duration-[var(--duration-fast)] ${
                      selected
                        ? "bg-periwinkle text-text-primary"
                        : "bg-slate-soft text-text-secondary hover:bg-periwinkle-soft"
                    }`}
                  >
                    {selected && (
                      <Check
                        className="w-3.5 h-3.5 text-teal shrink-0"
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live preview line */}
          <div
            aria-describedby={previewHelpId}
            className="rounded-2xl bg-teal-soft px-4 py-3 space-y-0.5"
          >
            <p className="text-xs font-semibold text-text-muted">Preview</p>
            <p className="text-base font-bold text-text-primary tabular-nums">
              {customPreview.summaryLine}
            </p>
            <p id={previewHelpId} className="text-xs text-text-secondary">
              {customPreview.reasonSummary}
            </p>
          </div>
        </div>
      )}
    </AppModal>
  );
}
