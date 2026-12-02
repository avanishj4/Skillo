import { QUESTION_BANK } from "@data/questions";
import type {
  QuestionBankItem,
  SkillCheckAnswer,
  SkillCheckResults,
  SkillLevel,
  StreamId,
} from "@/lib/types";

export const IDK_OPTION_INDEX = 4;

export interface ShuffledQuestion {
  id: string;
  stream: StreamId;
  level: SkillLevel;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface SkillCheckSession {
  stream: StreamId;
  currentLevel: SkillLevel;
  previousLevel: SkillLevel;
  askedIds: string[];
  currentQuestion: ShuffledQuestion | null;
  answers: SkillCheckAnswer[];
  finished: boolean;
  finalLevel: SkillLevel;
}

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function shuffleQuestionOptions(
  item: QuestionBankItem,
  rng: () => number = Math.random
): ShuffledQuestion {
  const indexed = item.options.map((text, idx) => ({
    text,
    isCorrect: idx === item.correctIndex,
  }));
  const shuffled = shuffleArray(indexed, rng);
  const newCorrectIndex = shuffled.findIndex((o) => o.isCorrect) as
    | 0
    | 1
    | 2
    | 3;

  return {
    id: item.id,
    stream: item.stream,
    level: item.level,
    topic: item.topic,
    question: item.question,
    options: [
      shuffled[0].text,
      shuffled[1].text,
      shuffled[2].text,
      shuffled[3].text,
    ],
    correctIndex: newCorrectIndex,
    explanation: item.explanation,
  };
}

export function pickRandomQuestion(
  stream: StreamId,
  level: SkillLevel,
  askedIds: readonly string[],
  rng: () => number = Math.random
): ShuffledQuestion | null {
  const askedSet = new Set(askedIds);
  const pool = QUESTION_BANK.filter(
    (q) => q.stream === stream && q.level === level && !askedSet.has(q.id)
  );
  if (pool.length === 0) return null;
  const picked = pool[Math.floor(rng() * pool.length)];
  return shuffleQuestionOptions(picked, rng);
}

/**
 * Computes the highest level reliably answered from a completed answer list.
 */
export function computeFinalLevel(answers: readonly SkillCheckAnswer[]): SkillLevel {
  if (answers.length === 0) return 1;
  let highest: SkillLevel = 1;
  for (const ans of answers) {
    if (ans.correct && ans.level > highest) {
      highest = ans.level;
    }
  }
  return highest;
}

export function createSkillCheckSession(
  stream: StreamId,
  rng: () => number = Math.random
): SkillCheckSession {
  const firstQuestion = pickRandomQuestion(stream, 1, [], rng);
  return {
    stream,
    currentLevel: 1,
    previousLevel: 1,
    askedIds: firstQuestion ? [firstQuestion.id] : [],
    currentQuestion: firstQuestion,
    answers: [],
    finished: !firstQuestion,
    finalLevel: 1,
  };
}

/**
 * Pure adaptive skill-check transition:
 * - Starts at Level 1.
 * - Correct -> next question one level up (max 3).
 * - Wrong or "I don't know" (-1 or 4) -> one level down (min 1).
 * - Min 3 questions, max 5 questions.
 * - Stops at 3 if all 3 are correct (Level 3) or all 3 are wrong (Level 1).
 */
export function submitSkillCheckAnswer(
  session: SkillCheckSession,
  selectedIndex: number,
  rng: () => number = Math.random
): SkillCheckSession {
  if (session.finished || !session.currentQuestion) {
    return session;
  }

  const isCorrect = selectedIndex === session.currentQuestion.correctIndex;
  const answer: SkillCheckAnswer = {
    questionId: session.currentQuestion.id,
    level: session.currentLevel,
    selectedIndex,
    correct: isCorrect,
  };

  const nextAnswers = [...session.answers, answer];
  const nextLevel: SkillLevel = isCorrect
    ? (Math.min(3, session.currentLevel + 1) as SkillLevel)
    : (Math.max(1, session.currentLevel - 1) as SkillLevel);

  const threeAllCorrect =
    nextAnswers.length === 3 && nextAnswers.every((a) => a.correct);
  const threeAllWrong =
    nextAnswers.length === 3 && nextAnswers.every((a) => !a.correct);
  const reachedMax = nextAnswers.length >= 5;

  if (threeAllCorrect || threeAllWrong || reachedMax) {
    const finalLevel: SkillLevel = threeAllCorrect
      ? 3
      : threeAllWrong
        ? 1
        : computeFinalLevel(nextAnswers);

    return {
      ...session,
      previousLevel: session.currentLevel,
      currentLevel: nextLevel,
      answers: nextAnswers,
      currentQuestion: null,
      finished: true,
      finalLevel,
    };
  }

  const nextQuestion = pickRandomQuestion(
    session.stream,
    nextLevel,
    session.askedIds,
    rng
  );

  if (!nextQuestion) {
    return {
      ...session,
      previousLevel: session.currentLevel,
      currentLevel: nextLevel,
      answers: nextAnswers,
      currentQuestion: null,
      finished: true,
      finalLevel: computeFinalLevel(nextAnswers),
    };
  }

  return {
    ...session,
    previousLevel: session.currentLevel,
    currentLevel: nextLevel,
    askedIds: [...session.askedIds, nextQuestion.id],
    currentQuestion: nextQuestion,
    answers: nextAnswers,
    finished: false,
    finalLevel: computeFinalLevel(nextAnswers),
  };
}

export function toSkillCheckResults(
  session: SkillCheckSession
): SkillCheckResults {
  return {
    levelReached: session.finalLevel,
    totalAnswered: session.answers.length,
    correctCount: session.answers.filter((a) => a.correct).length,
    answers: session.answers,
  };
}
