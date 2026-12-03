import {
  addDaysToLocalKey,
  getTasksForDate,
  toLocalDateKey,
  type ScheduledTaskEntry,
} from "@/lib/schedule";
import type { PlanChecklistItem, WeeklySprint } from "@/lib/types";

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
  const todayTasks = getTasksForDate(sprint, todayKey);
  const unfinishedToday = todayTasks.filter((t) => !t.item.done);
  const beforeMinutes = unfinishedToday.reduce(
    (sum, t) => sum + (t.item.estMinutes ?? 20),
    0
  );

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

  const afterUnfinished = getTasksForDate(nextSprint, todayKey).filter(
    (t) => !t.item.done
  );
  const afterMinutes = afterUnfinished.reduce(
    (sum, t) => sum + (t.item.estMinutes ?? 20),
    0
  );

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
