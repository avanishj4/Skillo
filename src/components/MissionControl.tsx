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
  MissionDetailMobileSheet,
  MissionDetailPanel,
  type MissionKind,
} from "@/components/MissionDetailPanel";
import { PhonePracticeModal } from "@/components/PhonePracticeModal";
import { ProfileCard } from "@/components/ProfileCard";
import { SkillRadar } from "@/components/SkillRadar";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { HackathonScout } from "@/components/HackathonScout";
import { TeammatePitchModal } from "@/components/TeammatePitchModal";
import {
  getPhonePracticeQuestion,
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
  isBusy,
  profileNeedsPlanUpdate,
  onSaveProfile,
  onUpdatePlanFromProfile,
  onDismissProfilePlanBanner,
  onGoToThisWeek,
}: {
  profile: StudentProfile;
  baselineRadar: SkillRadarType;
  shippedItemName: string | null;
  skillTitle: string;
  projectTitle: string;
  currentWeek: number;
  logs: VerificationLog[];
  isBusy: boolean;
  profileNeedsPlanUpdate: boolean;
  onSaveProfile?: MissionControlProps["onSaveProfile"];
  onUpdatePlanFromProfile?: () => void;
  onDismissProfilePlanBanner?: () => void;
  onGoToThisWeek: () => void;
}) {
  return (
    <div className="space-y-4 sm:space-y-5">
      <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary">
        My progress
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
  const [activeTab, setActiveTab] = useState<MissionControlTab>("this-week");
  const goToThisWeek = useCallback(() => setActiveTab("this-week"), []);
  const handlePinFromScout = useCallback(
    (opp: MatchedOpportunity) => {
      onPinOpportunity?.(opp);
      setActiveTab("this-week");
    },
    [onPinOpportunity]
  );
  const [selectedMission, setSelectedMission] = useState<MissionKind | null>(
    null
  );
  const [replanOpen, setReplanOpen] = useState(false);
  const [phonePractice, setPhonePractice] = useState<PhonePracticeResult | null>(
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
    const result = getPhonePracticeQuestion(
      profile.stream ?? "not-sure",
      profile.level ?? 1,
      phoneExcludeIds
    );
    setPhonePractice(result);
    setPhoneExcludeIds((prev) =>
      prev.includes(result.question.id) ? prev : [...prev, result.question.id]
    );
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

  return (
    <>
      <div
        className={`mx-auto px-4 pt-6 pb-28 transition-[max-width] duration-[var(--duration-base)] ease-[var(--ease-enter)] ${
          selectedMission && activeTab === "this-week"
            ? "max-w-[760px] lg:max-w-[1080px]"
            : "max-w-[760px]"
        }`}
      >
        {/* Tab 1: This week (pre-mounted, opacity cross-fade) */}
        <div
          aria-hidden={activeTab !== "this-week"}
          inert={activeTab !== "this-week"}
          className={`transition-opacity duration-[var(--duration-base)] ease-[var(--ease-enter)] ${
            activeTab === "this-week"
              ? "opacity-100"
              : "opacity-0 h-0 overflow-hidden pointer-events-none"
          }`}
        >
          <div className="space-y-4 sm:space-y-5">
              {/* Slim Week Progress Line + Friendly Re-plan Trigger */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-text-muted tabular-nums">
                    Week {sprint.weekNumber} · {weekDoneCount} of 3 done
                  </p>
                  <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-snug">
                    This week
                  </h1>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setReplanOpen(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border border-border bg-bg-surface text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
                >
                  Busy this week? Make it lighter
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

              <div
                className={
                  selectedMission
                    ? "lg:grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start lg:gap-6"
                    : ""
                }
              >
                <div className="space-y-4 sm:space-y-5">
                  {/* Card 1: Learn */}
                  <button
                    type="button"
                    aria-pressed={selectedMission === "learn"}
                    onClick={() =>
                      setSelectedMission((prev) =>
                        prev === "learn" ? null : "learn"
                      )
                    }
                    className={`w-full rounded-[18px] border p-5 sm:p-6 flex items-center justify-between gap-4 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-enter)] bg-[var(--tint-learn-bg)] hover:bg-[var(--tint-learn-hover)] ${
                      selectedMission === "learn"
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-[var(--tint-learn-border)]"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--tint-learn-body)]">
                          Learn
                        </span>
                        <StatusChip
                          status={learnStatus}
                          chipBg="var(--tint-learn-chip-bg)"
                          chipInk="var(--tint-learn-chip-ink)"
                        />
                      </div>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--tint-learn-title)] leading-snug">
                        {sprint.skillTask.title}
                      </h2>
                      <ChecklistProgress
                        items={sprint.skillTask.checklist}
                        textColor="var(--tint-learn-body)"
                      />
                    </div>
                    <span className="min-h-[44px] px-3.5 rounded-xl bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)] text-sm font-semibold inline-flex items-center gap-1 shrink-0">
                      <span>{selectedMission === "learn" ? "Viewing" : "Open"}</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>

                  {/* Card 2: Project */}
                  <button
                    type="button"
                    aria-pressed={selectedMission === "project"}
                    onClick={() =>
                      setSelectedMission((prev) =>
                        prev === "project" ? null : "project"
                      )
                    }
                    className={`w-full rounded-[18px] border p-5 sm:p-6 flex items-center justify-between gap-4 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-enter)] bg-[var(--tint-project-bg)] hover:bg-[var(--tint-project-hover)] ${
                      selectedMission === "project"
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-[var(--tint-project-border)]"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--tint-project-body)]">
                          Project
                        </span>
                        <StatusChip
                          status={projectStatus}
                          chipBg="var(--tint-project-chip-bg)"
                          chipInk="var(--tint-project-chip-ink)"
                        />
                      </div>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--tint-project-title)] leading-snug">
                        {sprint.projectMilestone.title}
                      </h2>
                      <ChecklistProgress
                        items={sprint.projectMilestone.checklist}
                        textColor="var(--tint-project-body)"
                      />
                    </div>
                    <span className="min-h-[44px] px-3.5 rounded-xl bg-[var(--tint-project-chip-bg)] text-[var(--tint-project-chip-ink)] text-sm font-semibold inline-flex items-center gap-1 shrink-0">
                      <span>{selectedMission === "project" ? "Viewing" : "Open"}</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>

                  {/* Card 3: Hackathon */}
                  <button
                    type="button"
                    aria-pressed={selectedMission === "hackathon"}
                    onClick={() =>
                      setSelectedMission((prev) =>
                        prev === "hackathon" ? null : "hackathon"
                      )
                    }
                    className={`w-full rounded-[18px] border p-5 sm:p-6 flex items-center justify-between gap-4 text-left transition-colors duration-[var(--duration-fast)] ease-[var(--ease-enter)] bg-[var(--tint-hack-bg)] hover:bg-[var(--tint-hack-hover)] ${
                      selectedMission === "hackathon"
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-[var(--tint-hack-border)]"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--tint-hack-body)]">
                          Hackathon
                        </span>
                        <StatusChip
                          status={hackathonStatus}
                          chipBg="var(--tint-hack-chip-bg)"
                          chipInk="var(--tint-hack-chip-ink)"
                        />
                      </div>
                      <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--tint-hack-title)] leading-snug">
                        {sprint.matchedOpportunity.title}
                      </h2>
                      <ChecklistProgress
                        items={sprint.matchedOpportunity.checklist}
                        textColor="var(--tint-hack-body)"
                      />
                    </div>
                    <span className="min-h-[44px] px-3.5 rounded-xl bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)] text-sm font-semibold inline-flex items-center gap-1 shrink-0">
                      <span>{selectedMission === "hackathon" ? "Viewing" : "Open"}</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </button>
                </div>

                {/* Desktop expandable detail column */}
                {selectedMission && (
                  <div
                    key={selectedMission}
                    className="hidden lg:block detail-panel-enter lg:sticky lg:top-6"
                  >
                    <MissionDetailPanel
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
                  </div>
                )}
              </div>
          </div>
        </div>

        {/* Tab 2: My progress (prefetched & memoized) */}
        <div
          aria-hidden={activeTab !== "progress"}
          inert={activeTab !== "progress"}
          className={`transition-opacity duration-[var(--duration-base)] ease-[var(--ease-enter)] ${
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
            isBusy={isBusy}
            profileNeedsPlanUpdate={profileNeedsPlanUpdate}
            onSaveProfile={onSaveProfile}
            onUpdatePlanFromProfile={onUpdatePlanFromProfile}
            onDismissProfilePlanBanner={onDismissProfilePlanBanner}
            onGoToThisWeek={goToThisWeek}
          />
        </div>

        {/* Tab 3: Hackathons (prefetched & memoized) */}
        <div
          aria-hidden={activeTab !== "hackathons"}
          inert={activeTab !== "hackathons"}
          className={`transition-opacity duration-[var(--duration-base)] ease-[var(--ease-enter)] ${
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
      </div>

      {/* Change My Plan Sheet */}
      {replanOpen && (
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
      )}

      {selectedMission && activeTab === "this-week" && (
        <MissionDetailMobileSheet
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
          question={phonePractice.question}
          explanation={phonePractice.explanation}
          onCorrectAnswer={handlePhonePracticeCorrect}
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
