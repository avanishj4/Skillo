"use client";

import { Compass, RotateCcw, Sparkles } from "lucide-react";
import { AnimatedTooltip } from "@/components/ui/AnimatedTooltip";
import type { SprintMode } from "@/lib/types";

interface TopBarProps {
  mode?: SprintMode | null;
  hasActiveSprint: boolean;
  isBusy: boolean;
  onLoadSampleScenario: () => void;
  onReset: () => void;
  onBrandClick?: () => void;
}

export function TopBar({
  mode,
  hasActiveSprint,
  isBusy,
  onLoadSampleScenario,
  onReset,
  onBrandClick,
}: TopBarProps) {
  const brandContent = (
    <>
      <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
        <Compass className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="text-left">
        <div className="flex items-center gap-2.5">
          <span className="text-base font-bold tracking-tight text-text-primary font-[family-name:var(--font-display-stack)]">
            CompassOS
          </span>
          {hasActiveSprint && mode && (
            <AnimatedTooltip
              align="left"
              title={mode === "live" ? "Live AI Mode" : "Fallback Mode"}
              description={
                mode === "live"
                  ? "Sprint generated via Gemini structured JSON."
                  : "Deterministic fallback active (API unavailable or timed out)."
              }
            >
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border cursor-default ${
                  mode === "live"
                    ? "bg-verified-bg border-verified-border text-verified-ink"
                    : "bg-warning-bg border-warning-border text-warning-ink"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    mode === "live" ? "bg-verified-ink" : "bg-warning-ink"
                  }`}
                />
                {mode === "live" ? "Live AI" : "Fallback"}
              </span>
            </AnimatedTooltip>
          )}
        </div>
        <p className="text-xs text-text-muted">Weekly AI Career Companion</p>
      </div>
    </>
  );

  return (
    <header className="border-b border-border bg-bg-surface sticky top-0 z-30">
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 lg:px-8 min-h-[64px] py-2.5 flex flex-wrap items-center justify-between gap-3">
        {onBrandClick ? (
          <button
            type="button"
            onClick={onBrandClick}
            className="flex items-center gap-3 min-h-[44px] px-1.5 -ml-1.5 rounded-lg hover:bg-bg-subtle/70"
            title="Return to CompassOS overview"
          >
            {brandContent}
          </button>
        ) : (
          <div className="flex items-center gap-3">{brandContent}</div>
        )}

        <div className="flex items-center gap-2.5">
          <AnimatedTooltip
            align="right"
            title="Aarav Sharma Demo"
            description="Preloads a 1st-year AI/ML student sprint with sample GitHub proof."
          >
            <button
              type="button"
              disabled={isBusy}
              onClick={onLoadSampleScenario}
              className="min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-semibold bg-accent text-white hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Load Sample Scenario
            </button>
          </AnimatedTooltip>

          {hasActiveSprint && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onReset}
              className="min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle hover:border-border-strong disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
