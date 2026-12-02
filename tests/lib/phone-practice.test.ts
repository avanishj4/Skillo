import { describe, it, expect } from "vitest";
import { QUESTION_BANK } from "@data/questions";
import { getPhonePracticeQuestion } from "@/lib/phone-practice";

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("getPhonePracticeQuestion", () => {
  it("picks a question matching stream and level, shuffles options, and preserves the correct answer", () => {
    const result = getPhonePracticeQuestion(
      "ai-data",
      2,
      [],
      createSeededRng(42)
    );

    expect(result.question.stream).toBe("ai-data");
    expect(result.question.level).toBe(2);
    expect(result.question.options).toHaveLength(4);
    expect(result.explanation).toBe(result.question.explanation);

    const original = QUESTION_BANK.find((q) => q.id === result.question.id);
    expect(original).toBeDefined();
    expect(result.question.options[result.question.correctIndex]).toBe(
      original!.options[original!.correctIndex]
    );
    expect([...result.question.options].sort()).toEqual(
      [...original!.options].sort()
    );
  });

  it("is deterministic when given the same seeded rng", () => {
    const first = getPhonePracticeQuestion(
      "web-app",
      1,
      [],
      createSeededRng(12345)
    );
    const second = getPhonePracticeQuestion(
      "web-app",
      1,
      [],
      createSeededRng(12345)
    );

    expect(first).toEqual(second);
  });

  it("excludes questions listed in excludeIds", () => {
    const matching = QUESTION_BANK.filter(
      (q) => q.stream === "cybersecurity" && q.level === 1
    );
    const excludeIds = matching.slice(0, matching.length - 1).map((q) => q.id);
    const remainingId = matching[matching.length - 1].id;

    const result = getPhonePracticeQuestion(
      "cybersecurity",
      1,
      excludeIds,
      createSeededRng(7)
    );

    expect(result.question.id).toBe(remainingId);
  });

  it("falls back to an adjacent level when all questions at the target level are excluded", () => {
    const level2Ids = QUESTION_BANK.filter(
      (q) => q.stream === "core-engineering" && q.level === 2
    ).map((q) => q.id);

    const result = getPhonePracticeQuestion(
      "core-engineering",
      2,
      level2Ids,
      createSeededRng(99)
    );

    expect(result.question.stream).toBe("core-engineering");
    expect(result.question.level).toBe(1);
    expect(level2Ids).not.toContain(result.question.id);
  });

  it("falls back to level 2 when all level 1 questions are excluded", () => {
    const level1Ids = QUESTION_BANK.filter(
      (q) => q.stream === "not-sure" && q.level === 1
    ).map((q) => q.id);

    const result = getPhonePracticeQuestion(
      "not-sure",
      1,
      level1Ids,
      createSeededRng(5)
    );

    expect(result.question.stream).toBe("not-sure");
    expect(result.question.level).toBe(2);
  });
});
