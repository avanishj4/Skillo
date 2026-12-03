import { describe, it, expect } from "vitest";
import { AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import { previewLighterPlan } from "@/lib/lighter-plan";
import {
  appendQuizAttempt,
  computeQuizTrend,
  getScoreBand,
  MAX_QUIZ_ATTEMPTS,
  parseQuizHistoryStore,
  QUIZ_HISTORY_SCHEMA_VERSION,
} from "@/lib/quiz-history";
import {
  ensureSprintDailySchedule,
  getNextTaskTarget,
  getTasksForDate,
  moveTaskToTomorrow,
} from "@/lib/schedule";
import {
  loadQuizHistory,
  resetCompassState,
  saveQuizHistory,
  type StorageAdapter,
} from "@/lib/storage";
import { computeStreakStats, syncTodayCompletion } from "@/lib/streak";
import type { QuizAttempt, WeeklySprint } from "@/lib/types";

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function makeAttempt(id: string, score: number, total = 4): QuizAttempt {
  return {
    id,
    date: "2026-12-03T12:00:00.000Z",
    level: 2,
    topicLabel: "AI & Data · Level 2",
    score,
    total,
    durationMs: 45_000,
    missedQuestions: [],
    questions: [],
  };
}

describe("Skillo v3.1 move-to-tomorrow & undo streak recalculation", () => {
  it("moves an unfinished task to tomorrow, preserves streak, and undo restores exact streak state", () => {
    const todayKey = "2026-12-03";
    const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, todayKey);
    const baseCompleted = ["2026-12-01", "2026-12-02"];
    const baseScheduled = ["2026-12-01", "2026-12-02", "2026-12-03"];

    const todayBefore = getTasksForDate(sprint, todayKey);
    expect(todayBefore.length).toBeGreaterThanOrEqual(2);

    // Mark all but the last today task as done
    const lastToday = todayBefore[todayBefore.length - 1];
    const sprintWithMostDone: WeeklySprint = {
      ...sprint,
      skillTask: {
        ...sprint.skillTask,
        checklist: sprint.skillTask.checklist?.map((c) =>
          c.scheduledDate === todayKey && c.id !== lastToday.item.id
            ? { ...c, done: true }
            : c
        ),
      },
      projectMilestone: {
        ...sprint.projectMilestone,
        checklist: sprint.projectMilestone.checklist?.map((c) =>
          c.scheduledDate === todayKey && c.id !== lastToday.item.id
            ? { ...c, done: true }
            : c
        ),
      },
    };

    const beforeCompleted = syncTodayCompletion(
      baseCompleted,
      sprintWithMostDone,
      todayKey
    );
    expect(beforeCompleted).toEqual(["2026-12-01", "2026-12-02"]);
    const beforeStreak = computeStreakStats({
      completedDates: beforeCompleted,
      scheduledDates: baseScheduled,
      todayKey,
    });
    expect(beforeStreak.currentStreak).toBe(2);
    expect(beforeStreak.todayComplete).toBe(false);

    // Move the single remaining unfinished today task to tomorrow
    const movedRes = moveTaskToTomorrow(
      sprintWithMostDone,
      lastToday.section,
      lastToday.item.id,
      todayKey
    );
    expect(movedRes.moved).toBe(true);

    // Remaining tasks on today are all done -> today completes without breaking streak!
    const afterMoveCompleted = syncTodayCompletion(
      beforeCompleted,
      movedRes.sprint,
      todayKey
    );
    expect(afterMoveCompleted).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
    const afterMoveStreak = computeStreakStats({
      completedDates: afterMoveCompleted,
      scheduledDates: [...baseScheduled, "2026-12-04"],
      todayKey,
    });
    expect(afterMoveStreak.currentStreak).toBe(3);
    expect(afterMoveStreak.todayComplete).toBe(true);

    // Undo restores exact previous state & streak recalculation
    const undoneCompleted = syncTodayCompletion(
      beforeCompleted,
      sprintWithMostDone,
      todayKey
    );
    const undoneStreak = computeStreakStats({
      completedDates: undoneCompleted,
      scheduledDates: baseScheduled,
      todayKey,
    });
    expect(undoneStreak.currentStreak).toBe(2);
    expect(undoneStreak.todayComplete).toBe(false);
  });

  it("refuses to move already-completed tasks to tomorrow", () => {
    const todayKey = "2026-12-03";
    const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, todayKey);
    const firstItem = sprint.skillTask.checklist![0];
    const completedSprint: WeeklySprint = {
      ...sprint,
      skillTask: {
        ...sprint.skillTask,
        checklist: sprint.skillTask.checklist?.map((c) =>
          c.id === firstItem.id ? { ...c, done: true } : c
        ),
      },
    };

    const res = moveTaskToTomorrow(completedSprint, "skill", firstItem.id, todayKey);
    expect(res.moved).toBe(false);
  });
});

