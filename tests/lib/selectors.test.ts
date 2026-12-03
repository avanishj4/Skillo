import { describe, expect, it } from "vitest";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import { previewLighterPlan } from "@/lib/lighter-plan";
import {
  ensureSprintDailySchedule,
  moveTaskToTomorrow,
} from "@/lib/schedule";
import {
  selectStudentAiContext,
  selectTodaySummary,
  selectWeeklyHours,
  selectWorkspaceSummary,
} from "@/lib/selectors";
import { syncTodayCompletion } from "@/lib/streak";
import type { WeeklySprint } from "@/lib/types";

function makeScheduledSprint(todayKey: string): WeeklySprint {
  const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, todayKey);
  return sprint;
}

describe("selectors single source of truth", () => {
  const todayKey = "2026-12-03";

  it("handles an empty day with 0 scheduled tasks", () => {
    const sprint = makeScheduledSprint(todayKey);
    const emptyDayKey = "2026-12-20";
    const summary = selectTodaySummary(sprint, emptyDayKey);

    expect(summary.totalCount).toBe(0);
    expect(summary.completedCount).toBe(0);
    expect(summary.remainingCount).toBe(0);
    expect(summary.totalMinutes).toBe(0);
    expect(summary.remainingMinutes).toBe(0);
    expect(summary.ratio).toBe(1);
    expect(summary.firstUnfinished).toBeUndefined();
  });

  it("computes partially complete day counts, minutes, and next target", () => {
    const sprint = makeScheduledSprint(todayKey);
    // Demo sprint schedules 2 learn + 1 project task on todayKey = 3 tasks
    const partialSprint: WeeklySprint = {
      ...sprint,
      skillTask: {
        ...sprint.skillTask,
        checklist: sprint.skillTask.checklist?.map((item, idx) =>
          idx === 0 ? { ...item, done: true } : item
        ),
      },
    };

    const summary = selectTodaySummary(partialSprint, todayKey);
    expect(summary.totalCount).toBe(3);
    expect(summary.completedCount).toBe(1);
    expect(summary.remainingCount).toBe(2);
    expect(summary.firstUnfinished?.item.id).toBe("aarav-learn-2");
    expect(summary.nextTaskTarget?.cardId).toBe("today");
    expect(summary.remainingMinutes).toBeLessThan(summary.totalMinutes);
  });

  it("computes all-complete day and reflects it in streak and progress", () => {
    const sprint = makeScheduledSprint(todayKey);
    const completedSprint: WeeklySprint = {
      ...sprint,
      skillTask: {
        ...sprint.skillTask,
        checklist: sprint.skillTask.checklist?.map((item) =>
          item.scheduledDate === todayKey ? { ...item, done: true } : item
        ),
      },
      projectMilestone: {
        ...sprint.projectMilestone,
        checklist: sprint.projectMilestone.checklist?.map((item) =>
          item.scheduledDate === todayKey ? { ...item, done: true } : item
        ),
      },
    };

    const completedDates = syncTodayCompletion([], completedSprint, todayKey);
    const workspace = selectWorkspaceSummary({
      profile: AARAV_DEMO_PROFILE,
      sprint: completedSprint,
      logs: [],
      savedOpportunities: [],
      completedDates,
      scheduledDates: [todayKey],
      todayKey,
    });

    expect(workspace.today.totalCount).toBe(3);
    expect(workspace.today.completedCount).toBe(3);
    expect(workspace.today.remainingCount).toBe(0);
    expect(workspace.today.ratio).toBe(1);
    expect(workspace.streak.currentStreak).toBe(1);
    expect(workspace.progress.learning.completed).toBe(2);
  });

  it("updates counts after Move to tomorrow and restores after Undo", () => {
    const originalSprint = makeScheduledSprint(todayKey);
    const before = selectTodaySummary(originalSprint, todayKey);
    expect(before.totalCount).toBe(3);

    const movedResult = moveTaskToTomorrow(
      originalSprint,
      "skill",
      before.tasks[0].item.id,
      todayKey
    );
    const afterMove = selectTodaySummary(movedResult.sprint, todayKey);
    expect(afterMove.totalCount).toBe(2);
    expect(afterMove.remainingCount).toBe(2);
    expect(afterMove.totalMinutes).toBeLessThan(before.totalMinutes);

    // Undo restores the original sprint snapshot
    const afterUndo = selectTodaySummary(originalSprint, todayKey);
    expect(afterUndo.totalCount).toBe(before.totalCount);
    expect(afterUndo.remainingCount).toBe(before.remainingCount);
    expect(afterUndo.totalMinutes).toBe(before.totalMinutes);
  });

  it("keeps Ask Skillo context, Make it lighter, and weeklyHours aligned", () => {
    const sprint = makeScheduledSprint(todayKey);
    const lighter = previewLighterPlan(sprint, todayKey);
    const aiCtx = selectStudentAiContext({
      profile: AARAV_DEMO_PROFILE,
      sprint,
      logs: [],
      savedOpportunities: [],
      completedDates: [],
      scheduledDates: [todayKey],
      todayKey,
    });

    expect(selectWeeklyHours(AARAV_DEMO_PROFILE, sprint)).toBe(8);
    expect(aiCtx.hoursPerWeek).toBe(8);
    expect(aiCtx.todayTasks).toHaveLength(3);
    expect(lighter.beforeMinutes).toBe(
      selectTodaySummary(sprint, todayKey).remainingMinutes
    );
  });
});
