import { z } from "zod";
import {
  createEmptyQuizHistoryStore,
  parseQuizHistoryStore,
  serializeQuizHistoryStore,
} from "@/lib/quiz-history";
import {
  MatchedOpportunitySchema,
  SavedOpportunityEntrySchema,
  StudentProfileSchema,
  VerificationLogSchema,
  WeeklySprintSchema,
} from "@/lib/schemas";
import type {
  CompassState,
  MatchedOpportunity,
  QuizAttempt,
  QuizHistoryStore,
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
} as const;

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  return window.localStorage;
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
  // Migrate legacy profiles that only had weeklyHours without hoursPerWeek
  const profile: StudentProfile | null = rawProfile
    ? ({
        ...rawProfile,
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
    storage.setItem(KEYS.profile, JSON.stringify(state.profile));
  } else {
    storage.removeItem(KEYS.profile);
  }

  if (state.sprint) {
    storage.setItem(KEYS.sprint, JSON.stringify(state.sprint));
  } else {
    storage.removeItem(KEYS.sprint);
  }

  storage.setItem(KEYS.logs, JSON.stringify(state.logs));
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
  storage.setItem(KEYS.quizHistory, JSON.stringify(store));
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
  storage.setItem(KEYS.completedDates, JSON.stringify(history.completedDates));
  storage.setItem(KEYS.scheduledDates, JSON.stringify(history.scheduledDates));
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
  storage.setItem(KEYS.savedOpportunities, JSON.stringify(entries));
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
  storage.setItem(KEYS.customOpportunities, JSON.stringify(items));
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
