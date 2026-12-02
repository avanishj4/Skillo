import { describe, it, expect } from "vitest";
import { PROBE_BANK, scoreProbeAnswers } from "@/data/probe-bank";
import hackathonsCache from "@data/hackathons-cache.json";
import {
  AARAV_DEMO_PROFILE,
  AARAV_DEMO_SPRINT,
  AARAV_DEMO_LOGS,
} from "@/data/aarav-demo";
import type { TargetRole } from "@/lib/types";

describe("core domain contracts & static data", () => {
  it("provides 3 tracks x 3 MCQs (9 questions total) in PROBE_BANK", () => {
    const roles: TargetRole[] = [
      "AI/ML Engineer",
      "Full-Stack AI Builder",
      "Data & Analytics",
    ];
    let total = 0;
    for (const role of roles) {
      const questions = PROBE_BANK[role];
      expect(questions).toHaveLength(3);
      for (const q of questions) {
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(q.topic.length).toBeGreaterThan(0);
      }
      total += questions.length;
    }
    expect(total).toBe(9);
  });

  it("scores probe answers accurately and extracts weak topics", () => {
    const role: TargetRole = "AI/ML Engineer";
    const questions = PROBE_BANK[role];
    const answers: Record<string, number> = {
      [questions[0].id]: questions[0].correctIndex,
      [questions[1].id]: (questions[1].correctIndex + 1) % 4,
      [questions[2].id]: (questions[2].correctIndex + 1) % 4,
    };

    const result = scoreProbeAnswers(role, answers);
    expect(result.score).toBe(1);
    expect(result.total).toBe(3);
    expect(result.weakTopics).toEqual([questions[1].topic, questions[2].topic]);
  });

  it("ships 12-15 curated hackathons in data/hackathons-cache.json", () => {
    expect(hackathonsCache.length).toBeGreaterThanOrEqual(12);
    expect(hackathonsCache.length).toBeLessThanOrEqual(15);
    for (const item of hackathonsCache) {
      expect(item.id).toBeTruthy();
      expect(item.title).toBeTruthy();
      expect(item.platform).toBeTruthy();
      expect(item.deadline).toBeTruthy();
      expect(item.readinessPct).toBeGreaterThanOrEqual(0);
      expect(item.readinessPct).toBeLessThanOrEqual(100);
      expect(item.source).toBe("cache");
      expect(item.url).toMatch(/^https?:\/\//);
    }
  });

  it("provides a complete Aarav Demo profile, sprint, and logs", () => {
    expect(AARAV_DEMO_PROFILE.name).toContain("Aarav");
    expect(AARAV_DEMO_PROFILE.skillRadar.logic).toBeGreaterThanOrEqual(0);
    expect(AARAV_DEMO_SPRINT.weekNumber).toBe(1);
    expect(AARAV_DEMO_SPRINT.skillTask.title).toBeTruthy();
    expect(AARAV_DEMO_SPRINT.projectMilestone.steps.length).toBeGreaterThanOrEqual(3);
    expect(AARAV_DEMO_SPRINT.matchedOpportunity.source).toBe("cache");
    expect(Array.isArray(AARAV_DEMO_LOGS)).toBe(true);
  });
});
