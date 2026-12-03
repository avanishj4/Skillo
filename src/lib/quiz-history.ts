import type { BadgeTone } from "@/components/ui/badge";
import type { QuizAttempt, QuizHistoryStore } from "@/lib/types";

export const QUIZ_HISTORY_SCHEMA_VERSION = 1 as const;
export const MAX_QUIZ_ATTEMPTS = 50;

export interface QuizTrendStats {
  totalAttempts: number;
  bestScorePct: number;
  averageScorePct: number;
}

export function createEmptyQuizHistoryStore(): QuizHistoryStore {
  return {
    version: QUIZ_HISTORY_SCHEMA_VERSION,
    attempts: [],
  };
}

export function normalizeQuizAttempts(
  attempts: readonly QuizAttempt[],
  max: number = MAX_QUIZ_ATTEMPTS
): QuizAttempt[] {
  return [...attempts]
    .filter(
      (a) =>
        a &&
        typeof a.id === "string" &&
        typeof a.date === "string" &&
        typeof a.score === "number" &&
        typeof a.total === "number" &&
        a.total > 0
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, max);
}

export function appendQuizAttempt(
  attempts: readonly QuizAttempt[],
  nextAttempt: QuizAttempt,
  max: number = MAX_QUIZ_ATTEMPTS
): QuizAttempt[] {
  const deduped = attempts.filter((a) => a.id !== nextAttempt.id);
  return normalizeQuizAttempts([nextAttempt, ...deduped], max);
}

export function parseQuizHistoryStore(raw: string | null): QuizHistoryStore {
  if (!raw) return createEmptyQuizHistoryStore();
  try {
    const parsed = JSON.parse(raw) as Partial<QuizHistoryStore> | QuizAttempt[];
    if (Array.isArray(parsed)) {
      return {
        version: QUIZ_HISTORY_SCHEMA_VERSION,
        attempts: normalizeQuizAttempts(parsed),
      };
    }
    if (parsed && parsed.version === 1 && Array.isArray(parsed.attempts)) {
      return {
        version: QUIZ_HISTORY_SCHEMA_VERSION,
        attempts: normalizeQuizAttempts(parsed.attempts),
      };
    }
    return createEmptyQuizHistoryStore();
  } catch {
    return createEmptyQuizHistoryStore();
  }
}

export function serializeQuizHistoryStore(
  attempts: readonly QuizAttempt[]
): QuizHistoryStore {
  return {
    version: QUIZ_HISTORY_SCHEMA_VERSION,
    attempts: normalizeQuizAttempts(attempts),
  };
}

export function getScoreBand(
  score: number,
  total: number
): { label: "Strong" | "Steady" | "Needs review"; tone: BadgeTone } {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  if (pct >= 75) return { label: "Strong", tone: "deep-green-soft" };
  if (pct >= 50) return { label: "Steady", tone: "periwinkle-soft" };
  return { label: "Needs review", tone: "warning" };
}

export function computeQuizTrend(
  attempts: readonly QuizAttempt[]
): QuizTrendStats {
  if (attempts.length === 0) {
    return { totalAttempts: 0, bestScorePct: 0, averageScorePct: 0 };
  }
  const pcts = attempts.map((a) =>
    a.total > 0 ? Math.round((a.score / a.total) * 100) : 0
  );
  const bestScorePct = Math.max(...pcts);
  const averageScorePct = Math.round(
    pcts.reduce((sum, p) => sum + p, 0) / pcts.length
  );
  return {
    totalAttempts: attempts.length,
    bestScorePct,
    averageScorePct,
  };
}
