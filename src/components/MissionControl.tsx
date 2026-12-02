"use client";

import { useState } from "react";
import { ArrowRight, Loader2, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  OpportunityCard,
  ProjectMilestoneCard,
  SkillSprintCard,
} from "@/components/SprintCard";
import { SkillRadar } from "@/components/SkillRadar";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import type {
  SkillRadar as SkillRadarType,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

interface MissionControlProps {
  profile: StudentProfile;
  baselineRadar: SkillRadarType;
  sprint: WeeklySprint;
  logs: VerificationLog[];
  isBusy: boolean;
  pinnedNeedsRealign: boolean;
  onReplan: (
    constraint: string,
    mode: "constraint" | "week2" | "realign"
  ) => Promise<void>;
  onOpenVerify: (milestoneType: "skill" | "project") => void;
  onOpenScout: () => void;
}

const QUICK_CONSTRAINTS = [
  "Mid-sems next week — drop to 4 hrs",
  "Stuck on current concept — need simpler step",
  "Want a team-friendly weekend hackathon",
];

export function MissionControl({
  profile,
  baselineRadar,
  sprint,
  logs,
  isBusy,
  pinnedNeedsRealign,
  onReplan,
  onOpenVerify,
  onOpenScout,
}: MissionControlProps) {
  const [customConstraint, setCustomConstraint] = useState("");
  const [activeConstraintText, setActiveConstraintText] = useState<string | null>(
    null
  );

  const hasVerifiedMilestone =
    sprint.skillTask.status === "verified" ||
    sprint.projectMilestone.status === "verified" ||
    logs.some((l) => l.verdict === "VERIFIED");

  async function triggerReplan(
    constraint: string,
    mode: "constraint" | "week2" | "realign"
  ) {
    if (!constraint.trim() || isBusy) return;
    setActiveConstraintText(constraint);
    try {
      await onReplan(constraint, mode);
      if (mode === "constraint") setCustomConstraint("");
    } finally {
      setActiveConstraintText(null);
    }
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Main 8 Columns */}
        <div className="lg:col-span-8 space-y-6">
          {/* Week Header + Student Context */}
          <section className="rounded-xl border border-border bg-bg-surface p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary font-semibold">
                  <span>Week {sprint.weekNumber} Mission Control</span>
                  <span>·</span>
                  <span className="tabular-nums">{sprint.hoursBudget} hrs/wk</span>
                </div>
                <h1 className="text-xl md:text-2xl font-bold text-text-primary mt-1">
                  {sprint.focusTheme}
                </h1>
              </div>

              {hasVerifiedMilestone && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    triggerReplan(
                      `Generate Week ${sprint.weekNumber + 1} sprint building on verified proof`,
                      "week2"
                    )
                  }
                  className="min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Generate Week {sprint.weekNumber + 1} Sprint
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
              <span className="px-2.5 py-1 rounded-md bg-bg-subtle border border-border font-medium text-text-primary">
                {profile.name} · {profile.targetRole}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-bg-subtle border border-border">
                {profile.academicMode}
              </span>
              {profile.githubSummary && (
                <span className="px-2.5 py-1 rounded-md bg-bg-subtle border border-border font-mono">
                  GitHub: {profile.githubSummary.tierLabel}
                </span>
              )}
            </div>
          </section>

          {/* Hero Constraint Re-Planner (Wow Moment #1) */}
          <section className="rounded-xl border border-border bg-bg-surface p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  className="w-4 h-4 text-primary"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider font-mono">
                  Live Constraint Re-Planner
                </h2>
              </div>
              {isBusy && activeConstraintText && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-primary">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Re-planning diff…
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_CONSTRAINTS.map((pill) => (
                <button
                  key={pill}
                  type="button"
                  disabled={isBusy}
                  onClick={() => triggerReplan(pill, "constraint")}
                  className="min-h-[38px] px-3 py-1.5 rounded-full border border-border bg-bg-surface text-xs font-medium text-text-primary hover:bg-bg-subtle hover:border-border-strong transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {pill}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerReplan(customConstraint, "constraint");
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={customConstraint}
                onChange={(e) => setCustomConstraint(e.target.value)}
                disabled={isBusy}
                placeholder="Or enter a real-life constraint (e.g., 'Lab viva Thursday — switch to 2-hr mini task')"
                className="flex-1 min-h-[44px] px-3 py-2 rounded-md border border-border bg-bg-surface text-sm text-text-primary focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={isBusy || !customConstraint.trim()}
                className="min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold bg-primary text-white hover:bg-primary-hover transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <span>Re-plan Diff</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </section>

          {/* 3 Synchronized Sprint Cards */}
          <div className="space-y-4">
            <SkillSprintCard
              task={sprint.skillTask}
              isBusy={isBusy}
              onVerify={() => onOpenVerify("skill")}
            />
            <ProjectMilestoneCard
              milestone={sprint.projectMilestone}
              isBusy={isBusy}
              onVerify={() => onOpenVerify("project")}
            />
            <OpportunityCard
              opportunity={sprint.matchedOpportunity}
              isBusy={isBusy}
              showRealignButton={pinnedNeedsRealign}
              onOpenScout={onOpenScout}
              onRealignProject={() =>
                triggerReplan(
                  `Re-align project milestone for ${sprint.matchedOpportunity.title}`,
                  "realign"
                )
              }
            />
          </div>
        </div>

        {/* Right Rail 4 Columns */}
        <aside className="lg:col-span-4 space-y-6">
          <SkillRadar radar={profile.skillRadar} baselineRadar={baselineRadar} />
          <JourneyTimeline logs={logs} />
        </aside>
      </div>
    </div>
  );
}
