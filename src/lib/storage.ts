import { z } from "zod";
import {
  createEmptyQuizHistoryStore,
  parseQuizHistoryStore,
  serializeQuizHistoryStore,
} from "@/lib/quiz-history";
import {
  MatchedOpportunitySchema,
  PortfolioStoreSchema,
  RoadmapSchema,
  SavedOpportunityEntrySchema,
  StudentProfileSchema,
  VerificationLogSchema,
  WeeklySprintSchema,
} from "@/lib/schemas";
import type {
  CommitmentDuration,
  CompassState,
  MatchedOpportunity,
  PortfolioStore,
  QuizAttempt,
  QuizHistoryStore,
  Roadmap,
  RoadmapDay,
  RoadmapTask,
  SavedOpportunityEntry,
  SkillRadar,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const KEYS = {
  profile: "compass_profile",
  sprint: "compass_sprint",
  logs: "compass_logs",
  completedDates: "skillo_completed_dates",
  scheduledDates: "skillo_scheduled_dates",
  savedOpportunities: "skillo_saved_opportunities",
  customOpportunities: "skillo_custom_opportunities",
  quizHistory: "skillo_quiz_history_v1",
  roadmap: "skillo_roadmap_v1",
  portfolio: "skillo_portfolio_v1",
} as const;

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function safeSetItem(
  storage: StorageAdapter,
  key: string,
  value: string
): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    // Ignore storage quota or restricted-mode errors without crashing the UI.
    return false;
  }
}

function safeParseWithSchema<T>(
  raw: string | null,
  schema: z.ZodType<T>
): T | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = schema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function loadCompassState(
  storage: StorageAdapter | null = getDefaultStorage()
): CompassState {
  if (!storage) {
    return { profile: null, sprint: null, logs: [] };
  }

  const rawProfile = safeParseWithSchema(
    storage.getItem(KEYS.profile),
    StudentProfileSchema
  );
  // Migrate legacy profiles that only had weeklyHours without hoursPerWeek or version
  const profile: StudentProfile | null = rawProfile
    ? ({
        ...rawProfile,
        version: 1,
        hoursPerWeek: rawProfile.hoursPerWeek ?? rawProfile.weeklyHours,
      } as StudentProfile)
    : null;

  const sprint = safeParseWithSchema(
    storage.getItem(KEYS.sprint),
    WeeklySprintSchema
  ) as WeeklySprint | null;

  const logs =
    safeParseWithSchema(
      storage.getItem(KEYS.logs),
      z.array(VerificationLogSchema)
    ) ?? [];

  return { profile, sprint, logs: logs as unknown as VerificationLog[] };
}

export function saveCompassState(
  state: CompassState,
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;

  if (state.profile) {
    safeSetItem(
      storage,
      KEYS.profile,
      JSON.stringify({ ...state.profile, version: 1 })
    );
  } else {
    storage.removeItem(KEYS.profile);
  }

  if (state.sprint) {
    safeSetItem(
      storage,
      KEYS.sprint,
      JSON.stringify({ ...state.sprint, version: 1 })
    );
  } else {
    storage.removeItem(KEYS.sprint);
  }

  safeSetItem(storage, KEYS.logs, JSON.stringify(state.logs));
}

export function resetCompassState(
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  storage.removeItem(KEYS.profile);
  storage.removeItem(KEYS.sprint);
  storage.removeItem(KEYS.logs);
  storage.removeItem(KEYS.completedDates);
  storage.removeItem(KEYS.scheduledDates);
  storage.removeItem(KEYS.savedOpportunities);
  storage.removeItem(KEYS.customOpportunities);
  storage.removeItem(KEYS.quizHistory);
  storage.removeItem(KEYS.roadmap);
  storage.removeItem(KEYS.portfolio);
}

export function loadQuizHistory(
  storage: StorageAdapter | null = getDefaultStorage()
): QuizHistoryStore {
  if (!storage) return createEmptyQuizHistoryStore();
  return parseQuizHistoryStore(storage.getItem(KEYS.quizHistory));
}

export function saveQuizHistory(
  attempts: readonly QuizAttempt[],
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  const store = serializeQuizHistoryStore(attempts);
  safeSetItem(storage, KEYS.quizHistory, JSON.stringify(store));
}

export function loadStreakHistory(
  storage: StorageAdapter | null = getDefaultStorage()
): { completedDates: string[]; scheduledDates: string[] } {
  if (!storage) return { completedDates: [], scheduledDates: [] };
  const dateArraySchema = z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/));
  return {
    completedDates:
      safeParseWithSchema(storage.getItem(KEYS.completedDates), dateArraySchema) ??
      [],
    scheduledDates:
      safeParseWithSchema(storage.getItem(KEYS.scheduledDates), dateArraySchema) ??
      [],
  };
}

