import { addDaysToLocalKey, getTasksForDate, toLocalDateKey } from "@/lib/schedule";
import type { WeeklySprint } from "@/lib/types";

export interface StreakStats {
  currentStreak: number;
  bestStreak: number;
  completedDates: string[];
  todayComplete: boolean;
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeDateKeys(dates: string[]): string[] {
  const unique = new Set<string>();
  for (const d of dates) {
    if (typeof d === "string" && DATE_KEY_RE.test(d)) {
      unique.add(d);
    }
  }
  return [...unique].sort();
}

/**
 * Reconciles `todayKey` in the persisted `completedDates` list based on whether
 * all tasks scheduled for `todayKey` are done.
 * - All today's tasks done (>= 1 task scheduled) => ensures `todayKey` is present.
 * - Today has >= 1 scheduled task and not all are done => removes `todayKey` (handles unticking).
 * - Today has 0 scheduled tasks (empty day) => leaves `completedDates` unchanged (neutral).
 */
export function syncTodayCompletion(
  completedDates: string[],
  sprint: WeeklySprint | null,
  todayKey: string = toLocalDateKey()
): string[] {
  const normalized = normalizeDateKeys(completedDates);
  if (!sprint) return normalized;

  const todayTasks = getTasksForDate(sprint, todayKey);
  if (todayTasks.length === 0) {
    return normalized;
  }

  const allDone = todayTasks.every((t) => t.item.done);
  const set = new Set(normalized);
  if (allDone) {
    set.add(todayKey);
  } else {
    set.delete(todayKey);
  }
  return [...set].sort();
}

/**
 * Computes currentStreak and bestStreak purely from `completedDates` (local YYYY-MM-DD)
 * and optional `scheduledDates`.
 *
 * Rules:
 * - Current streak counts consecutive completed scheduled days ending at `todayKey`
 *   (or at the latest completed day if `todayKey` isn't completed yet and no scheduled day
 *   between it and `todayKey` was missed).
 * - Any scheduled day in `scheduledDates` that was NOT completed resets the streak.
 * - When `scheduledDates` is provided, days with 0 scheduled tasks are neutral (do not break
 *   and do not increment the streak).
 * - When `scheduledDates` is omitted, consecutive calendar days are required.
 */
export function computeStreakStats(params: {
  completedDates: string[];
  scheduledDates?: Iterable<string>;
  todayKey?: string;
}): StreakStats {
  const todayKey = params.todayKey ?? toLocalDateKey();
  const completedList = normalizeDateKeys(params.completedDates).filter(
    (d) => d <= todayKey
  );
  const completedSet = new Set(completedList);
  const hasScheduleInfo = params.scheduledDates !== undefined;
  const scheduledSet = new Set(
    hasScheduleInfo ? normalizeDateKeys([...params.scheduledDates!]) : []
  );
  for (const d of completedSet) {
    scheduledSet.add(d);
  }

  const todayComplete = completedSet.has(todayKey);

  if (completedList.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      completedDates: completedList,
      todayComplete: false,
    };
  }

  // Compute bestStreak across the full timeline from earliest completed date to todayKey
  let bestStreak = 0;
  let running = 0;
  let cursor = completedList[0];
  let guard = 0;

  while (cursor <= todayKey && guard < 4000) {
    guard++;
    if (completedSet.has(cursor)) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (!hasScheduleInfo) {
      running = 0;
    } else if (scheduledSet.has(cursor)) {
      // Scheduled day that was NOT completed breaks the run (except today if today isn't over yet)
      if (cursor < todayKey) {
        running = 0;
      }
    }
    // Else: empty day (no tasks scheduled) -> neutral, keeps running intact
    cursor = addDaysToLocalKey(cursor, 1);
  }

  // Compute currentStreak walking backwards from todayKey
  let currentStreak = 0;
  let backCursor = todayKey;
  const earliest = completedList[0];
  let backGuard = 0;

  while (backCursor >= earliest && backGuard < 4000) {
    backGuard++;
    if (completedSet.has(backCursor)) {
      currentStreak += 1;
    } else if (backCursor === todayKey) {
      // Today is still in progress: allowed not to be completed yet, doesn't break yesterday's streak
    } else if (!hasScheduleInfo) {
      break;
    } else if (scheduledSet.has(backCursor)) {
      // A past scheduled day was missed -> streak is broken
      break;
    }
    // Empty neutral day before today -> keep walking back
    backCursor = addDaysToLocalKey(backCursor, -1);
  }

  return {
    currentStreak,
    bestStreak,
    completedDates: completedList,
    todayComplete,
  };
}
