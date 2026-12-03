import { QUESTION_BANK } from "@data/questions";
import {
  shuffleQuestionOptions,
  type ShuffledQuestion,
} from "@/lib/skill-check";
import type { QuestionBankItem, SkillLevel, StreamId } from "@/lib/types";

export interface PhonePracticeResult {
  question: ShuffledQuestion;
  explanation: string;
}

const ADJACENT_LEVELS: Record<SkillLevel, SkillLevel[]> = {
  1: [2, 3],
  2: [1, 3],
  3: [2, 1],
};

/**
 * Picks 1 random question from QUESTION_BANK matching `stream` and `level`
 * (falling back to adjacent levels if all matching questions are excluded),
 * shuffles its 4 options, and returns `{ question, explanation }`.
 */
export function getPhonePracticeQuestion(
  stream: StreamId,
  level: SkillLevel,
  excludeIds: readonly string[] = [],
  rng: () => number = Math.random
): PhonePracticeResult {
  const excluded = new Set(excludeIds);

  const findPool = (targetStream: StreamId, targetLevel: SkillLevel, respectExcludes: boolean) =>
    QUESTION_BANK.filter(
      (q) =>
        q.stream === targetStream &&
        q.level === targetLevel &&
        (!respectExcludes || !excluded.has(q.id))
    );

  let pool: QuestionBankItem[] = findPool(stream, level, true);

  if (pool.length === 0) {
    for (const adjLevel of ADJACENT_LEVELS[level]) {
      pool = findPool(stream, adjLevel, true);
      if (pool.length > 0) break;
    }
  }

  // If every question in the stream was excluded, allow repeats from target level first
  if (pool.length === 0) {
    pool = findPool(stream, level, false);
  }

  // Final safety fallback to general CS ("not-sure") or any question in bank
  if (pool.length === 0) {
    pool = findPool("not-sure", level, true);
  }
  if (pool.length === 0) {
    pool = QUESTION_BANK;
  }

  const index = Math.floor(rng() * pool.length);
  const picked = pool[Math.min(index, pool.length - 1)];
  const shuffled = shuffleQuestionOptions(picked, rng);

  return {
    question: shuffled,
    explanation: shuffled.explanation,
  };
}

/**
 * Builds a multi-question quick practice session (default 4 questions)
 * without repeating questions within the same session.
 */
export function getPhonePracticeSession(
  stream: StreamId,
  level: SkillLevel,
  count = 4,
  excludeIds: readonly string[] = [],
  rng: () => number = Math.random
): PhonePracticeResult[] {
  const results: PhonePracticeResult[] = [];
  const used = new Set<string>(excludeIds);

  for (let i = 0; i < count; i++) {
    const item = getPhonePracticeQuestion(stream, level, [...used], rng);
    used.add(item.question.id);
    results.push(item);
  }

  return results;
}
