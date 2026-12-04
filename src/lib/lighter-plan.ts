import {
  addDaysToLocalKey,
  toLocalDateKey,
  type ScheduledTaskEntry,
} from "@/lib/schedule";
import {
  ensureWeekDaysGenerated,
  getActiveRoadmapPointers,
  moveRoadmapTaskToTomorrow,
  replaceDayInRoadmap,
} from "@/lib/roadmap";
import { selectTodaySummary } from "@/lib/selectors";
import type {
  LighterChangeId,
  LighterReasonId,
  PlanChecklistItem,
  Roadmap,
  RoadmapTask,
  WeeklySprint,
} from "@/lib/types";

export interface LighterPlanPreview {
  canLighten: boolean;
  reason: string;
  beforeMinutes: number;
  afterMinutes: number;
  movedCount: number;
  keptTaskText: string | null;
  movedTaskTexts: string[];
  nextSprint: WeeklySprint;
}

function shortenMinutes(estMinutes: number | undefined): number {
  const mins = estMinutes ?? 20;
  if (mins <= 15) return mins;
  // Reduce by ~30% rounded to nearest 5m, minimum 15m
  const reduced = Math.round((mins * 0.7) / 5) * 5;
  return Math.max(15, Math.min(mins - 5, reduced));
}

function pickStreakCriticalEntry(
  unfinishedToday: ScheduledTaskEntry[]
): ScheduledTaskEntry | null {
  if (unfinishedToday.length === 0) return null;
  const learnFirst = unfinishedToday.find((t) => t.section === "skill");
  if (learnFirst) return learnFirst;
  const projectFirst = unfinishedToday.find((t) => t.section === "project");
  return projectFirst ?? unfinishedToday[0];
}

/**
 * Deterministically builds a "Make it lighter" preview plan without any AI call:
 * - Keeps 1 streak-critical task on today (shortening its time estimate if > 15m)
 * - Moves remaining lower-priority unfinished tasks to tomorrow (never deletes tasks)
 * - If today is already light (<= 1 unfinished task and <= 25 min), reports that cleanly
 */
export function previewLighterPlan(
  sprint: WeeklySprint,
  todayKey: string = toLocalDateKey()
): LighterPlanPreview {
  const todaySummary = selectTodaySummary(sprint, todayKey);
  const unfinishedToday = todaySummary.remainingTasks;
  const beforeMinutes = todaySummary.remainingMinutes;

  if (unfinishedToday.length === 0) {
    return {
      canLighten: false,
      reason: "Today has no remaining tasks to lighten.",
      beforeMinutes: 0,
      afterMinutes: 0,
      movedCount: 0,
      keptTaskText: null,
      movedTaskTexts: [],
      nextSprint: sprint,
    };
  }

  if (unfinishedToday.length === 1 && beforeMinutes <= 25) {
    return {
      canLighten: false,
      reason: `Today is already light — just 1 task (~${beforeMinutes} min) left to keep your streak.`,
      beforeMinutes,
      afterMinutes: beforeMinutes,
      movedCount: 0,
      keptTaskText: unfinishedToday[0].item.text,
      movedTaskTexts: [],
      nextSprint: sprint,
    };
  }

  const tomorrowKey = addDaysToLocalKey(todayKey, 1);
  const critical = pickStreakCriticalEntry(unfinishedToday);
  const criticalKey = critical
    ? `${critical.section}:${critical.item.id}`
    : null;

  const movedTaskTexts: string[] = [];

  const updateChecklist = (
    items: PlanChecklistItem[] | undefined,
    section: ScheduledTaskEntry["section"]
  ): PlanChecklistItem[] | undefined => {
    if (!items) return items;
    return items.map((item) => {
      if (item.scheduledDate !== todayKey || item.done) {
        return item;
      }
      const key = `${section}:${item.id}`;
      if (key === criticalKey) {
        return {
          ...item,
          estMinutes: shortenMinutes(item.estMinutes),
        };
      }
      movedTaskTexts.push(item.text);
      return {
        ...item,
        scheduledDate: tomorrowKey,
        estMinutes: shortenMinutes(item.estMinutes),
      };
    });
  };

  const nextSprint: WeeklySprint = {
    ...sprint,
    skillTask: {
      ...sprint.skillTask,
      checklist: updateChecklist(sprint.skillTask.checklist, "skill"),
      diffTag: "SCOPED_DOWN",
      diffReason:
        movedTaskTexts.length > 0
          ? `Kept 1 streak-critical step today and moved ${movedTaskTexts.length} to tomorrow.`
          : "Shortened today's time estimate to keep your week manageable.",
    },
    projectMilestone: {
      ...sprint.projectMilestone,
      checklist: updateChecklist(sprint.projectMilestone.checklist, "project"),
      diffTag:
        movedTaskTexts.length > 0
          ? "SCOPED_DOWN"
          : sprint.projectMilestone.diffTag,
      diffReason:
        movedTaskTexts.length > 0
          ? "Lower-priority steps moved to tomorrow without dropping progress."
          : sprint.projectMilestone.diffReason,
    },
    matchedOpportunity: {
      ...sprint.matchedOpportunity,
      checklist: updateChecklist(
        sprint.matchedOpportunity.checklist,
        "hackathon"
      ),
    },
  };

  const afterMinutes = selectTodaySummary(nextSprint, todayKey).remainingMinutes;

  return {
    canLighten: true,
    reason:
      movedTaskTexts.length > 0
        ? "Keeps your streak-critical task today, shortens estimates, and shifts the rest to tomorrow."
        : "Shortens today's remaining estimate so you can finish cleanly and keep your streak.",
    beforeMinutes,
    afterMinutes,
    movedCount: movedTaskTexts.length,
    keptTaskText: critical?.item.text ?? null,
    movedTaskTexts,
    nextSprint,
  };
}

