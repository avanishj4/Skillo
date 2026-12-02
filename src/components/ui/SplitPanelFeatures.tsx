"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Compass,
  GitCompareArrows,
  LayoutDashboard,
  Radar,
  ShieldCheck,
} from "lucide-react";

interface FeatureItem {
  id: "sprint" | "replan" | "progress" | "hackathons";
  title: string;
  where: string;
  summary: string;
  icon: typeof LayoutDashboard;
}

const FEATURES: FeatureItem[] = [
  {
    id: "sprint",
    title: "Focused Weekly Sprint",
    where: "Sprint tab",
    summary:
      "See only this week's 3 synchronized actions — 1 skill, 1 weekend build, and 1 matched hackathon — without dashboard clutter.",
    icon: LayoutDashboard,
  },
  {
    id: "replan",
    title: "Adaptive Constraint Re-Planner",
    where: "Re-Plan tab",
    summary:
      "Drop your hours during mid-sems or swap a tough concept. Every task is visibly marked KEPT, SCOPED DOWN, or SWAPPED.",
    icon: GitCompareArrows,
  },
  {
    id: "progress",
    title: "Skill Radar & Proof Verifier",
    where: "Progress tab",
    summary:
      "Your 5-axis Skill Readiness Radar only moves when a submitted GitHub repo or explanation passes verification.",
    icon: Radar,
  },
  {
    id: "hackathons",
    title: "Curated Hackathon Scout",
    where: "Hackathons tab",
    summary:
      "Browse beginner-friendly hackathons scored for your track, pin one to your week, and re-align your project milestone to fit.",
    icon: Compass,
  },
];