export function saveStreakHistory(
  history: { completedDates: string[]; scheduledDates: string[] },
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  safeSetItem(storage, KEYS.completedDates, JSON.stringify(history.completedDates));
  safeSetItem(storage, KEYS.scheduledDates, JSON.stringify(history.scheduledDates));
}

export function loadSavedOpportunities(
  storage: StorageAdapter | null = getDefaultStorage()
): SavedOpportunityEntry[] {
  if (!storage) return [];
  return (
    safeParseWithSchema(
      storage.getItem(KEYS.savedOpportunities),
      z.array(SavedOpportunityEntrySchema)
    ) ?? []
  );
}

export function saveSavedOpportunities(
  entries: SavedOpportunityEntry[],
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  safeSetItem(storage, KEYS.savedOpportunities, JSON.stringify(entries));
}

export function loadCustomOpportunities(
  storage: StorageAdapter | null = getDefaultStorage()
): MatchedOpportunity[] {
  if (!storage) return [];
  return (
    (safeParseWithSchema(
      storage.getItem(KEYS.customOpportunities),
      z.array(MatchedOpportunitySchema)
    ) as MatchedOpportunity[] | null) ?? []
  );
}

export function saveCustomOpportunities(
  items: MatchedOpportunity[],
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  safeSetItem(storage, KEYS.customOpportunities, JSON.stringify(items));
}

/**
 * Loads the persisted v4 Roadmap from localStorage, safely returning null on invalid JSON.
 */
export function loadRoadmap(
  storage: StorageAdapter | null = getDefaultStorage()
): Roadmap | null {
  if (!storage) return null;
  const parsed = safeParseWithSchema(
    storage.getItem(KEYS.roadmap),
    RoadmapSchema
  ) as Roadmap | null;
  return parsed ? { ...parsed, version: 1 } : null;
}

/**
 * Persists the v4 Roadmap to localStorage so refreshes never lose progress.
 */
export function saveRoadmap(
  roadmap: Roadmap | null,
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  if (roadmap) {
    safeSetItem(
      storage,
      KEYS.roadmap,
      JSON.stringify({ ...roadmap, version: 1 })
    );
  } else {
    storage.removeItem(KEYS.roadmap);
  }
}

const EMPTY_PORTFOLIO: PortfolioStore = {
  version: 1,
  projects: [],
  hackathons: [],
};

/**
 * Loads Portfolio metadata from localStorage (binary attachments are stored separately in IndexedDB).
 */
export function loadPortfolio(
  storage: StorageAdapter | null = getDefaultStorage()
): PortfolioStore {
  if (!storage) return EMPTY_PORTFOLIO;
  return (
    (safeParseWithSchema(
      storage.getItem(KEYS.portfolio),
      PortfolioStoreSchema
    ) as PortfolioStore | null) ?? EMPTY_PORTFOLIO
  );
}

/**
 * Persists Portfolio projects and hackathons metadata in localStorage.
 */
export function savePortfolio(
  store: PortfolioStore,
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  safeSetItem(storage, KEYS.portfolio, JSON.stringify(store));
}

/**
 * Non-destructively wraps an existing v3.1 WeeklySprint into a v4 Roadmap so
 * returning students and the sample plan keep all completed tasks and progress.
 */
