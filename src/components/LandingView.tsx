"use client";

import {
  ArrowRight,
  CheckCircle2,
  Compass,
  SlidersHorizontal,
} from "lucide-react";
import { HowItWorks } from "@/components/ui/HowItWorks";
import { SplitPanelFeatures } from "@/components/ui/SplitPanelFeatures";

interface LandingViewProps {
  onLaunchWorkspace: () => void;
  onStartDiagnostic: () => void;
}

export function LandingView({
  onLaunchWorkspace,
  onStartDiagnostic,
}: LandingViewProps) {
  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 lg:px-8 py-10 md:py-14 space-y-16 md:space-y-20">
      {/* Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center landing-enter">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft border border-primary/20 text-primary-soft-ink text-xs font-mono font-semibold">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Weekly Career OS · CSE &amp; AI Students</span>
          </div>

          <h1 className="text-[32px] sm:text-[38px] lg:text-[44px] font-bold tracking-[-0.025em] text-text-primary leading-[1.12]">
            Know what to ship this week, not four years from now.
          </h1>

          <p className="text-[15px] sm:text-base text-text-secondary leading-[1.65] max-w-[56ch]">
            CompassOS replaces scattered roadmaps with one calm weekly loop: a
            60-second diagnostic,{" "}
            <span className="font-semibold text-text-primary tabular-nums">
              3
            </span>{" "}
            synchronized sprint actions, and GitHub proof verification.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onLaunchWorkspace}
              className="min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold bg-accent text-white hover:bg-accent-hover inline-flex items-center justify-center gap-2"
            >
              <span>Launch Mission Control</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onStartDiagnostic}
              className="min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle hover:border-border-strong inline-flex items-center justify-center gap-2"
            >
              <SlidersHorizontal
                className="w-4 h-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>Run 60-Sec Diagnostic</span>
            </button>
          </div>
        </div>

        {/* Clean Week 1 Snapshot */}
        <div className="lg:col-span-5">
          <div
            aria-label="Preview of CompassOS Week 1 Mission Control workspace"
            className="rounded-xl border border-border bg-bg-surface overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-border bg-bg-subtle flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-text-primary">
                WEEK 1 · AI/ML TRACK
              </span>
              <span className="text-xs font-mono text-text-muted tabular-nums">
                8 hrs/wk
              </span>
            </div>

            <div className="p-4 space-y-2.5">
              <div className="rounded-lg border border-border bg-bg-surface p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    Skill Sprint
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-diff-kept-bg border border-diff-kept-border text-diff-kept-ink">
                    KEPT
                  </span>
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  NumPy Vectorization &amp; Broadcasting
                </p>
              </div>

              <div className="rounded-lg border border-diff-scoped-border bg-diff-scoped-bg/20 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    Weekend Build
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-diff-scoped-bg border border-diff-scoped-border text-diff-scoped-ink">
                    SCOPED DOWN
                  </span>
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  College Notes Search &amp; RAG Micro-Tool
                </p>
              </div>

              <div className="rounded-lg border border-diff-swapped-border bg-diff-swapped-bg/20 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    Matched Hackathon
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-diff-swapped-bg border border-diff-swapped-border text-diff-swapped-ink">
                    78% FIT
                  </span>
                </div>
                <p className="text-sm font-semibold text-text-primary">
                  Campus AI Builders Sprint · Unstop
                </p>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-border bg-bg-subtle flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-verified-ink">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                GitHub Proof Verified
              </span>
              <span className="font-mono font-semibold text-accent tabular-nums">
                +12 Projects
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-Step Workflow */}
      <HowItWorks />

      {/* Interactive Split-Panel Feature Explorer */}
      <SplitPanelFeatures />

      {/* Bottom Launch Strip */}
      <section className="rounded-xl border border-border bg-bg-surface p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-1 max-w-[54ch]">
          <h2 className="text-lg md:text-xl font-bold text-text-primary">
            Ready to try Week 1 Mission Control?
          </h2>
          <p className="text-sm text-text-secondary leading-[1.55]">
            Open the preloaded workspace to explore all four tabs, or calibrate
            your own sprint in 60 seconds.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="min-h-[44px] px-4 py-2.5 rounded-lg text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center justify-center gap-2"
          >
            Run Diagnostic
          </button>
          <button
            type="button"
            onClick={onLaunchWorkspace}
            className="min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold bg-accent text-white hover:bg-accent-hover inline-flex items-center justify-center gap-2"
          >
            <span>Launch Mission Control</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