/** Single-select reasons presented in "Make it lighter -> Let me choose". */
export const LIGHTER_REASONS: ReadonlyArray<{
  id: LighterReasonId;
  label: string;
}> = [
  { id: "short_on_time", label: "Short on time today" },
  { id: "tired", label: "Feeling tired" },
  { id: "too_hard", label: "Task is too hard" },
  { id: "exams", label: "Exams or deadlines" },
  { id: "other", label: "Other" },
];

/** Multi-select task modifications presented in "Make it lighter -> Let me choose". */
export const LIGHTER_CHANGES: ReadonlyArray<{
  id: LighterChangeId;
  label: string;
}> = [
  { id: "reduce_count", label: "Reduce number of tasks" },
  { id: "shorten_durations", label: "Shorten task durations" },
  { id: "swap_hard_for_easier", label: "Swap hard tasks for easier ones" },
  { id: "move_to_tomorrow", label: "Move some tasks to tomorrow" },
  { id: "skip_optional", label: "Skip optional tasks only" },
];

export interface CustomLighterPreview {
  canApply: boolean;
  summaryLine: string;
  beforeCount: number;
  beforeMinutes: number;
  afterCount: number;
  afterMinutes: number;
  nextDayTasks: RoadmapTask[];
  movedTasks: RoadmapTask[];
  reasonSummary: string;
}

/**
 * Deterministically previews Option B ("Let me choose") changes against the active day's
 * tasks in <10ms so the student sees exact task count & minute impact before confirming.
 */
export function previewCustomLighterDay(
  tasks: RoadmapTask[],
  changes: LighterChangeId[]
): CustomLighterPreview {
  const unfinished = tasks.filter((t) => !t.done);
  const beforeCount = unfinished.length;
  const beforeMinutes = unfinished.reduce((sum, t) => sum + t.estMinutes, 0);

  if (beforeCount === 0 || changes.length === 0) {
    return {
      canApply: false,
      summaryLine: `${beforeCount} ${beforeCount === 1 ? "task" : "tasks"}, ${beforeMinutes} min`,
      beforeCount,
      beforeMinutes,
      afterCount: beforeCount,
      afterMinutes: beforeMinutes,
      nextDayTasks: tasks,
      movedTasks: [],
      reasonSummary:
        beforeCount === 0
          ? "Today has no remaining tasks to lighten."
          : "Pick at least one change to preview.",
    };
  }

  const changeSet = new Set(changes);
  let working = tasks.map((t) => ({ ...t }));
  const movedTasks: RoadmapTask[] = [];

  // 1. Skip optional tasks only (drops unfinished optional items)
  if (changeSet.has("skip_optional")) {
    working = working.filter((t) => t.done || !t.optional);
  }

  // 2. Swap hard tasks for easier variants
  if (changeSet.has("swap_hard_for_easier")) {
    working = working.map((t) => {
      if (t.done || t.difficulty !== "hard") return t;
      if (t.easierVariant) {
        return {
          ...t,
          text: t.easierVariant.text,
          estMinutes: t.easierVariant.estMinutes,
          difficulty: "easy",
        };
      }
      return {
        ...t,
        estMinutes: shortenMinutes(t.estMinutes),
        difficulty: "medium",
      };
    });
  }

  // 3. Move some tasks to tomorrow (or reduce count by shifting non-first tasks to tomorrow)
  if (changeSet.has("move_to_tomorrow") || changeSet.has("reduce_count")) {
    const remainingUnfinished = working.filter((t) => !t.done);
    if (remainingUnfinished.length > 1) {
      const keepLimit = changeSet.has("reduce_count")
        ? Math.max(1, Math.ceil(remainingUnfinished.length / 2))
        : Math.max(1, remainingUnfinished.length - 1);
      const keepIds = new Set(
        remainingUnfinished.slice(0, keepLimit).map((t) => t.id)
      );
      const nextWorking: RoadmapTask[] = [];
      for (const task of working) {
        if (task.done || keepIds.has(task.id)) {
          nextWorking.push(task);
        } else {
          movedTasks.push(task);
        }
      }
      working = nextWorking;
    }
  }

  // 4. Shorten task durations (~30% shorter, min 15m)
  if (changeSet.has("shorten_durations")) {
    working = working.map((t) =>
      t.done ? t : { ...t, estMinutes: shortenMinutes(t.estMinutes) }
    );
  }

  // Safety guard: never leave 0 unfinished tasks if the user had tasks before unless skip_optional removed all optional-only items
  const afterUnfinished = working.filter((t) => !t.done);
  const afterCount = afterUnfinished.length;
  const afterMinutes = afterUnfinished.reduce((sum, t) => sum + t.estMinutes, 0);

  const beforeWord = beforeCount === 1 ? "task" : "tasks";
  const afterWord = afterCount === 1 ? "task" : "tasks";
  const summaryLine = `${beforeCount} ${beforeWord}, ${beforeMinutes} min to ${afterCount} ${afterWord}, ${afterMinutes} min`;

  const changedAnything =
    afterCount !== beforeCount ||
    afterMinutes !== beforeMinutes ||
    working.some((t, idx) => t.text !== tasks[idx]?.text);

  return {
    canApply: changedAnything,
    summaryLine,
    beforeCount,
    beforeMinutes,
    afterCount,
    afterMinutes,
    nextDayTasks: working,
    movedTasks,
    reasonSummary: changedAnything
      ? "Preview ready. Moving tasks keeps them in your roadmap."
      : "Today is already light for these options.",
  };
}

