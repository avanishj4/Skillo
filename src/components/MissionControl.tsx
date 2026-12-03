"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig } from "motion/react";
import { AlertCircle, Loader2, Share2, X } from "lucide-react";
import {
  DeckDetailModal,
  type DeckDetailData,
  type DetailChecklistRow,
} from "@/components/DeckDetailModal";
import { ModalPortal } from "@/components/ModalPortal";
import { PhonePracticeModal } from "@/components/PhonePracticeModal";
import { TeammatePitchModal } from "@/components/TeammatePitchModal";
import { Badge, DiffBadge } from "@/components/ui/badge";
import { FanDeckCard, type DeckCard } from "@/components/ui/fan-deck-card";
import { Indicator } from "@/components/ui/indicator";
import { buildTeammatePitch, formatDeadlineLabel, formatWhyForYou } from "@/lib/copy";
import {
  getPhonePracticeSession,
  type PhonePracticeResult,
} from "@/lib/phone-practice";
import { getTasksForDate, toLocalDateKey } from "@/lib/schedule";
import type {
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export type DeckCardId = "today" | "week" | "opportunity";

interface MissionControlProps {
  profile: StudentProfile;
  sprint: WeeklySprint;
  logs: VerificationLog[];
  currentStreak: number;
  bestStreak: number;
  streakCelebrationVisible: boolean;
  onDismissStreakCelebration: () => void;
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
  onToggleChecklist?: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  onCompleteCardItems?: (
    targets: Array<{ section: "skill" | "project" | "hackathon"; itemId: string }>
  ) => void;
}

const QUICK_CONSTRAINTS = [
  "Exams next week — keep it to 4 hrs",
  "This feels hard — make it simpler",
  "Find a team hackathon for this weekend",
];

function DeckArtMetric({
  topLabel,
  bigValue,
  subValue,
  accentBg,
  barRatio,
  inverted = false,
}: {
  topLabel: string;
  bigValue: string;
  subValue: string;
  accentBg: string;
  barRatio?: number;
  inverted?: boolean;
}) {
  return (
    <div
      className={`w-full h-full p-5 flex flex-col justify-between ${accentBg} ${
        inverted ? "text-white" : "text-text-primary"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-[0.04em] uppercase opacity-80">
          {topLabel}
        </span>
        <span className="text-xs font-semibold tabular-nums opacity-80">
          {subValue}
        </span>
      </div>

      <div className="space-y-2.5">
        <div className="font-[family-name:var(--font-display-stack)] text-[2.75rem] font-bold leading-none tracking-[-0.03em] tabular-nums">
          {bigValue}
        </div>
        {typeof barRatio === "number" && (
          <div
            className={`h-2 w-full rounded-full overflow-hidden ${
              inverted ? "bg-deep-green" : "bg-bg-surface"
            }`}
          >
            <div
              className={`h-full w-full rounded-full origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)] ${
                inverted ? "bg-aqua" : "bg-teal"
              }`}
              style={{ transform: `scaleX(${Math.max(0.06, barRatio)})` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function MissionControl({
  profile,
  sprint,
  logs,
  currentStreak,
  bestStreak,
  streakCelebrationVisible,
  onDismissStreakCelebration,
  isBusy,
  pinnedNeedsRealign,
  replanError,
  onDismissReplanError,
  onRetryReplan,
  onReplan,
  onOpenVerify,
  onToggleChecklist,
  onCompleteCardItems,
}: MissionControlProps) {
  const router = useRouter();
  const [expandedCardId, setExpandedCardId] = useState<DeckCardId | null>(null);
  const [replanOpen, setReplanOpen] = useState(false);
  const [phonePractice, setPhonePractice] = useState<
    PhonePracticeResult[] | null
  >(null);
  const [phoneExcludeIds, setPhoneExcludeIds] = useState<string[]>([]);
  const [teammatePitchOpen, setTeammatePitchOpen] = useState(false);
  const [customConstraint, setCustomConstraint] = useState("");
  const [activeConstraintText, setActiveConstraintText] = useState<
    string | null
  >(null);
  const [planChangeSummary, setPlanChangeSummary] = useState<{
    heading: string;
    key: number;
  } | null>(null);

  const todayKey = toLocalDateKey();
  const todayEntries = useMemo(
    () => getTasksForDate(sprint, todayKey),
    [sprint, todayKey]
  );

  const learnChecklist = sprint.skillTask.checklist ?? [];
  const projChecklist = sprint.projectMilestone.checklist ?? [];
  const hackChecklist = sprint.matchedOpportunity.checklist ?? [];

  const todayDoneCount = todayEntries.filter((e) => e.item.done).length;
  const todayTotalCount = todayEntries.length;
  const todayRatio =
    todayTotalCount > 0 ? todayDoneCount / todayTotalCount : 1;

  const weekChecklistAll: DetailChecklistRow[] = useMemo(
    () => [
      ...learnChecklist.map((item) => ({
        id: item.id,
        section: "skill" as const,
        text: item.text,
        done: item.done,
        estMinutes: item.estMinutes,
        tag: "Learn",
      })),
      ...projChecklist.map((item) => ({
        id: item.id,
        section: "project" as const,
        text: item.text,
        done: item.done,
        estMinutes: item.estMinutes,
        tag: "Project",
      })),
    ],
    [learnChecklist, projChecklist]
  );

  const weekChecklistDone = weekChecklistAll.filter((c) => c.done).length;
  const weekChecklistTotal = weekChecklistAll.length;
  const weekRatio =
    weekChecklistTotal > 0 ? weekChecklistDone / weekChecklistTotal : 0;

  const skillVerified = sprint.skillTask.status === "verified";
  const projectVerified = sprint.projectMilestone.status === "verified";
  const learnChecklistDone =
    learnChecklist.length > 0 && learnChecklist.every((c) => c.done);
  const projChecklistDone =
    projChecklist.length > 0 && projChecklist.every((c) => c.done);
  const hackDone =
    hackChecklist.length > 0 && hackChecklist.every((c) => c.done);

  const weekDoneCount =
    (skillVerified || learnChecklistDone ? 1 : 0) +
    (projectVerified || projChecklistDone ? 1 : 0) +
    (hackDone ? 1 : 0);

  const todayMinutes = todayEntries.reduce(
    (sum, entry) => sum + (entry.item.estMinutes ?? 20),
    0
  );

  const deckCards: DeckCard[] = useMemo(
    () => [
      {
        id: "today",
        title: "Today's tasks",
        meta:
          todayTotalCount > 0
            ? `${todayDoneCount} of ${todayTotalCount} done · ~${todayMinutes}m`
            : "All caught up today",
        blurb:
          todayEntries[0]?.item.text ||
          "Review this week's roadmap or try a 5-minute practice round.",
        tint: "var(--color-periwinkle)",
        ink: "var(--color-text-primary)",
        art: (
          <DeckArtMetric
            topLabel="Today"
            bigValue={`${todayDoneCount}/${todayTotalCount}`}
            subValue={`~${todayMinutes}m`}
            accentBg="bg-periwinkle-soft"
            barRatio={todayRatio}
          />
        ),
      },
      {
        id: "week",
        title: "This week's tasks",
        meta: `Week ${sprint.weekNumber} · ${sprint.hoursBudget} hrs`,
        blurb: `${sprint.skillTask.title} & ${sprint.projectMilestone.title}`,
        tint: "var(--color-teal)",
        ink: "#FFFFFF",
        art: (
          <DeckArtMetric
            topLabel={`Week ${sprint.weekNumber}`}
            bigValue={`${weekChecklistDone}/${weekChecklistTotal}`}
            subValue={`${sprint.hoursBudget} hrs`}
            accentBg="bg-deep-green"
            barRatio={weekRatio}
            inverted
          />
        ),
      },
      {
        id: "opportunity",
        title: sprint.matchedOpportunity.title,
        meta: `${sprint.matchedOpportunity.platform} · ${formatDeadlineLabel(sprint.matchedOpportunity.deadline)}`,
        blurb: formatWhyForYou(
          sprint.matchedOpportunity.fitReason,
          profile,
          "hackathon"
        ),
        tint: "var(--color-aqua)",
        ink: "var(--color-text-primary)",
        art: (
          <DeckArtMetric
            topLabel="Matched opportunity"
            bigValue={`${sprint.matchedOpportunity.readinessPct}%`}
            subValue="Match"
            accentBg="bg-aqua-soft"
            barRatio={sprint.matchedOpportunity.readinessPct / 100}
          />
        ),
      },
    ],
    [
      profile,
      sprint,
      todayDoneCount,
      todayEntries,
      todayMinutes,
      todayRatio,
      todayTotalCount,
      weekChecklistDone,
      weekChecklistTotal,
      weekRatio,
    ]
  );

  const detailData: DeckDetailData | null = useMemo(() => {
    if (!expandedCardId) return null;

    if (expandedCardId === "today") {
      const checklist: DetailChecklistRow[] = todayEntries.map((e) => ({
        id: e.item.id,
        section: e.section,
        text: e.item.text,
        done: e.item.done,
        estMinutes: e.item.estMinutes,
        tag: e.sectionLabel,
      }));
      const learnResources =
        sprint.skillTask.resources && sprint.skillTask.resources.length > 0
          ? sprint.skillTask.resources
          : [{ label: "Starter guide", url: sprint.skillTask.resourceUrl }];

      return {
        id: "today",
        badgeLabel: "Today",
        badgeTone: "periwinkle",
        headerBg: "bg-periwinkle-soft",
        title: "Today's tasks",
        objective:
          "Finish today's focused steps to move your weekly build forward and keep your streak alive.",
        checklist,
        whatYouLearn:
          sprint.skillTask.objectives?.slice(0, 3) ?? [
            sprint.skillTask.why,
          ],
        estimatedTime: `~${todayMinutes} min today`,
        resources: learnResources,
        isCompleted:
          checklist.length > 0 && checklist.every((item) => item.done),
      };
    }

    if (expandedCardId === "week") {
      const learnResources =
        sprint.skillTask.resources && sprint.skillTask.resources.length > 0
          ? sprint.skillTask.resources
          : [{ label: "Starter guide", url: sprint.skillTask.resourceUrl }];

      return {
        id: "week",
        badgeLabel: `Week ${sprint.weekNumber}`,
        badgeTone: "teal",
        headerBg: "bg-teal-soft",
        title: sprint.focusTheme || "This week's tasks",
        objective: `${sprint.skillTask.why} Build: ${sprint.projectMilestone.deliverable}`,
        checklist: weekChecklistAll,
        whatYouLearn: [
          ...(sprint.skillTask.objectives ?? []),
          ...(sprint.projectMilestone.acceptanceCriteria ?? []),
        ].slice(0, 5),
        estimatedTime: `~${sprint.hoursBudget} hrs this week`,
        resources: learnResources,
        isCompleted:
          weekChecklistAll.length > 0 &&
          weekChecklistAll.every((item) => item.done),
        verifyAction: {
          label: projectVerified ? "Project verified" : "Show your work",
          verified: projectVerified,
          onClick: () => {
            setExpandedCardId(null);
            onOpenVerify(skillVerified ? "project" : "skill");
          },
        },
      };
    }

    const oppChecklist: DetailChecklistRow[] = hackChecklist.map((item) => ({
      id: item.id,
      section: "hackathon",
      text: item.text,
      done: item.done,
      estMinutes: item.estMinutes,
    }));

    return {
      id: "opportunity",
      badgeLabel: sprint.matchedOpportunity.platform,
      badgeTone: "aqua",
      headerBg: "bg-aqua-soft",
      title: sprint.matchedOpportunity.title,
      objective: formatWhyForYou(
        sprint.matchedOpportunity.fitReason,
        profile,
        "hackathon"
      ),
      checklist: oppChecklist,
      whatYouLearn: [
        sprint.matchedOpportunity.whatToPrepare ||
          "Scope a clean weekend prototype that fits your current level.",
        sprint.matchedOpportunity.whoFor ||
          "Practice shipping and pitching alongside peers.",
      ],
      estimatedTime: formatDeadlineLabel(sprint.matchedOpportunity.deadline),
      resources: [
        {
          label: "Open opportunity page",
          url: sprint.matchedOpportunity.url,
        },
      ],
      isCompleted:
        oppChecklist.length > 0 && oppChecklist.every((item) => item.done),
      secondaryAction: {
        label: "Find teammates",
        onClick: () => {
          setExpandedCardId(null);
          setTeammatePitchOpen(true);
        },
      },
    };
  }, [
    expandedCardId,
    hackChecklist,
    onOpenVerify,
    profile,
    projectVerified,
    skillVerified,
    sprint,
    todayEntries,
    todayMinutes,
    weekChecklistAll,
  ]);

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

  const nextAction =
    todayTotalCount > 0 && todayDoneCount < todayTotalCount
      ? {
          label: "Open today's tasks",
          run: () => setExpandedCardId("today"),
        }
      : !skillVerified
        ? {
            label: "Show Learn work",
            run: () => onOpenVerify("skill"),
          }
        : !projectVerified
          ? {
              label: "Show Project work",
              run: () => onOpenVerify("project"),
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
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Indicator
                kind="progress"
                tone="periwinkle"
                label={`Week ${sprint.weekNumber}`}
                value={`${sprint.hoursBudget} hrs`}
                size="sm"
              />
              <Indicator
                kind="streak"
                tone={currentStreak > 0 ? "aqua" : "slate-soft"}
                label="Streak"
                value={`${currentStreak}d · Best ${bestStreak}d`}
                showDot
                size="sm"
              />
            </div>
            <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.12] tracking-[-0.02em]">
              Your plan for this week
            </h1>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setReplanOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle-soft"
            >
              Make it lighter
            </button>
          </div>
        </div>

        {streakCelebrationVisible && (
          <div
            role="status"
            className="rounded-3xl bg-deep-green-soft p-5 flex flex-wrap items-center justify-between gap-3 verify-pop"
          >
            <div className="flex flex-wrap items-center gap-3">
              <Indicator
                kind="streak"
                tone="deep-green"
                label={`${currentStreak}-day streak`}
                size="sm"
              />
              <p className="text-[16px] font-semibold text-text-primary">
                Today&apos;s tasks complete. Consistency builds momentum.
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissStreakCelebration}
              aria-label="Dismiss streak confirmation"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-primary hover:bg-periwinkle-soft shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {replanError && (
          <div
            role="alert"
            className="rounded-3xl bg-urgent-bg p-5 space-y-3 text-[17px] text-urgent-ink"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <p>{replanError}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRetryReplan}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-bg-surface text-urgent-ink"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={onDismissReplanError}
                className="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-urgent-ink underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {pinnedNeedsRealign && (
          <div className="rounded-3xl bg-periwinkle p-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[17px] font-semibold text-text-primary">
              You pinned a new opportunity. Update your project to match?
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
              className="min-h-[44px] px-5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
            >
              {isBusy ? "Updating" : "Update project"}
            </button>
          </div>
        )}

        {planChangeSummary && (
          <section
            aria-label="What changed"
            className="rounded-3xl bg-bg-surface p-6 space-y-4 verify-pop"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Badge tone="teal-soft" size="sm">
                  What changed
                </Badge>
                <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
                  {planChangeSummary.heading}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPlanChangeSummary(null)}
                aria-label="Dismiss what changed"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-soft flex items-center justify-center text-text-secondary hover:bg-periwinkle-soft shrink-0"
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
                    sprint.skillTask.diffReason || "Kept to fit your week.",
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
                  kind: "Opportunity",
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
                    { "--stagger-delay": `${idx * 40}ms` } as React.CSSProperties
                  }
                  className="diff-stagger-item rounded-2xl bg-slate-soft p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-text-primary">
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
                  `My Skillo Week ${sprint.weekNumber} plan:\n• Learn: ${sprint.skillTask.title}\n• Project: ${sprint.projectMilestone.title}\n• Opportunity: ${sprint.matchedOpportunity.title}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-periwinkle-soft text-text-primary hover:bg-periwinkle inline-flex items-center gap-2"
              >
                <Share2 className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left 8 cols: Fan Deck stage */}
          <div className="lg:col-span-8 rounded-3xl bg-bg-surface px-4 py-8 sm:p-10 flex flex-col items-center gap-5 overflow-hidden">
            <FanDeckCard
              cards={deckCards}
              label="Today, this week, and matched opportunity deck"
              layoutIdPrefix="skillo-deck"
              activeExpandedId={expandedCardId}
              onOpenCard={(id) => setExpandedCardId(id as DeckCardId)}
            />
            <p className="text-sm font-medium text-text-muted text-center">
              Click a card beneath to bring it forward. Click the top card to open details.
            </p>

            {/* Mobile Quick Practice */}
            <div className="lg:hidden w-full rounded-2xl bg-periwinkle-soft p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-[16px] font-bold text-text-primary">
                  Have 5 minutes?
                </p>
                <p className="text-sm text-text-secondary">
                  Quick 4-question practice round.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenPhonePractice}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green shrink-0"
              >
                Start quiz
              </button>
            </div>
          </div>

          {/* Right 4 cols: Summary & actions */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="rounded-3xl bg-bg-surface p-6 space-y-5">
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-text-muted">
                  Week progress
                </p>
                <p className="text-3xl font-bold text-text-primary tabular-nums">
                  {weekDoneCount} of 3 done
                </p>
                <div className="h-2.5 w-full rounded-full bg-periwinkle-soft overflow-hidden">
                  <div
                    className="h-full w-full rounded-full bg-teal origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)]"
                    style={{ transform: `scaleX(${weekDoneCount / 3})` }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <p className="text-sm font-semibold text-text-muted">
                  Next action
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={nextAction.run}
                  className="btn-primary-hover w-full min-h-[48px] px-5 py-3 rounded-2xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center"
                >
                  {nextAction.label}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setReplanOpen(true)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary"
                >
                  Make it lighter
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/opportunities")}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-aqua-soft text-text-primary hover:bg-aqua"
                >
                  Explore opportunities
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-bg-surface p-6 space-y-3">
              <p className="text-sm font-semibold text-text-muted">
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
                className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-periwinkle text-text-primary hover:bg-teal hover:text-white transition-colors duration-[var(--duration-fast)]"
              >
                Start 5-minute quiz
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Expandable Detail Window */}
      <AnimatePresence>
        {detailData && (
          <DeckDetailModal
            key={detailData.id}
            data={detailData}
            layoutIdPrefix="skillo-deck"
            onClose={() => setExpandedCardId(null)}
            onToggleItem={(section, itemId) =>
              onToggleChecklist?.(section, itemId)
            }
            onComplete={() => {
              const unticked = detailData.checklist
                .filter((c) => !c.done)
                .map((c) => ({ section: c.section, itemId: c.id }));
              if (unticked.length > 0) {
                onCompleteCardItems?.(unticked);
              }
              setExpandedCardId(null);
            }}
          />
        )}
      </AnimatePresence>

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
            <div className="modal-enter w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden">
              <div className="px-6 py-4 bg-periwinkle-soft flex items-center justify-between gap-3">
                <h2
                  id="replan-title"
                  className="text-[length:var(--text-h2)] font-bold text-text-primary"
                >
                  Change my plan
                </h2>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setReplanOpen(false)}
                  aria-label="Close"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-secondary hover:bg-periwinkle"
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
                      className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-soft text-left text-[17px] font-medium text-text-primary hover:bg-periwinkle flex items-center justify-between gap-2"
                    >
                      <span>{item}</span>
                      {isBusy && activeConstraintText === item && (
                        <Loader2 className="w-4 h-4 spinner-fast text-teal shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void triggerReplan(customConstraint, "constraint");
                  }}
                  className="space-y-3 pt-2"
                >
                  <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-text-primary">
                      Or tell us in your own words
                    </span>
                    <input
                      type="text"
                      value={customConstraint}
                      disabled={isBusy}
                      onChange={(e) => setCustomConstraint(e.target.value)}
                      placeholder="e.g. Only free on Sunday"
                      className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-[17px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={isBusy || !customConstraint.trim()}
                    className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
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
    </MotionConfig>
  );
}
