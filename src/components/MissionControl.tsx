"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { AlertCircle, ArrowRight, Check, Share2, X } from "lucide-react";
import type {
  DeckDetailData,
  DetailChecklistRow,
} from "@/components/DeckDetailModal";

const DeckDetailModal = dynamic(
  () => import("@/components/DeckDetailModal").then((m) => m.DeckDetailModal),
  { ssr: false }
);
import { Badge, DiffBadge } from "@/components/ui/badge";
import { FanDeckCard, type DeckCard } from "@/components/ui/fan-deck-card";
import { Indicator } from "@/components/ui/indicator";
import { AppModal } from "@/components/ui/modal";
import { buildTeammatePitch, formatDeadlineLabel, formatWhyForYou } from "@/lib/copy";
import { previewLighterPlan } from "@/lib/lighter-plan";
import {
  getPhonePracticeSession,
  type PhonePracticeResult,
} from "@/lib/phone-practice";

const PhonePracticeModal = dynamic(
  () => import("@/components/PhonePracticeModal").then((m) => m.PhonePracticeModal),
  { ssr: false }
);

const TeammatePitchModal = dynamic(
  () => import("@/components/TeammatePitchModal").then((m) => m.TeammatePitchModal),
  { ssr: false }
);
import { toLocalDateKey } from "@/lib/schedule";
import { selectTodaySummary } from "@/lib/selectors";
import type {
  QuizAttempt,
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
  onMoveTaskToTomorrow?: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  onApplyLighterPlan?: (nextSprint: WeeklySprint) => void;
  onQuizComplete?: (attempt: QuizAttempt) => void;
  onStartOwnPlan?: () => void;
}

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
  onMoveTaskToTomorrow,
  onApplyLighterPlan,
  onQuizComplete,
  onStartOwnPlan,
}: MissionControlProps) {
  const router = useRouter();
  const [expandedCardId, setExpandedCardId] = useState<DeckCardId | null>(null);
  const [lighterOpen, setLighterOpen] = useState(false);
  const [phonePractice, setPhonePractice] = useState<
    PhonePracticeResult[] | null
  >(null);
  const [phoneExcludeIds, setPhoneExcludeIds] = useState<string[]>([]);
  const [teammatePitchOpen, setTeammatePitchOpen] = useState(false);
  const [planChangeSummary, setPlanChangeSummary] = useState<{
    heading: string;
    key: number;
  } | null>(null);

  const todayKey = toLocalDateKey();
  const lighterPreview = useMemo(
    () => (lighterOpen ? previewLighterPlan(sprint, todayKey) : null),
    [lighterOpen, sprint, todayKey]
  );
  const todaySummary = useMemo(
    () => selectTodaySummary(sprint, todayKey),
    [sprint, todayKey]
  );
  const todayEntries = todaySummary.tasks;

  const learnChecklist = useMemo(
    () => sprint.skillTask.checklist ?? [],
    [sprint.skillTask.checklist]
  );
  const projChecklist = useMemo(
    () => sprint.projectMilestone.checklist ?? [],
    [sprint.projectMilestone.checklist]
  );
  const hackChecklist = useMemo(
    () => sprint.matchedOpportunity.checklist ?? [],
    [sprint.matchedOpportunity.checklist]
  );

  const todayDoneCount = todaySummary.completedCount;
  const todayTotalCount = todaySummary.totalCount;
  const todayRatio = todaySummary.ratio;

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

  const todayMinutes = todaySummary.totalMinutes;
  const firstUnfinishedToday = todaySummary.firstUnfinished;
  const nextTaskTarget = todaySummary.nextTaskTarget;

  const deckCards: DeckCard[] = useMemo(
    () => [
      {
        id: "today",
        title: "Today's tasks",
        meta:
          todayTotalCount > 0
            ? `${todayDoneCount} of ${todayTotalCount} done · ~${todayMinutes}m`
            : "All caught up today",
        blurb: firstUnfinishedToday
          ? todaySummary.remainingCount > 1
            ? `${firstUnfinishedToday.item.text} (+${todaySummary.remainingCount - 1} more)`
            : firstUnfinishedToday.item.text
          : todayTotalCount > 0
            ? `All ${todayTotalCount} tasks for today are done.`
            : "Review this week's roadmap or try a 5-minute practice round.",
        tint: "var(--color-periwinkle)",
        ink: "var(--color-text-primary)",
        quickAction:
          firstUnfinishedToday && onMoveTaskToTomorrow
            ? {
                label: "Move to tomorrow",
                onClick: () =>
                  onMoveTaskToTomorrow(
                    firstUnfinishedToday.section,
                    firstUnfinishedToday.item.id
                  ),
              }
            : undefined,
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
      firstUnfinishedToday,
      onMoveTaskToTomorrow,
      profile,
      sprint,
      todayDoneCount,
      todayMinutes,
      todayRatio,
      todaySummary.remainingCount,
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
        canMoveToTomorrow: true,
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
    try {
      await onReplan(constraint, mode);
      setPlanChangeSummary({
        heading:
          mode === "week2"
            ? `Week ${sprint.weekNumber + 1} is ready`
            : "Your plan is updated",
        key: Date.now(),
      });
    } finally {
      // handled in parent
    }
  }

  const verifyOrNextWeek = !skillVerified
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
    <>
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
            <p className="text-sm text-text-secondary max-w-[60ch]">
              <span className="font-semibold text-text-primary">Why this plan:</span>{" "}
              {formatWhyForYou(sprint.skillTask.why, profile, "learn")}
            </p>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setLighterOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle-soft"
            >
              Make it lighter
            </button>
          </div>
        </div>

        {profile.id === "aarav-demo-01" && (
          <div className="rounded-2xl bg-periwinkle-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="periwinkle" size="sm">
                Sample plan
              </Badge>
              <p className="text-sm text-text-secondary">
                Level {profile.level ?? 2} chosen from a 4-question skill check (2/4) and Python repo check.
              </p>
            </div>
            {onStartOwnPlan && (
              <button
                type="button"
                onClick={onStartOwnPlan}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green shrink-0"
              >
                Use my own details
              </button>
            )}
          </div>
        )}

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

            {/* Primary CTA on mobile: Start next task / All done for today */}
            <div className="lg:hidden w-full">
              {nextTaskTarget ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setExpandedCardId(nextTaskTarget.cardId)}
                  className="btn-primary-hover w-full min-h-[52px] px-6 py-3 rounded-2xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
                >
                  <span>Start next task</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                </button>
              ) : (
                <div
                  role="status"
                  className="w-full min-h-[52px] px-6 py-3 rounded-2xl text-[17px] font-semibold bg-deep-green-soft text-text-primary inline-flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4 text-deep-green" strokeWidth={2.25} aria-hidden="true" />
                  <span>All done for today</span>
                </div>
              )}
            </div>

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
                {nextTaskTarget ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setExpandedCardId(nextTaskTarget.cardId)}
                    className="btn-primary-hover w-full min-h-[52px] px-5 py-3 rounded-2xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
                  >
                    <span>Start next task</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div
                      role="status"
                      className="w-full min-h-[52px] px-5 py-3 rounded-2xl text-[17px] font-semibold bg-deep-green-soft text-text-primary inline-flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4 text-deep-green" strokeWidth={2.25} aria-hidden="true" />
                      <span>All done for today</span>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={verifyOrNextWeek.run}
                      className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-periwinkle-soft text-text-primary hover:bg-periwinkle"
                    >
                      {verifyOrNextWeek.label}
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setLighterOpen(true)}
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
            onMoveToTomorrow={onMoveTaskToTomorrow}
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

      {/* Make It Lighter Deterministic Preview Modal */}
      <AnimatePresence>
        {lighterOpen && lighterPreview && (
          <AppModal
            title="Make today lighter"
            headerTone="periwinkle-soft"
            size="md"
            headerMeta={
              <Badge tone="teal-soft" size="sm">
                Preview plan
              </Badge>
            }
            onClose={() => setLighterOpen(false)}
            footer={
              lighterPreview.canLighten ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLighterOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyLighterPlan?.(lighterPreview.nextSprint);
                      setLighterOpen(false);
                      setPlanChangeSummary({
                        heading: "Today's plan is lighter",
                        key: Date.now(),
                      });
                    }}
                    className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                    <span>Apply</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setLighterOpen(false)}
                  className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
                >
                  Close
                </button>
              )
            }
          >
            <p className="text-[17px] text-text-secondary leading-relaxed">
              {lighterPreview.reason}
            </p>

            {lighterPreview.canLighten && (
              <div className="space-y-4">
                {/* Before / After comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-teal-soft p-4 space-y-1">
                    <p className="text-xs font-semibold text-text-muted">
                      Today&apos;s load
                    </p>
                    <p className="font-[family-name:var(--font-display-stack)] text-xl font-bold text-text-primary tabular-nums inline-flex items-center gap-2">
                      <span>{lighterPreview.beforeMinutes} min</span>
                      <ArrowRight className="w-4 h-4 text-teal" aria-hidden="true" />
                      <span>{lighterPreview.afterMinutes} min</span>
                    </p>
                  </div>

                  <div className="rounded-2xl bg-periwinkle-soft p-4 space-y-1">
                    <p className="text-xs font-semibold text-text-muted">
                      Shifted to tomorrow
                    </p>
                    <p className="font-[family-name:var(--font-display-stack)] text-xl font-bold text-text-primary tabular-nums">
                      {lighterPreview.movedCount}{" "}
                      {lighterPreview.movedCount === 1 ? "task" : "tasks"}
                    </p>
                  </div>
                </div>

                {lighterPreview.keptTaskText && (
                  <div className="rounded-2xl bg-deep-green-soft p-4 space-y-1">
                    <p className="text-xs font-bold text-deep-green">
                      Kept today (protects your streak)
                    </p>
                    <p className="text-[16px] font-semibold text-text-primary">
                      {lighterPreview.keptTaskText}
                    </p>
                  </div>
                )}

                {lighterPreview.movedTaskTexts.length > 0 && (
                  <div className="rounded-2xl bg-slate-soft p-4 space-y-2">
                    <p className="text-xs font-bold text-text-muted">
                      Moving to tomorrow (kept in your plan)
                    </p>
                    <ul className="space-y-1.5 text-sm font-medium text-text-secondary">
                      {lighterPreview.movedTaskTexts.map((txt) => (
                        <li key={txt}>{txt}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </AppModal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phonePractice && (
          <PhonePracticeModal
            questions={phonePractice}
            stream={profile.stream ?? "not-sure"}
            level={profile.level ?? 1}
            onCorrectAnswer={handlePhonePracticeCorrect}
            onQuizComplete={onQuizComplete}
            onPracticeAgain={handleOpenPhonePractice}
            onClose={() => setPhonePractice(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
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
      </AnimatePresence>
    </>
  );
}
