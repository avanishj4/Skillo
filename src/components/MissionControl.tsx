"use client";

import { memo, useCallback, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Loader2,
  Share2,
  X,
} from "lucide-react";
import { BottomNav, type BottomTab } from "@/components/BottomNav";
import { DiffBadge } from "@/components/DiffBadge";
import {
  MissionDetailModal,
  type MissionKind,
} from "@/components/MissionDetailPanel";
import { ModalPortal } from "@/components/ModalPortal";
import { PhonePracticeModal } from "@/components/PhonePracticeModal";
import { ProfileCard } from "@/components/ProfileCard";
import { SkillRadar } from "@/components/SkillRadar";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { HackathonScout } from "@/components/HackathonScout";
import { TeammatePitchModal } from "@/components/TeammatePitchModal";
import {
  getPhonePracticeSession,
  type PhonePracticeResult,
} from "@/lib/phone-practice";
import {
  buildTeammatePitch,
  formatWhyForYou,
} from "@/lib/copy";
import type {
  MatchedOpportunity,
  PlanChecklistItem,
  SkillCheckResults,
  SkillLevel,
  SkillRadar as SkillRadarType,
  StreamId,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

type MissionControlTab = BottomTab;

interface MissionControlProps {
  profile: StudentProfile;
  baselineRadar: SkillRadarType;
  sprint: WeeklySprint;
  logs: VerificationLog[];
  activeTab?: MissionControlTab;
  onChangeTab?: (tab: MissionControlTab) => void;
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
  onToggleChecklist?: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  profileNeedsPlanUpdate?: boolean;
  onSaveProfile?: (
    patch: {
      name: string;
      stream: StreamId;
      focusTopic?: string;
      goal: string;
      hoursPerWeek: number;
      level: SkillLevel;
      skillCheckResults?: SkillCheckResults;
    },
    planRelevantChanged: boolean
  ) => void;
  onUpdatePlanFromProfile?: () => void;
  onDismissProfilePlanBanner?: () => void;
}

const QUICK_CONSTRAINTS = [
  "Exams next week — keep it to 4 hrs",
  "This feels hard — make it simpler",
  "Find a team hackathon for this weekend",
];

function getTaskStatus(
  verified: boolean,
  items?: PlanChecklistItem[]
): "Not started" | "In progress" | "Done" {
  if (verified) return "Done";
  if (items && items.some((i) => i.done)) return "In progress";
  return "Not started";
}

function StatusChip({
  status,
  chipBg,
  chipInk,
}: {
  status: "Not started" | "In progress" | "Done";
  chipBg: string;
  chipInk: string;
}) {
  if (status === "Done") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-verified-bg border border-verified-border text-verified-ink text-sm font-semibold">
        Done
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-semibold"
      style={{ backgroundColor: chipBg, color: chipInk }}
    >
      {status}
    </span>
  );
}

function ChecklistProgress({
  items,
  textColor,
}: {
  items?: PlanChecklistItem[];
  textColor: string;
}) {
  if (!items || items.length === 0) return null;
  const doneCount = items.filter((i) => i.done).length;
  const ratio = doneCount / items.length;
  return (
    <div className="flex items-center gap-2.5 pt-1">
      <div className="flex-1 max-w-[120px] h-1.5 rounded-full bg-bg-surface/80 overflow-hidden">
        <div
          className="h-full w-full rounded-full bg-gradient-progress origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-enter)]"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
      <span
        className="text-sm font-medium tabular-nums"
        style={{ color: textColor }}
      >
        {doneCount} of {items.length} done
      </span>
    </div>
  );
}

