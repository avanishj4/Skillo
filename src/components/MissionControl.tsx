"use client";

import { useState } from "react";
import {
  AlertCircle,
  Compass,
  LayoutDashboard,
  Loader2,
  Radar,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  OpportunityCard,
  ProjectMilestoneCard,
  SkillSprintCard,
} from "@/components/SprintCard";
import { DiffBadge } from "@/components/DiffBadge";
import { SkillRadar } from "@/components/SkillRadar";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { HackathonScout } from "@/components/HackathonScout";
import {
  ExpandableTabs,
  type ExpandableTabItem,
} from "@/components/ui/ExpandableTabs";
import { AnimatedTooltip } from "@/components/ui/AnimatedTooltip";
import type {
  DiffTag,
  MatchedOpportunity,
  SkillRadar as SkillRadarType,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

type WorkspaceTab = "sprint" | "replan" | "progress" | "hackathons";

interface MissionControlProps {
  profile: StudentProfile;
  baselineRadar: SkillRadarType;
  sprint: WeeklySprint;
  logs: VerificationLog[];
  isBusy: boolean;
  pinnedNeedsRealign: boolean;
  replanError: string | null;
  onDismissReplanError: () => void;
  onRetryReplan: () => void;
  onReplan: (
    constraint: string,
    mode: "constraint" | "week2" | "realign"
  ) => Promise<void>;
  onOpenVerify: (milestoneType: "skill" | "project") => void;
  onOpenScout: () => void;
  onPinOpportunity?: (opp: MatchedOpportunity) => void;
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
  replanError,
  onDismissReplanError,
  onRetryReplan,
  onReplan,
  onOpenVerify,
  onOpenScout,
  onPinOpportunity,
}: MissionControlProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("sprint");
  const [customConstraint, setCustomConstraint] = useState("");
  const [activeConstraintText, setActiveConstraintText] = useState<string | null>(
    null
  );

  const hasVerifiedMilestone =
    sprint.skillTask.status === "verified" ||
    sprint.projectMilestone.status === "verified" ||
    logs.some((l) => l.verdict === "VERIFIED");

  const activeDiffTags: DiffTag[] = [
    sprint.skillTask.diffTag,
    sprint.projectMilestone.diffTag,
    sprint.matchedOpportunity.diffTag,
  ].filter((t): t is DiffTag => Boolean(t));

  const tabs: ExpandableTabItem[] = [
    { id: "sprint", label: "Sprint", icon: LayoutDashboard },
    {
      id: "replan",
      label: "Re-Plan",
      icon: SlidersHorizontal,
      badge: activeDiffTags.length > 0 ? activeDiffTags.length : undefined,
    },
    {
      id: "progress",
      label: "Progress",
      icon: Radar,
      badge: logs.length > 0 ? logs.length : undefined,
    },
    { id: "hackathons", label: "Hackathons", icon: Compass },
  ];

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
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8 space-y-6">
      {/* Calm Workspace Summary Strip + Segregated Navigation */}
      <section className="rounded-xl border border-border bg-bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-xl md:text-2xl font-bold tracking-[-0.015em] text-text-primary leading-tight">
              Week {sprint.weekNumber}: {sprint.focusTheme}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
              <AnimatedTooltip
                align="left"
                title={profile.name}
                description={`${profile.targetRole} · ${profile.academicMode}`}
              >
                <span className="px-2.5 py-0.5 rounded-full bg-bg-subtle border border-border text-text-secondary font-medium cursor-default">
                  {profile.name} · {profile.targetRole}
                </span>
              </AnimatedTooltip>

              <AnimatedTooltip
                title="Weekly Time Budget"
                description="Use the Re-Plan tab if exams or labs reduce your hours."
              >
                <span className="px-2.5 py-0.5 rounded-full bg-bg-subtle border border-border font-mono font-medium text-text-secondary tabular-nums cursor-default">
                  {sprint.hoursBudget} hrs/wk
                </span>
              </AnimatedTooltip>

              <AnimatedTooltip
                title="GitHub Baseline"
                description={
                  profile.diagnosedGaps.length > 0
                    ? `Focus gaps: ${profile.diagnosedGaps.join(", ")}`
                    : "Calibrated via diagnostic"
                }
              >
                <span className="px-2.5 py-0.5 rounded-full bg-bg-subtle border border-border font-mono text-text-secondary cursor-default">
                  {profile.githubSummary?.tierLabel ?? "Day-0 Foundation"}
                </span>
              </AnimatedTooltip>
            </div>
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
              className="min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold bg-accent text-white hover:bg-accent-hover disabled:opacity-50 inline-flex items-center gap-2 shrink-0"
            >
              {isBusy && activeConstraintText?.includes("Generate Week") ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Generating Week {sprint.weekNumber + 1}…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Generate Week {sprint.weekNumber + 1} Sprint
                </>
              )}
            </button>
          )}
        </div>

        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <ExpandableTabs
            tabs={tabs}
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as WorkspaceTab)}
          />
          <p className="text-xs text-text-muted">
            {activeTab === "sprint" &&
              "Your 3 synchronized actions for this week."}
            {activeTab === "replan" &&
              "Adjust hours or difficulty with visible Plan Diffs."}
            {activeTab === "progress" &&
              "Skill Readiness Radar & verified proof history."}
            {activeTab === "hackathons" &&
              "Browse and pin beginner-friendly hackathons."}
          </p>
        </div>
      </section>

      {/* TAB 1: SPRINT (Focused Execution) */}
      {activeTab === "sprint" && (
        <div className="space-y-4">
          {activeDiffTags.length > 0 && (
            <div
              role="status"
              className="rounded-xl border border-border bg-bg-surface px-4 py-3 flex flex-wrap items-center justify-between gap-2"
            >
              <span className="text-xs font-semibold text-text-primary">
                Latest Plan Diff Applied
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeDiffTags.map((tag, idx) => (
                  <DiffBadge key={`${tag}-${idx}`} tag={tag} />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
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
          </div>

          <OpportunityCard
            opportunity={sprint.matchedOpportunity}
            isBusy={isBusy}
            pinnedNeedsRealign={pinnedNeedsRealign}
            onOpenScout={() => {
              if (onPinOpportunity) {
                setActiveTab("hackathons");
              } else {
                onOpenScout();
              }
            }}
            onRealignProject={() =>
              void triggerReplan(
                `Re-align project milestone to fit pinned hackathon: ${sprint.matchedOpportunity.title}`,
                "realign"
              )
            }
          />
        </div>
      )}

      {/* TAB 2: RE-PLAN (Adaptive Constraint Re-Planner) */}
      {activeTab === "replan" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-bg-surface p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  className="w-4 h-4 text-primary"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-text-primary">
                  Adaptive Constraint Re-Planner
                </h2>
              </div>
              <span className="text-xs text-text-muted">
                Re-calibrates your week with visible Plan Diff
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_CONSTRAINTS.map((preset) => {
                const isRunningThis = isBusy && activeConstraintText === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void triggerReplan(preset, "constraint")}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-full border border-border bg-bg-subtle/70 text-xs font-medium text-text-primary hover:bg-primary-soft hover:border-primary hover:text-primary-soft-ink disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    {isRunningThis && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    )}
                    {preset}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void triggerReplan(customConstraint, "constraint");
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={customConstraint}
                disabled={isBusy}
                onChange={(e) => setCustomConstraint(e.target.value)}
                placeholder="Type a real-life constraint (e.g., Lab viva Friday, only 5 hrs left)…"
                aria-label="Custom weekly constraint"
                className="flex-1 min-h-[44px] rounded-lg border border-border bg-bg-surface px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-primary"
              />
              <button
                type="submit"
                disabled={isBusy || !customConstraint.trim()}
                className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-white hover:bg-primary-hover disabled:opacity-50 inline-flex items-center justify-center gap-2 shrink-0"
              >
                {isBusy && activeConstraintText === customConstraint ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Re-planning…
                  </>
                ) : (
                  <span>Re-plan Week</span>
                )}
              </button>
            </form>

            {isBusy && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-lg border border-primary/30 bg-primary-soft/50 px-3.5 py-2.5 text-xs font-medium text-primary-soft-ink flex items-center gap-2"
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  Re-calibrating your weekly sprint and computing Plan Diff…
                </span>
              </div>
            )}

            {replanError && (
              <div
                role="alert"
                className="rounded-lg border border-error-border bg-error-bg px-3.5 py-2.5 text-xs text-error-ink flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{replanError}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onRetryReplan}
                    className="px-2.5 py-1 rounded bg-error-ink text-white font-semibold hover:opacity-90"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={onDismissReplanError}
                    className="px-2 py-1 font-mono underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </section>

          {activeDiffTags.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-text-primary">
                  Current Sprint Plan Diffs
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeDiffTags.map((tag, idx) => (
                    <DiffBadge key={`${tag}-${idx}`} tag={tag} />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    label: "Skill Sprint",
                    title: sprint.skillTask.title,
                    tag: sprint.skillTask.diffTag,
                    reason: sprint.skillTask.diffReason,
                  },
                  {
                    label: "Project Milestone",
                    title: sprint.projectMilestone.title,
                    tag: sprint.projectMilestone.diffTag,
                    reason: sprint.projectMilestone.diffReason,
                  },
                  {
                    label: "Matched Opportunity",
                    title: sprint.matchedOpportunity.title,
                    tag: sprint.matchedOpportunity.diffTag,
                    reason: sprint.matchedOpportunity.diffReason,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-border bg-bg-surface p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">
                        {item.label}
                      </span>
                      <DiffBadge tag={item.tag} />
                    </div>
                    <p className="text-sm font-semibold text-text-primary">
                      {item.title}
                    </p>
                    {item.reason && (
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {item.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROGRESS (Skill Radar & Verified Journey) */}
      {activeTab === "progress" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <SkillRadar radar={profile.skillRadar} baselineRadar={baselineRadar} />
          </div>
          <div className="lg:col-span-7">
            <JourneyTimeline logs={logs} />
          </div>
        </div>
      )}

      {/* TAB 4: HACKATHONS (Inline Curated Scout) */}
      {activeTab === "hackathons" && (
        <HackathonScout
          inline={true}
          profile={profile}
          activeOpportunityId={sprint.matchedOpportunity.id}
          onPinOpportunity={(opp) => {
            if (onPinOpportunity) {
              onPinOpportunity(opp);
              setActiveTab("sprint");
            }
          }}
        />
      )}
    </div>
  );
}
