import { describe, it, expect } from "vitest";
import { QUESTION_BANK } from "@data/questions";
import {
  createSkillCheckSession,
  IDK_OPTION_INDEX,
  submitSkillCheckAnswer,
  toSkillCheckResults,
} from "@/lib/skill-check";
import type { SkillLevel, StreamId } from "@/lib/types";

describe("QUESTION_BANK & adaptive skill-check engine", () => {
  it("provides at least 6 valid questions for every stream x level (1, 2, 3)", () => {
    const streams: StreamId[] = [
      "ai-data",
      "web-app",
      "cybersecurity",
      "core-engineering",
      "not-sure",
    ];
    const levels: SkillLevel[] = [1, 2, 3];

    for (const stream of streams) {
      for (const level of levels) {
        const pool = QUESTION_BANK.filter(
          (q) => q.stream === stream && q.level === level
        );
        expect(pool.length).toBeGreaterThanOrEqual(6);
        for (const q of pool) {
          expect(q.options).toHaveLength(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
          expect(q.explanation.length).toBeGreaterThan(5);
        }
      }
    }
  });

  it("starts at Level 1 and stops at 3 questions when 3 correct in a row -> Level 3", () => {
    let session = createSkillCheckSession("ai-data", () => 0.1);
    expect(session.currentLevel).toBe(1);
    expect(session.currentQuestion?.level).toBe(1);

    // Q1 (L1) correct -> L2
    session = submitSkillCheckAnswer(
      session,
      session.currentQuestion!.correctIndex,
      () => 0.2
    );
    expect(session.finished).toBe(false);
    expect(session.currentLevel).toBe(2);

    // Q2 (L2) correct -> L3
    session = submitSkillCheckAnswer(
      session,
      session.currentQuestion!.correctIndex,
      () => 0.3
    );
    expect(session.finished).toBe(false);
    expect(session.currentLevel).toBe(3);

    // Q3 (L3) correct -> finished at 3 with Level 3
    session = submitSkillCheckAnswer(
      session,
      session.currentQuestion!.correctIndex,
      () => 0.4
    );
    expect(session.finished).toBe(true);
    expect(session.answers).toHaveLength(3);
    expect(session.finalLevel).toBe(3);
  });

  it("stops at 3 questions when 3 wrong or 'I don't know' in a row -> Level 1", () => {
    let session = createSkillCheckSession("web-app", () => 0.1);

    // Q1 IDK -> stays L1
    session = submitSkillCheckAnswer(session, IDK_OPTION_INDEX, () => 0.2);
    expect(session.finished).toBe(false);
    expect(session.currentLevel).toBe(1);

    // Q2 wrong -> stays L1
    const wrongIdx = (session.currentQuestion!.correctIndex + 1) % 4;
    session = submitSkillCheckAnswer(session, wrongIdx, () => 0.3);
    expect(session.finished).toBe(false);

    // Q3 IDK -> finished at 3 with Level 1
    session = submitSkillCheckAnswer(session, IDK_OPTION_INDEX, () => 0.4);
    expect(session.finished).toBe(true);
    expect(session.answers).toHaveLength(3);
    expect(session.finalLevel).toBe(1);
  });

  it("continues up to 5 questions on mixed answers, never repeats IDs, and returns highest level reliably answered", () => {
    let session = createSkillCheckSession("cybersecurity", () => 0.15);

    // Q1 (L1) correct -> L2
    session = submitSkillCheckAnswer(
      session,
      session.currentQuestion!.correctIndex,
      () => 0.25
    );
    // Q2 (L2) wrong -> L1
    session = submitSkillCheckAnswer(session, IDK_OPTION_INDEX, () => 0.35);
    // Q3 (L1) correct -> L2 (mixed at 3, so must continue!)
    session = submitSkillCheckAnswer(
      session,
      session.currentQuestion!.correctIndex,
      () => 0.45
    );
    expect(session.finished).toBe(false);
    expect(session.currentLevel).toBe(2);

    // Q4 (L2) correct -> L3
    session = submitSkillCheckAnswer(
      session,
      session.currentQuestion!.correctIndex,
      () => 0.55
    );
    expect(session.finished).toBe(false);
    expect(session.currentLevel).toBe(3);

    // Q5 (L3) wrong -> stops at 5, highest reliably answered is Level 2
    session = submitSkillCheckAnswer(session, IDK_OPTION_INDEX, () => 0.65);
    expect(session.finished).toBe(true);
    expect(session.answers).toHaveLength(5);
    expect(session.finalLevel).toBe(2);

    const uniqueIds = new Set(session.askedIds);
    expect(uniqueIds.size).toBe(5);

    const results = toSkillCheckResults(session);
    expect(results.levelReached).toBe(2);
    expect(results.totalAnswered).toBe(5);
    expect(results.correctCount).toBe(3);
  });
});