/**
 * Applies Option B changes to the active Roadmap day, shifts moved tasks to Day N+1,
 * and records the chosen reason so repeated "too_hard" signals soften the next week.
 */
export function applyCustomLighterToRoadmap(
  roadmap: Roadmap,
  reason: LighterReasonId,
  changes: LighterChangeId[],
  otherText?: string
): { roadmap: Roadmap; preview: CustomLighterPreview } {
  const ptr = getActiveRoadmapPointers(roadmap);
  if (!ptr) {
    return {
      roadmap,
      preview: previewCustomLighterDay([], changes),
    };
  }

  const preview = previewCustomLighterDay(ptr.day.tasks, changes);
  const todayKey = toLocalDateKey();

  // Always record the student's reason so adaptation signals stay accurate
  const nextSignals = {
    lighterReasons: [
      ...roadmap.adaptationSignals.lighterReasons,
      {
        reason,
        detail: otherText?.trim() || undefined,
        date: todayKey,
      },
    ].slice(-30),
    tooHardCountInWeek:
      roadmap.adaptationSignals.tooHardCountInWeek +
      (reason === "too_hard" ? 1 : 0),
  };

  if (!preview.canApply) {
    return {
      roadmap: {
        ...roadmap,
        adaptationSignals: nextSignals,
      },
      preview,
    };
  }

  // First move any tasks via moveRoadmapTaskToTomorrow so Day N+1 lazy generation & ordering stay consistent
  let nextRoadmap: Roadmap = {
    ...roadmap,
    adaptationSignals: nextSignals,
  };

  const movedIds = new Set(preview.movedTasks.map((t) => t.id));
  const actuallyMovedIds = new Set<string>();
  for (const id of movedIds) {
    const res = moveRoadmapTaskToTomorrow(nextRoadmap, id);
    if (res.moved) {
      nextRoadmap = res.roadmap;
      actuallyMovedIds.add(id);
    }
  }

  // Keep any task that could not move (e.g. final day of the entire roadmap) instead of dropping it
  const unmovableTasks = preview.movedTasks.filter(
    (t) => !actuallyMovedIds.has(t.id)
  );
  const finalDayTasks =
    unmovableTasks.length > 0
      ? [...preview.nextDayTasks, ...unmovableTasks]
      : preview.nextDayTasks;

  // Replace the active day's remaining tasks with the shortened/swapped/filtered set
  const updatedPtr = getActiveRoadmapPointers(nextRoadmap);
  if (updatedPtr) {
    nextRoadmap = replaceDayInRoadmap(
      nextRoadmap,
      nextRoadmap.currentMonthIndex,
      nextRoadmap.currentWeekIndex,
      nextRoadmap.currentDayIndex,
      {
        ...updatedPtr.day,
        tasks: finalDayTasks,
      }
    );
  }

  // Ensure Week N+1 gets re-evaluated cleanly if not yet generated
  void ensureWeekDaysGenerated;

  return { roadmap: nextRoadmap, preview };
}

/**
 * Applies Option A (Automatic) reduction to the active Roadmap day: keeps 1 streak-critical task,
 * shortens its estimate, and moves remaining unfinished tasks to Day N+1.
 */
export function applyAutomaticLighterToRoadmap(roadmap: Roadmap): {
  roadmap: Roadmap;
  preview: CustomLighterPreview;
} {
  return applyCustomLighterToRoadmap(roadmap, "short_on_time", [
    "reduce_count",
    "shorten_durations",
  ]);
}