export function SplitPanelFeatures() {
  const [activeId, setActiveId] = useState<FeatureItem["id"]>("sprint");

  return (
    <section aria-labelledby="workspace-tour-heading" className="space-y-6">
      <div className="space-y-1.5 max-w-[60ch]">
        <h2
          id="workspace-tour-heading"
          className="text-xl md:text-2xl font-bold tracking-[-0.015em] text-text-primary"
        >
          Everything organized into four clear views
        </h2>
        <p className="text-sm md:text-[15px] text-text-secondary leading-[1.55]">
          Select any capability on the left to see where it lives and what it
          looks like inside Mission Control.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Feature Selector List */}
        <div className="lg:col-span-5 flex flex-col gap-2.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            const isActive = feat.id === activeId;
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => setActiveId(feat.id)}
                className={`w-full text-left rounded-xl border p-4 transition-all duration-150 ${
                  isActive
                    ? "border-primary bg-primary-soft/45"
                    : "border-border bg-bg-surface hover:bg-bg-subtle/60 hover:border-border-strong"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      isActive
                        ? "bg-primary text-white border-primary"
                        : "bg-bg-subtle text-text-secondary border-border"
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {feat.title}
                      </span>
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                          isActive
                            ? "bg-primary-soft text-primary-soft-ink font-semibold"
                            : "bg-bg-subtle text-text-muted"
                        }`}
                      >
                        {feat.where}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {feat.summary}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Synced Live Preview Panel */}
        <div className="lg:col-span-7 rounded-xl border border-border bg-bg-surface p-5 md:p-6 flex flex-col justify-between">
          {activeId === "sprint" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-semibold text-text-primary">
                    Sprint Tab · Week 1 Execution
                  </h3>
                  <p className="text-xs text-text-muted">
                    Three synchronized cards — nothing else competing for focus
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-primary tabular-nums">
                  8 hrs/wk
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-lg border border-border p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-primary">
                      Skill Sprint
                    </p>
                    <p className="text-sm font-semibold text-text-primary">
                      NumPy Vectorization &amp; Broadcasting
                    </p>
                  </div>
                  <span className="text-xs font-mono text-text-muted tabular-nums">
                    ~3 hrs
                  </span>
                </div>

                <div className="rounded-lg border border-border p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-primary">
                      Project Milestone
                    </p>
                    <p className="text-sm font-semibold text-text-primary">
                      College Notes Search &amp; RAG Micro-Tool
                    </p>
                  </div>
                  <span className="text-xs font-mono text-text-muted tabular-nums">
                    ~3.5 hrs
                  </span>
                </div>

                <div className="rounded-lg border border-border p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-primary">
                      Matched Opportunity
                    </p>
                    <p className="text-sm font-semibold text-text-primary">
                      Campus AI Builders Sprint · Unstop
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-primary-soft text-primary-soft-ink tabular-nums">
                    78% fit
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeId === "replan" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-semibold text-text-primary">
                    Re-Plan Tab · Constraint Diffs
                  </h3>
                  <p className="text-xs text-text-muted">
                    Triggered when you pick a preset or enter a real-life crunch
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-diff-scoped-bg text-diff-scoped-ink">
                  4 hrs/wk
                </span>
              </div>

              <div className="rounded-lg bg-bg-subtle/70 border border-border p-3 text-xs text-text-secondary">
                Constraint applied:{" "}
                <strong className="text-text-primary">
                  &ldquo;Mid-sems next week — drop to 4 hrs&rdquo;
                </strong>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-lg border border-diff-kept-border p-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-text-primary">
                    NumPy Vectorization &amp; Broadcasting
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-diff-kept-bg border border-diff-kept-border text-diff-kept-ink">
                    KEPT
                  </span>
                </div>
                <div className="rounded-lg border border-diff-scoped-border bg-diff-scoped-bg/20 p-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-text-primary">
                    CLI Notes Chunking Script (Scoped)
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-diff-scoped-bg border border-diff-scoped-border text-diff-scoped-ink">
                    SCOPED DOWN
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeId === "progress" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-semibold text-text-primary">
                    Progress Tab · Radar &amp; Timeline
                  </h3>
                  <p className="text-xs text-text-muted">
                    Radar deltas unlock only after Proof-of-Work verification
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-verified-bg text-verified-ink">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  VERIFIED
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Python/Logic", val: 58, delta: "+8" },
                  { label: "Data/ML", val: 44, delta: "+6" },
                  { label: "Projects", val: 42, delta: "+12" },
                  { label: "Git/Shipping", val: 50, delta: "+10" },
                ].map((axis) => (
                  <div
                    key={axis.label}
                    className="rounded-lg border border-border p-3 flex items-center justify-between"
                  >
                    <span className="text-xs text-text-secondary">
                      {axis.label}
                    </span>
                    <span className="text-xs font-mono font-semibold text-text-primary tabular-nums">
                      {axis.val}{" "}
                      <span className="text-accent">({axis.delta})</span>
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-verified-border bg-verified-bg/30 p-3 flex items-center gap-2.5 text-xs text-verified-ink">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Verified Week 1 milestone unlocked{" "}
                  <strong>Generate Week 2 Sprint</strong>.
                </span>
              </div>
            </div>
          )}

          {activeId === "hackathons" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-semibold text-text-primary">
                    Hackathons Tab · Curated Scout
                  </h3>
                  <p className="text-xs text-text-muted">
                    Filter by Beginner or AI/ML and pin directly to your week
                  </p>
                </div>
                <span className="text-xs font-mono text-primary font-semibold">
                  Pin &amp; Re-align
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-lg border border-primary bg-primary-soft/35 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      Campus AI Builders Sprint
                    </p>
                    <p className="text-xs text-primary-soft-ink/85">
                      Unstop · Beginner-friendly · 12 days left
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-primary-soft border border-primary text-xs font-semibold text-primary-soft-ink">
                    Pinned
                  </span>
                </div>
                <div className="rounded-lg border border-border p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      BuildWithAI Student Track
                    </p>
                    <p className="text-xs text-text-muted">
                      Devfolio · AI/ML · 19 days left
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-primary text-white text-xs font-semibold">
                    Pin
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-border flex items-center justify-between text-xs text-text-muted">
            <span>Switch tabs anytime in Mission Control</span>
            <span className="font-mono text-text-secondary">
              4 segregated views
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