export function migrateLegacySprintToRoadmap(
  profile: StudentProfile,
  sprint: WeeklySprint
): Roadmap {
  const topics =
    profile.topics && profile.topics.length > 0
      ? profile.topics
      : profile.focusTopic && profile.focusTopic.toLowerCase() !== "auto"
        ? profile.focusTopic
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [sprint.focusTheme || profile.targetRole];

  const durationMonths: CommitmentDuration = profile.durationMonths ?? 3;
  const weeklyHours = profile.hoursPerWeek ?? profile.weeklyHours ?? sprint.hoursBudget ?? 8;
  const level = profile.level ?? 1;

  const toTask = (
    item: { id: string; text: string; estMinutes?: number; done: boolean },
    section: "skill" | "project" | "hackathon",
    idx: number
  ): RoadmapTask => {
    const mins = item.estMinutes ?? 25;
    return {
      id: item.id,
      text: item.text,
      section,
      estMinutes: mins,
      done: Boolean(item.done),
      difficulty: idx % 3 === 2 ? "hard" : idx % 2 === 1 ? "medium" : "easy",
      optional: section === "hackathon" || idx >= 3,
      easierVariant: {
        text: `Core review: ${item.text}`,
        estMinutes: Math.max(15, Math.round((mins * 0.65) / 5) * 5),
      },
    };
  };

  const learnTasks = (sprint.skillTask.checklist ?? []).map((item, i) =>
    toTask(item, "skill", i)
  );
  const projectTasks = (sprint.projectMilestone.checklist ?? []).map((item, i) =>
    toTask(item, "project", i)
  );
  const oppTasks = (sprint.matchedOpportunity.checklist ?? []).map((item, i) =>
    toTask(item, "hackathon", i)
  );

  // Distribute legacy items across 5 days, putting initial learn + project tasks on Day 1
  const dayBuckets: RoadmapTask[][] = [[], [], [], [], []];
  learnTasks.forEach((t, idx) => dayBuckets[idx < 2 ? 0 : Math.min(4, idx - 1)].push(t));
  projectTasks.forEach((t, idx) => dayBuckets[Math.min(4, idx)].push(t));
  oppTasks.forEach((t, idx) => dayBuckets[Math.min(4, idx + 2)].push(t));

  const days: RoadmapDay[] = dayBuckets.map((tasks, idx) => ({
    id: `m1-w${sprint.weekNumber}-d${idx + 1}`,
    dayNumber: idx + 1,
    theme:
      idx === 0
        ? sprint.skillTask.title
        : idx === 4
          ? sprint.projectMilestone.title
          : `${topics[idx % topics.length]} practice`,
    tasks:
      tasks.length > 0
        ? tasks
        : [
            {
              id: `migrated-d${idx + 1}-1`,
              text: `Review ${topics[0]} notes and practice 2 exercises`,
              section: "skill",
              estMinutes: Math.max(20, Math.round((weeklyHours * 60) / 5)),
              done: false,
              difficulty: "easy",
              optional: false,
            },
          ],
  }));

  const week1 = {
    id: `m1-w${sprint.weekNumber}`,
    weekNumber: sprint.weekNumber,
    weekInMonth: 1,
    goal: sprint.skillTask.why || `Build momentum in ${topics.join(" & ")}`,
    milestone: sprint.projectMilestone.title,
    focusTopic: topics[0],
    daysGenerated: true,
    days,
  };

  const months = Array.from({ length: durationMonths }, (_, mIdx) => {
    const monthNumber = mIdx + 1;
    const topicForMonth = topics[mIdx % topics.length];
    const weeks = Array.from({ length: 4 }, (__, wIdx) => {
      if (mIdx === 0 && wIdx === 0) return week1;
      const weekNumber = mIdx * 4 + wIdx + 1;
      const weekTopic = topics[(mIdx * 4 + wIdx) % topics.length];
      return {
        id: `m${monthNumber}-w${weekNumber}`,
        weekNumber,
        weekInMonth: wIdx + 1,
        goal: `Build fluency in ${weekTopic}`,
        milestone: `Complete ${weekTopic} checkpoint ${wIdx + 1}`,
        focusTopic: weekTopic,
        daysGenerated: false,
        days: [],
      };
    });

    return {
      id: `m-${monthNumber}`,
      monthNumber,
      title: `Month ${monthNumber}: ${topicForMonth}`,
      theme: topicForMonth,
      goal: `Strengthen ${topicForMonth} through focused practice and projects.`,
      weeks,
    };
  });

  const totalHoursEstimate =
    Math.round((durationMonths * 4 * weeklyHours) / 5) * 5;

  return {
    id: `roadmap-${profile.id}`,
    goal: profile.goal?.trim() || undefined,
    topics,
    includeProjects: profile.includeProjects ?? true,
    includeHackathons: profile.includeHackathons ?? true,
    durationMonths,
    weeklyHours,
    totalHoursEstimate,
    level,
    currentMonthIndex: 0,
    currentWeekIndex: 0,
    currentDayIndex: 0,
    adaptationSignals: { lighterReasons: [], tooHardCountInWeek: 0 },
    completed: false,
    months,
  };
}

export function applyRadarDelta(
  current: SkillRadar,
  delta: Partial<SkillRadar>
): SkillRadar {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  return {
    logic: clamp(current.logic + (delta.logic ?? 0)),
    mlFoundations: clamp(current.mlFoundations + (delta.mlFoundations ?? 0)),
    projects: clamp(current.projects + (delta.projects ?? 0)),
    shipping: clamp(current.shipping + (delta.shipping ?? 0)),
    competition: clamp(current.competition + (delta.competition ?? 0)),
  };
}
