import type { PlanChecklistItem, WeeklySprint } from "@/lib/types";

/**
 * Formats a Date in the user's local timezone as YYYY-MM-DD.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToLocalKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  return toLocalDateKey(dt);
}

export type ScheduledTaskEntry = {
  section: "skill" | "project" | "hackathon";
  sectionLabel: "Learn" | "Project" | "Opportunity";
  item: PlanChecklistItem;
};

/**
 * Ensures every checklist item in a WeeklySprint has a local YYYY-MM-DD scheduledDate.
 * Today gets the first 2 Learn items + first Project item so "Today's tasks" is immediately actionable.
 */
export function ensureSprintDailySchedule(
  sprint: WeeklySprint,
  todayKey: string = toLocalDateKey()
): { sprint: WeeklySprint; changed: boolean } {
  let changed = false;

  const assignDates = (
    items: PlanChecklistItem[] | undefined,
    dayOffsets: number[]
  ): PlanChecklistItem[] | undefined => {
    if (!items) return items;
    return items.map((item, idx) => {
      if (item.scheduledDate) return item;
      changed = true;
      const offset = dayOffsets[idx] ?? Math.min(6, Math.floor(idx / 2) + 1);
      return {
        ...item,
        scheduledDate: addDaysToLocalKey(todayKey, offset),
      };
    });
  };

  const skillChecklist = assignDates(sprint.skillTask.checklist, [0, 0, 1, 2, 3]);
  const projChecklist = assignDates(sprint.projectMilestone.checklist, [0, 1, 2, 3, 4]);
  const hackChecklist = assignDates(sprint.matchedOpportunity.checklist, [2, 3, 4]);

  if (!changed) {
    return { sprint, changed: false };
  }

  return {
    changed: true,
    sprint: {
      ...sprint,
      skillTask: { ...sprint.skillTask, checklist: skillChecklist },
      projectMilestone: { ...sprint.projectMilestone, checklist: projChecklist },
      matchedOpportunity: {
        ...sprint.matchedOpportunity,
        checklist: hackChecklist,
      },
    },
  };
}

/**
 * Collects all checklist items scheduled for a specific local date key (YYYY-MM-DD).
 */
export function getTasksForDate(
  sprint: WeeklySprint,
  dateKey: string = toLocalDateKey()
): ScheduledTaskEntry[] {
  const entries: ScheduledTaskEntry[] = [];

  for (const item of sprint.skillTask.checklist ?? []) {
    if (item.scheduledDate === dateKey) {
      entries.push({ section: "skill", sectionLabel: "Learn", item });
    }
  }
  for (const item of sprint.projectMilestone.checklist ?? []) {
    if (item.scheduledDate === dateKey) {
      entries.push({ section: "project", sectionLabel: "Project", item });
    }
  }
  for (const item of sprint.matchedOpportunity.checklist ?? []) {
    if (item.scheduledDate === dateKey) {
      entries.push({
        section: "hackathon",
        sectionLabel: "Opportunity",
        item,
      });
    }
  }

  return entries;
}

/**
 * Collects all scheduled checklist items grouped by YYYY-MM-DD across the sprint.
 */
export function getAllScheduledDates(sprint: WeeklySprint): Map<string, PlanChecklistItem[]> {
  const byDate = new Map<string, PlanChecklistItem[]>();
  const all = [
    ...(sprint.skillTask.checklist ?? []),
    ...(sprint.projectMilestone.checklist ?? []),
    ...(sprint.matchedOpportunity.checklist ?? []),
  ];
  for (const item of all) {
    if (!item.scheduledDate) continue;
    const list = byDate.get(item.scheduledDate) ?? [];
    list.push(item);
    byDate.set(item.scheduledDate, list);
  }
  return byDate;
}

/**
 * Moves a single unfinished checklist item to tomorrow (`todayKey + 1`).
 * Never moves completed items (`item.done === true`).
 */
export function moveTaskToTomorrow(
  sprint: WeeklySprint,
  section: "skill" | "project" | "hackathon",
  itemId: string,
  todayKey: string = toLocalDateKey()
): { sprint: WeeklySprint; moved: boolean; movedText?: string } {
  const tomorrowKey = addDaysToLocalKey(todayKey, 1);
  let moved = false;
  let movedText: string | undefined;

  const updateList = (items: PlanChecklistItem[] | undefined) =>
    items?.map((item) => {
      if (item.id !== itemId || item.done) return item;
      moved = true;
      movedText = item.text;
      return { ...item, scheduledDate: tomorrowKey };
    });

  const nextSprint: WeeklySprint = {
    ...sprint,
    skillTask:
      section === "skill"
        ? { ...sprint.skillTask, checklist: updateList(sprint.skillTask.checklist) }
        : sprint.skillTask,
    projectMilestone:
      section === "project"
        ? {
            ...sprint.projectMilestone,
            checklist: updateList(sprint.projectMilestone.checklist),
          }
        : sprint.projectMilestone,
    matchedOpportunity:
      section === "hackathon"
        ? {
            ...sprint.matchedOpportunity,
            checklist: updateList(sprint.matchedOpportunity.checklist),
          }
        : sprint.matchedOpportunity,
  };

  return moved ? { sprint: nextSprint, moved: true, movedText } : { sprint, moved: false };
}

export interface NextTaskTarget {
  cardId: "today" | "week" | "opportunity";
  section: "skill" | "project" | "hackathon";
  itemId: string;
  text: string;
}

/**
 * Picks the next unfinished task to start:
 * 1. Priority: today's first unfinished task (opens "today" card)
 * 2. Otherwise: next upcoming scheduled unfinished task (opens "week" or "opportunity" card)
 * 3. If everything is done, returns null ("All done for today" state)
 */
export function getNextTaskTarget(
  sprint: WeeklySprint,
  todayKey: string = toLocalDateKey()
): NextTaskTarget | null {
  const todayTasks = getTasksForDate(sprint, todayKey);
  const firstToday = todayTasks.find((t) => !t.item.done);
  if (firstToday) {
    return {
      cardId: "today",
      section: firstToday.section,
      itemId: firstToday.item.id,
      text: firstToday.item.text,
    };
  }

  const candidates: Array<{
    section: "skill" | "project" | "hackathon";
    cardId: "week" | "opportunity";
    item: PlanChecklistItem;
  }> = [
    ...(sprint.skillTask.checklist ?? []).map((item) => ({
      section: "skill" as const,
      cardId: "week" as const,
      item,
    })),
    ...(sprint.projectMilestone.checklist ?? []).map((item) => ({
      section: "project" as const,
      cardId: "week" as const,
      item,
    })),
    ...(sprint.matchedOpportunity.checklist ?? []).map((item) => ({
      section: "hackathon" as const,
      cardId: "opportunity" as const,
      item,
    })),
  ].filter((c) => !c.item.done);

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const da = a.item.scheduledDate ?? "9999-99-99";
    const db = b.item.scheduledDate ?? "9999-99-99";
    return da.localeCompare(db);
  });

  const next = candidates[0];
  return {
    cardId: next.cardId,
    section: next.section,
    itemId: next.item.id,
    text: next.item.text,
  };
}