describe("Skillo v3.1 Start next task & Make it lighter", () => {
  it("prioritizes today unfinished task, then upcoming scheduled, else null", () => {
    const todayKey = "2026-12-03";
    const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, todayKey);
    const first = getNextTaskTarget(sprint, todayKey);
    expect(first?.cardId).toBe("today");

    // Mark all today tasks done -> falls back to upcoming week task
    const todayDoneSprint: WeeklySprint = {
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
    const next = getNextTaskTarget(todayDoneSprint, todayKey);
    expect(next).not.toBeNull();
    expect(next?.cardId).toBe("week");

    // Mark entire sprint done -> null ("All done for today")
    const allDone: WeeklySprint = {
      ...sprint,
      skillTask: {
        ...sprint.skillTask,
        checklist: sprint.skillTask.checklist?.map((c) => ({ ...c, done: true })),
      },
      projectMilestone: {
        ...sprint.projectMilestone,
        checklist: sprint.projectMilestone.checklist?.map((c) => ({ ...c, done: true })),
      },
      matchedOpportunity: {
        ...sprint.matchedOpportunity,
        checklist: sprint.matchedOpportunity.checklist?.map((c) => ({ ...c, done: true })),
      },
    };
    expect(getNextTaskTarget(allDone, todayKey)).toBeNull();
  });

  it("Make it lighter deterministically reduces today's load while keeping 1 streak-critical task and never deleting tasks", () => {
    const todayKey = "2026-12-03";
    const { sprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT, todayKey);
    const totalTasksBefore =
      (sprint.skillTask.checklist?.length ?? 0) +
      (sprint.projectMilestone.checklist?.length ?? 0) +
      (sprint.matchedOpportunity.checklist?.length ?? 0);

    const preview = previewLighterPlan(sprint, todayKey);
    expect(preview.canLighten).toBe(true);
    expect(preview.afterMinutes).toBeLessThan(preview.beforeMinutes);
    expect(preview.movedCount).toBeGreaterThanOrEqual(1);
    expect(preview.keptTaskText).toBeTruthy();

    const totalTasksAfter =
      (preview.nextSprint.skillTask.checklist?.length ?? 0) +
      (preview.nextSprint.projectMilestone.checklist?.length ?? 0) +
      (preview.nextSprint.matchedOpportunity.checklist?.length ?? 0);
    expect(totalTasksAfter).toBe(totalTasksBefore);

    // Calling preview on the already-lightened sprint reports already light
    const secondPreview = previewLighterPlan(preview.nextSprint, todayKey);
    expect(secondPreview.canLighten).toBe(false);
  });
});

describe("Skillo v3.1 quiz history storage & trend", () => {
  it("persists quiz attempts with versioned schema, caps at 50, and resets cleanly", () => {
    const storage = createMemoryStorage();
    let list: QuizAttempt[] = [];
    for (let i = 0; i < MAX_QUIZ_ATTEMPTS + 10; i++) {
      list = appendQuizAttempt(list, {
        ...makeAttempt(`q-${i}`, i % 5, 4),
        date: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
      });
    }
    expect(list).toHaveLength(MAX_QUIZ_ATTEMPTS);

    saveQuizHistory(list, storage);
    const loaded = loadQuizHistory(storage);
    expect(loaded.version).toBe(QUIZ_HISTORY_SCHEMA_VERSION);
    expect(loaded.attempts).toHaveLength(MAX_QUIZ_ATTEMPTS);

    resetCompassState(storage);
    expect(loadQuizHistory(storage).attempts).toEqual([]);
  });

  it("handles corrupt raw quiz history safely and computes trend & score bands", () => {
    expect(parseQuizHistoryStore("not-json").attempts).toEqual([]);
    expect(parseQuizHistoryStore('{"version":99,"attempts":[]}').attempts).toEqual([]);

    const attempts = [makeAttempt("a1", 4, 4), makeAttempt("a2", 2, 4)];
    const trend = computeQuizTrend(attempts);
    expect(trend).toEqual({
      totalAttempts: 2,
      bestScorePct: 100,
      averageScorePct: 75,
    });

    expect(getScoreBand(4, 4).label).toBe("Strong");
    expect(getScoreBand(2, 4).label).toBe("Steady");
    expect(getScoreBand(1, 4).label).toBe("Needs review");
  });
});