function ChecklistList({
  items,
  onToggle,
}: {
  items?: PlanChecklistItem[];
  onToggle: (id: string) => void;
}) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            onClick={() => onToggle(item.id)}
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left flex items-start gap-3 ${
              item.done
                ? "border-verified-border bg-verified-bg/60 text-text-secondary"
                : "border-border bg-bg-surface hover:bg-bg-subtle/60 text-text-primary"
            }`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                item.done
                  ? "bg-verified-ink border-verified-ink text-white check-pop"
                  : "border-border-strong bg-bg-surface"
              }`}
            >
              {item.done && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
            </span>
            <span className="flex-1 text-[17px] leading-snug">
              <span className={item.done ? "line-through text-text-muted" : ""}>
                {item.text}
              </span>
              {typeof item.estMinutes === "number" && (
                <span className="ml-2 text-sm text-text-muted tabular-nums">
                  ~{item.estMinutes} min
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const ProgressTabPanel = memo(function ProgressTabPanel({
  profile,
  baselineRadar,
  shippedItemName,
  skillTitle,
  projectTitle,
  currentWeek,
  logs,
  onGoToThisWeek,
}: {
  profile: StudentProfile;
  baselineRadar: SkillRadarType;
  shippedItemName: string | null;
  skillTitle: string;
  projectTitle: string;
  currentWeek: number;
  logs: VerificationLog[];
  onGoToThisWeek: () => void;
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
        My progress
      </h1>
      <div className="space-y-6">
        <SkillRadar
          radar={profile.skillRadar}
          baselineRadar={baselineRadar}
          shippedItemName={shippedItemName}
          currentWeek={currentWeek}
          verifiedCount={logs.filter((l) => l.verdict === "VERIFIED").length}
        />
        <JourneyTimeline
          logs={logs}
          profile={profile}
          skillTitle={skillTitle}
          projectTitle={projectTitle}
          onGoToThisWeek={onGoToThisWeek}
        />
      </div>
    </div>
  );
});

const HackathonsTabPanel = memo(function HackathonsTabPanel({
  profile,
  logs,
  activeOpportunityId,
  onPinOpportunity,
}: {
  profile: StudentProfile;
  logs: VerificationLog[];
  activeOpportunityId: string;
  onPinOpportunity: (opp: MatchedOpportunity) => void;
}) {
  return (
    <HackathonScout
      inline
      profile={profile}
      logs={logs}
      activeOpportunityId={activeOpportunityId}
      onPinOpportunity={onPinOpportunity}
    />
  );
});

export function MissionControl({
  profile,
  baselineRadar,
  sprint,
  logs,
  activeTab: controlledTab,
  onChangeTab: onControlledTabChange,
  isBusy,
  pinnedNeedsRealign,
  replanError,
  onDismissReplanError,
  onRetryReplan,
  onReplan,
  onOpenVerify,
  onPinOpportunity,
  onToggleChecklist,
  profileNeedsPlanUpdate = false,
  onSaveProfile,
  onUpdatePlanFromProfile,
  onDismissProfilePlanBanner,
}: MissionControlProps) {
  const [uncontrolledTab, setUncontrolledTab] =
    useState<MissionControlTab>("this-week");
  const activeTab = controlledTab ?? uncontrolledTab;
  const setActiveTab = useCallback(
    (tab: MissionControlTab) => {
      if (onControlledTabChange) onControlledTabChange(tab);
      else setUncontrolledTab(tab);
    },
    [onControlledTabChange]
  );
  const goToThisWeek = useCallback(() => setActiveTab("this-week"), [setActiveTab]);
  const handlePinFromScout = useCallback(
    (opp: MatchedOpportunity) => {
      onPinOpportunity?.(opp);
      setActiveTab("this-week");
    },
    [onPinOpportunity, setActiveTab]
  );
  const [selectedMission, setSelectedMission] = useState<MissionKind | null>(
    null
  );
  const [replanOpen, setReplanOpen] = useState(false);
  const [phonePractice, setPhonePractice] = useState<PhonePracticeResult[] | null>(
    null
  );
  const [phoneExcludeIds, setPhoneExcludeIds] = useState<string[]>([]);
  const [teammatePitchOpen, setTeammatePitchOpen] = useState(false);
  const [customConstraint, setCustomConstraint] = useState("");
  const [activeConstraintText, setActiveConstraintText] = useState<string | null>(
    null
  );
  const [planChangeSummary, setPlanChangeSummary] = useState<{
    heading: string;
    key: number;
  } | null>(null);

  const latestVerifiedLog = logs.find((l) => l.verdict === "VERIFIED") ?? null;
  const hasVerifiedMilestone =
    sprint.skillTask.status === "verified" ||
    sprint.projectMilestone.status === "verified" ||
    Boolean(latestVerifiedLog);

  const shippedItemName = latestVerifiedLog
    ? latestVerifiedLog.milestoneType === "skill"
      ? sprint.skillTask.title
      : sprint.projectMilestone.title
    : null;

  const skillVerified = sprint.skillTask.status === "verified";
  const projectVerified = sprint.projectMilestone.status === "verified";

  const learnChecklist = sprint.skillTask.checklist ?? [];
  const learnChecklistDone =
    learnChecklist.length > 0 && learnChecklist.every((c) => c.done);

  const projChecklist = sprint.projectMilestone.checklist ?? [];
  const projChecklistDone =
    projChecklist.length > 0 && projChecklist.every((c) => c.done);

  const hackChecklist = sprint.matchedOpportunity.checklist ?? [];
  const hackDone =
    hackChecklist.length > 0 && hackChecklist.every((c) => c.done);

  const learnStatus = getTaskStatus(skillVerified, learnChecklist);
  const projectStatus = getTaskStatus(projectVerified, projChecklist);
  const hackathonStatus = getTaskStatus(hackDone, hackChecklist);

  const weekDoneCount =
    (skillVerified ? 1 : 0) + (projectVerified ? 1 : 0) + (hackDone ? 1 : 0);

  function handleOpenPhonePractice() {
    const session = getPhonePracticeSession(
      profile.stream ?? "not-sure",
      profile.level ?? 1,
      4,
      phoneExcludeIds
    );
    setPhonePractice(session);
    setPhoneExcludeIds((prev) => {
      const next = new Set(prev);
      for (const item of session) next.add(item.question.id);
      return [...next];
    });
  }

  function handlePhonePracticeCorrect() {
    const unticked = learnChecklist.filter((c) => !c.done);
    if (unticked.length === 0) return;
    const quizItem = [...unticked]
      .reverse()
      .find((c) => /\b(quiz|practice|check|test)\b/i.test(c.text));
    const targetItem = quizItem ?? unticked[unticked.length - 1];
    onToggleChecklist?.("skill", targetItem.id);
  }

  async function triggerReplan(
    constraint: string,
    mode: "constraint" | "week2" | "realign"
  ) {
    if (!constraint.trim() || isBusy) return;
    setActiveConstraintText(constraint);
    try {
      await onReplan(constraint, mode);
      setPlanChangeSummary({
        heading:
          mode === "week2"
            ? `Week ${sprint.weekNumber + 1} is ready`
            : "Your plan is lighter",
        key: Date.now(),
      });
      if (mode === "constraint") {
        setCustomConstraint("");
        setReplanOpen(false);
      }
    } finally {
      setActiveConstraintText(null);
    }
  }

  const nextAction = !skillVerified
    ? {
        label: learnChecklistDone ? "Submit Learn work" : "Open Learn task",
        run: () =>
          learnChecklistDone
            ? onOpenVerify("skill")
            : setSelectedMission("learn"),
      }
    : !projectVerified
      ? {
          label: projChecklistDone ? "Submit Project work" : "Open Project",
          run: () =>
            projChecklistDone
              ? onOpenVerify("project")
              : setSelectedMission("project"),
        }
      : {
          label: `Start Week ${sprint.weekNumber + 1}`,
          run: () =>
            void triggerReplan(
              `Student verified Week ${sprint.weekNumber}. Generate Week ${sprint.weekNumber + 1}.`,
              "week2"
            ),
        };

  return (
    <>
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-10 pb-28 lg:pb-16">
        {/* Tab 1: This week (pre-mounted, 180ms opacity cross-fade) */}
        <div
          aria-hidden={activeTab !== "this-week"}
          inert={activeTab !== "this-week"}
          className={`transition-opacity duration-[var(--duration-tab)] ease-[var(--ease-enter)] ${
            activeTab === "this-week"
              ? "opacity-100"
              : "opacity-0 h-0 overflow-hidden pointer-events-none"
          }`}
        >
          <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted tabular-nums">
                    Week {sprint.weekNumber} · {sprint.hoursBudget} hrs
                  </p>
                  <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                    Your plan for this week
                  </h1>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setReplanOpen(true)}
                  className="lg:hidden min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border border-border bg-bg-surface text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
                >
                  Make it lighter
                </button>
              </div>

              {replanError && (
                <div
                  role="alert"
                  className="rounded-[18px] border border-error-border bg-error-bg p-5 space-y-3 text-[17px] text-error-ink"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                    <p>{replanError}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onRetryReplan}
                      className="min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-bg-surface border border-error-border text-error-ink"
                    >
                      Try again
                    </button>
                    <button
                      type="button"
                      onClick={onDismissReplanError}
                      className="min-h-[44px] px-3 rounded-xl text-sm font-medium text-error-ink underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {pinnedNeedsRealign && (
                <div className="rounded-[18px] border border-primary/30 bg-primary-soft p-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[17px] font-medium text-primary-soft-ink">
                    You pinned a new hackathon. Update your project to match?
                  </p>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      void triggerReplan(
                        `Align this week's project with ${sprint.matchedOpportunity.title}`,
                        "realign"
                      )
                    }
                    className="min-h-[44px] px-4 rounded-xl text-sm font-semibold border border-primary bg-bg-surface text-primary hover:bg-primary-soft"
                  >
                    {isBusy ? "Updating" : "Update project"}
                  </button>
                </div>
              )}

              {planChangeSummary && (
                <section
                  aria-label="What changed"
                  className="rounded-[18px] border border-border bg-bg-surface p-5 sm:p-6 space-y-4 verify-pop"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-primary">
                        What changed
                      </p>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
                        {planChangeSummary.heading}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlanChangeSummary(null)}
                      aria-label="Dismiss what changed"
                      className="min-w-[44px] min-h-[44px] rounded-xl border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle shrink-0"
                    >
                      <X className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  <ul className="space-y-2.5">
                    {[
                      {
                        kind: "Learn",
                        title: sprint.skillTask.title,
                        tag: sprint.skillTask.diffTag ?? "KEPT",
                        reason: formatWhyForYou(
                          sprint.skillTask.diffReason ||
                            "Kept to fit your week.",
                          profile,
                          "learn"
                        ),
                      },
                      {
                        kind: "Project",
                        title: sprint.projectMilestone.title,
                        tag: sprint.projectMilestone.diffTag ?? "KEPT",
                        reason: formatWhyForYou(
                          sprint.projectMilestone.diffReason ||
                            "Sized to fit your weekly hours.",
                          profile,
                          "learn"
                        ),
                      },
                      {
                        kind: "Hackathon",
                        title: sprint.matchedOpportunity.title,
                        tag: sprint.matchedOpportunity.diffTag ?? "KEPT",
                        reason: formatWhyForYou(
                          sprint.matchedOpportunity.diffReason ||
                            "Fits your level and stream.",
                          profile,
                          "hackathon"
                        ),
                      },
                    ].map((item, idx) => (
                      <li
                        key={`${planChangeSummary.key}-${item.kind}`}
                        style={
                          {
                            "--stagger-delay": `${idx * 40}ms`,
                          } as React.CSSProperties
                        }
                        className="diff-stagger-item rounded-xl border border-border bg-bg-subtle/50 p-3.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-text-primary">
                            {item.kind}: {item.title}
                          </span>
                          <DiffBadge tag={item.tag} />
                        </div>
                        <p className="text-sm text-text-secondary leading-snug">
                          {item.reason}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-1">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `My Skillo Week ${sprint.weekNumber} plan:\n• Learn: ${sprint.skillTask.title}\n• Project: ${sprint.projectMilestone.title}\n• Hackathon: ${sprint.matchedOpportunity.title}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center gap-2"
                    >
                      <Share2 className="w-4 h-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
                      <span>Share on WhatsApp</span>
                    </a>
                  </div>
                </section>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                <div className="lg:col-span-8 space-y-4">
                  {/* Card 1: Learn */}
                  <button
                    type="button"
                    aria-pressed={selectedMission === "learn"}
                    onClick={() => setSelectedMission("learn")}
                    className="card-hover w-full rounded-2xl border border-border hover:border-[var(--tint-learn-border)] bg-bg-surface hover:bg-[var(--tint-learn-hover)] p-5 sm:p-6 flex items-center justify-between gap-4 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-enter)]"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-sm font-semibold bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)]">
                          Learn
                        </span>
                        <StatusChip
                          status={learnStatus}
                          chipBg="var(--color-bg-subtle)"
                          chipInk="var(--color-text-secondary)"
                        />
                      </div>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary leading-snug">
                        {sprint.skillTask.title}
                      </h2>
                      <ChecklistProgress
                        items={sprint.skillTask.checklist}
                        textColor="var(--tint-learn-body)"
                      />
                    </div>
                    <span className="min-h-[44px] px-3.5 rounded-xl border border-border bg-bg-surface text-text-primary text-sm font-semibold inline-flex items-center gap-1 shrink-0">
                      <span>Open</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>

                  {/* Card 2: Project */}
                  <button
                    type="button"
                    aria-pressed={selectedMission === "project"}
                    onClick={() => setSelectedMission("project")}
                    className="card-hover w-full rounded-2xl border border-border hover:border-[var(--tint-project-border)] bg-bg-surface hover:bg-[var(--tint-project-hover)] p-5 sm:p-6 flex items-center justify-between gap-4 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-enter)]"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-sm font-semibold bg-[var(--tint-project-chip-bg)] text-[var(--tint-project-chip-ink)]">
                          Project
                        </span>
                        <StatusChip
                          status={projectStatus}
                          chipBg="var(--color-bg-subtle)"
                          chipInk="var(--color-text-secondary)"
                        />
                      </div>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary leading-snug">
                        {sprint.projectMilestone.title}
                      </h2>
                      <ChecklistProgress
                        items={sprint.projectMilestone.checklist}
                        textColor="var(--tint-project-body)"
                      />
                    </div>
                    <span className="min-h-[44px] px-3.5 rounded-xl border border-border bg-bg-surface text-text-primary text-sm font-semibold inline-flex items-center gap-1 shrink-0">
                      <span>Open</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>

                  {/* Card 3: Opportunity */}
                  <button
                    type="button"
                    aria-pressed={selectedMission === "hackathon"}
                    onClick={() => setSelectedMission("hackathon")}
                    className="card-hover w-full rounded-2xl border border-border hover:border-[var(--tint-hack-border)] bg-bg-surface hover:bg-[var(--tint-hack-hover)] p-5 sm:p-6 flex items-center justify-between gap-4 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-enter)]"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-sm font-semibold bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)]">
                          Opportunity
                        </span>
                        <StatusChip
                          status={hackathonStatus}
                          chipBg="var(--color-bg-subtle)"
                          chipInk="var(--color-text-secondary)"
                        />
                      </div>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary leading-snug">
                        {sprint.matchedOpportunity.title}
                      </h2>
                      <ChecklistProgress
                        items={sprint.matchedOpportunity.checklist}
                        textColor="var(--tint-hack-body)"
                      />
                    </div>
                    <span className="min-h-[44px] px-3.5 rounded-xl border border-border bg-bg-surface text-text-primary text-sm font-semibold inline-flex items-center gap-1 shrink-0">
                      <span>Open</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>

                  {/* Mobile Quick Practice Card */}
                  <div className="lg:hidden rounded-2xl border border-border bg-bg-surface p-5 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="text-[17px] font-bold text-text-primary">
                        Have 5 minutes?
                      </p>
                      <p className="text-sm text-text-secondary">
                        Try a quick 4-question practice round.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenPhonePractice}
                      className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-primary-soft text-primary-soft-ink hover:bg-primary hover:text-white shrink-0"
                    >
                      Start quiz
                    </button>
                  </div>
                </div>

                {/* Desktop Right Column (1/3, sticky): week progress, next action, Have 5 minutes?, Make it lighter */}
                <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                  <div className="rounded-2xl border border-border bg-bg-surface p-6 space-y-5">
                    <div className="space-y-2">
                      <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                        Week progress
                      </p>
                      <p className="text-2xl font-bold text-text-primary tabular-nums">
                        {weekDoneCount} of 3 done
                      </p>
                      <div className="h-2 w-full rounded-full bg-bg-subtle overflow-hidden">
                        <div
                          className="h-full w-full rounded-full bg-gradient-progress origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-enter)]"
                          style={{ transform: `scaleX(${weekDoneCount / 3})` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-border">
                      <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                        Next action
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={nextAction.run}
                        className="btn-primary-hover w-full min-h-[48px] px-5 py-3 rounded-xl text-[17px] font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center"
                      >
                        {nextAction.label}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setReplanOpen(true)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border border-border bg-bg-surface text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
                      >
                        Make it lighter
                      </button>
                    </div>
                  </div>

                  {/* Surfaced 5-minute quick practice card */}
                  <div className="rounded-2xl border border-border bg-bg-surface p-6 space-y-3">
                    <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                      Have 5 minutes?
                    </p>
                    <p className="text-[17px] font-bold text-text-primary leading-snug">
                      Quick 4-question practice
                    </p>
                    <p className="text-sm text-text-secondary">
                      Test your current level with instant explanations.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenPhonePractice}
                      className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-primary-soft text-primary-soft-ink hover:bg-primary hover:text-white transition-colors duration-[var(--duration-fast)]"
                    >
                      Start 5-minute quiz
                    </button>
                  </div>
                </aside>
              </div>
          </div>
        </div>

        {/* Tab 2: My progress (prefetched & memoized, 180ms cross-fade) */}
        <div
          aria-hidden={activeTab !== "progress"}
          inert={activeTab !== "progress"}
          className={`transition-opacity duration-[var(--duration-tab)] ease-[var(--ease-enter)] ${
            activeTab === "progress"
              ? "opacity-100"
              : "opacity-0 h-0 overflow-hidden pointer-events-none"
          }`}
        >
          <ProgressTabPanel
            profile={profile}
            baselineRadar={baselineRadar}
            shippedItemName={shippedItemName}
            skillTitle={sprint.skillTask.title}
            projectTitle={sprint.projectMilestone.title}
            currentWeek={sprint.weekNumber}
            logs={logs}
            onGoToThisWeek={goToThisWeek}
          />
        </div>

        {/* Tab 3: Opportunities (prefetched & memoized, 180ms cross-fade) */}
        <div
          aria-hidden={activeTab !== "hackathons"}
          inert={activeTab !== "hackathons"}
          className={`transition-opacity duration-[var(--duration-tab)] ease-[var(--ease-enter)] ${
            activeTab === "hackathons"
              ? "opacity-100"
              : "opacity-0 h-0 overflow-hidden pointer-events-none"
          }`}
        >
          <HackathonsTabPanel
            profile={profile}
            logs={logs}
            activeOpportunityId={sprint.matchedOpportunity.id}
            onPinOpportunity={handlePinFromScout}
          />
        </div>

        {/* Tab 4: Profile */}
        <div
          aria-hidden={activeTab !== "profile"}
          inert={activeTab !== "profile"}
          className={`transition-opacity duration-[var(--duration-tab)] ease-[var(--ease-enter)] ${
            activeTab === "profile"
              ? "opacity-100"
              : "opacity-0 h-0 overflow-hidden pointer-events-none"
          }`}
        >
          <div className="max-w-[720px] space-y-6">
            <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
              Profile
            </h1>
            {onSaveProfile && (
              <ProfileCard
                profile={profile}
                isRefreshingPlan={isBusy}
                needsPlanUpdate={profileNeedsPlanUpdate}
                onSaveProfile={onSaveProfile}
                onUpdatePlan={() => onUpdatePlanFromProfile?.()}
                onDismissPlanBanner={() => onDismissProfilePlanBanner?.()}
              />
            )}
          </div>
        </div>
      </div>

      {/* Change My Plan Sheet */}
      {replanOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="replan-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isBusy) setReplanOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !isBusy) setReplanOpen(false);
            }}
          >
          <div className="modal-enter w-full sm:max-w-lg rounded-t-[18px] sm:rounded-[18px] border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
              <h2 id="replan-title" className="text-[length:var(--text-h2)] font-bold text-text-primary">
                Change my plan
              </h2>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setReplanOpen(false)}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-[17px] text-text-secondary">
                Tell us what changed. We will fit the plan to your week.
              </p>

              <div className="space-y-2.5">
                {QUICK_CONSTRAINTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void triggerReplan(item, "constraint")}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-border bg-bg-surface text-left text-[17px] font-medium text-text-primary hover:bg-primary-soft hover:border-primary flex items-center justify-between gap-2"
                  >
                    <span>{item}</span>
                    {isBusy && activeConstraintText === item && (
                      <Loader2 className="w-4 h-4 spinner-fast text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void triggerReplan(customConstraint, "constraint");
                }}
                className="space-y-3 pt-2 border-t border-border"
              >
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-text-primary">
                    Or tell us in your own words
                  </span>
                  <input
                    type="text"
                    value={customConstraint}
                    disabled={isBusy}
                    onChange={(e) => setCustomConstraint(e.target.value)}
                    placeholder="e.g. Only free on Sunday"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-border bg-bg-surface text-[17px] text-text-primary placeholder:text-text-muted"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isBusy || !customConstraint.trim()}
                  className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-5 h-5 spinner-fast" strokeWidth={1.75} aria-hidden="true" />
                      <span>Updating plan</span>
                    </>
                  ) : (
                    <span>Update my plan</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {selectedMission && activeTab === "this-week" && (
        <MissionDetailModal
          kind={selectedMission}
          sprint={sprint}
          profile={profile}
          isBusy={isBusy}
          hasVerifiedMilestone={hasVerifiedMilestone}
          learnChecklistDone={learnChecklistDone}
          projChecklistDone={projChecklistDone}
          onClose={() => setSelectedMission(null)}
          onToggleChecklist={onToggleChecklist}
          onOpenPhonePractice={handleOpenPhonePractice}
          onOpenVerify={onOpenVerify}
          onStartNextWeek={() =>
            void triggerReplan(
              `Student verified Week ${sprint.weekNumber}. Generate Week ${sprint.weekNumber + 1}.`,
              "week2"
            )
          }
          onOpenTeammatePitch={() => setTeammatePitchOpen(true)}
          onBrowseHackathons={() => {
            setSelectedMission(null);
            setActiveTab("hackathons");
          }}
        />
      )}

      {phonePractice && (
        <PhonePracticeModal
          questions={phonePractice}
          onCorrectAnswer={handlePhonePracticeCorrect}
          onPracticeAgain={handleOpenPhonePractice}
          onClose={() => setPhonePractice(null)}
        />
      )}

      {teammatePitchOpen && (
        <TeammatePitchModal
          hackathonTitle={sprint.matchedOpportunity.title}
          initialPitch={buildTeammatePitch(
            profile,
            sprint.matchedOpportunity,
            logs
          )}
          onClose={() => setTeammatePitchOpen(false)}
        />
      )}

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </>
  );
}
