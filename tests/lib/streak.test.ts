import { describe, it, expect } from "vitest";
import { computeStreakStats, syncTodayCompletion } from "@/lib/streak";
import { AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import { ensureSprintDailySchedule } from "@/lib/schedule";

describe("deterministic streak system", () => {
  it("returns 0 when no completed dates exist", () => {
    const stats = computeStreakStats({
      completedDates: [],
      todayKey: "2026-12-03",
    });
    expect(stats.currentStreak).toBe(0);
    expect(stats.bestStreak).toBe(0);
    expect(stats.todayComplete).toBe(false);
  });

  it("counts consecutive completed days ending today or yesterday", () => {
    const endingToday = computeStreakStats({
      completedDates: ["2026-12-01", "2026-12-02", "2026-12-03"],
      todayKey: "2026-12-03",
    });
    expect(endingToday.currentStreak).toBe(3);
    expect(endingToday.bestStreak).toBe(3);
    expect(endingToday.todayComplete).toBe(true);

    // Midnight rollover: today (2026-12-04) is not finished yet, yesterday was done
    const rolledOver = computeStreakStats({
      completedDates: ["2026-12-01", "2026-12-02", "2026-12-03"],
      scheduledDates: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
      todayKey: "2026-12-04",
    });
    expect(rolledOver.currentStreak).toBe(3);
    expect(rolledOver.todayComplete).toBe(false);
  });

  it("resets current streak to 0 when a scheduled day is missed, while preserving bestStreak", () => {
    const stats = computeStreakStats({
      completedDates: ["2026-11-28", "2026-11-29", "2026-11-30"],
      scheduledDates: [
        "2026-11-28",
        "2026-11-29",
        "2026-11-30",
        "2026-12-01",
        "2026-12-02",
        "2026-12-03",
      ],
      todayKey: "2026-12-03",
    });
    expect(stats.currentStreak).toBe(0);
    expect(stats.bestStreak).toBe(3);
  });

  it("treats empty days with zero scheduled tasks as neutral (neither breaks nor adds)", () => {
    const stats = computeStreakStats({
      completedDates: ["2026-12-01", "2026-12-03"],
      scheduledDates: ["2026-12-01", "2026-12-03"], // 2026-12-02 had 0 tasks scheduled
      todayKey: "2026-12-03",
    });
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
  });

  it("recalculates cleanly when un-ticking a task today after completion", () => {
    const todayKey = "2026-12-03";
    const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, todayKey);

    // Mark all tasks scheduled for today as done
    const allDoneSprint = {
      ...sprint,
      skillTask: {
        ...sprint.skillTask,
        checklist: sprint.skillTask.checklist?.map((c) =>
          c.scheduledDate === todayKey ? { ...c, done: true } : c
        ),
      },
      projectMilestone: {
        ...sprint.projectMilestone,
        checklist: sprint.projectMilestone.checklist?.map((c) =>
          c.scheduledDate === todayKey ? { ...c, done: true } : c
        ),
      },
    };

    const afterComplete = syncTodayCompletion(["2026-12-02"], allDoneSprint, todayKey);
    expect(afterComplete).toEqual(["2026-12-02", "2026-12-03"]);

    // Un-tick one task scheduled for today
    const untickedSprint = {
      ...allDoneSprint,
      skillTask: {
        ...allDoneSprint.skillTask,
        checklist: allDoneSprint.skillTask.checklist?.map((c, idx) =>
          idx === 0 ? { ...c, done: false } : c
        ),
      },
    };

    const afterUntick = syncTodayCompletion(afterComplete, untickedSprint, todayKey);
    expect(afterUntick).toEqual(["2026-12-02"]);
  });

  it("does not add or break when today has zero scheduled tasks", () => {
    const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, "2026-12-03");
    const result = syncTodayCompletion(["2026-12-01", "2026-12-02"], sprint, "2026-12-20");
    expect(result).toEqual(["2026-12-01", "2026-12-02"]);
  });
});
