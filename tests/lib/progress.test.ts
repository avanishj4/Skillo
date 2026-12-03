import { describe, it, expect } from "vitest";
import {
  PROGRESS_WEIGHTS,
  computeProgressSummary,
} from "@/lib/progress-config";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import type { SavedOpportunityEntry, VerificationLog } from "@/lib/types";

describe("My Progress weighted calculations", () => {
  it("keeps weights summing to 1.0 in PROGRESS_WEIGHTS", () => {
    const sum =
      PROGRESS_WEIGHTS.learning +
      PROGRESS_WEIGHTS.projects +
      PROGRESS_WEIGHTS.internships +
      PROGRESS_WEIGHTS.hackathons;
    expect(sum).toBeCloseTo(1, 5);
  });

  it("derives Learning, Projects, Internships, Hackathons, and weighted Overall accurately", () => {
    const sprint = {
      ...AARAV_DEMO_SPRINT,
      skillTask: {
        ...AARAV_DEMO_SPRINT.skillTask,
        checklist: [
          { id: "1", text: "A", done: true },
          { id: "2", text: "B", done: true },
          { id: "3", text: "C", done: false },
          { id: "4", text: "D", done: false },
        ],
      },
    };

    const logs: VerificationLog[] = [
      {
        id: "v1",
        weekNumber: 1,
        milestoneType: "project",
        proofType: "github",
        proofInput: "https://github.com/a/b",
        verdict: "VERIFIED",
        feedback: "Great",
        radarDelta: { projects: 10 },
        verifiedAt: "2026-12-03T10:00:00Z",
      },
    ];

    const saved: SavedOpportunityEntry[] = [
      {
        id: "int-1",
        type: "internship",
        status: "applied",
        updatedAt: "2026-12-03T10:00:00Z",
      },
      {
        id: "int-2",
        type: "internship",
        status: "saved",
        updatedAt: "2026-12-03T10:00:00Z",
      },
      {
        id: "hack-1",
        type: "hackathon",
        status: "prepared",
        updatedAt: "2026-12-03T10:00:00Z",
      },
    ];

    const summary = computeProgressSummary({
      profile: { ...AARAV_DEMO_PROFILE, level: 2 },
      sprint,
      logs,
      savedOpportunities: saved,
    });

    // Learning: 2/4 = 50%
    expect(summary.learning.pct).toBe(50);
    // Projects: Level 2 target = 3, verified = 1 => 33%
    expect(summary.projects.pct).toBe(33);
    // Internships: 1 of 2 applied/prepared = 50%
    expect(summary.internships.pct).toBe(50);
    // Hackathons: 1 of 1 prepared = 100%
    expect(summary.hackathons.pct).toBe(100);

    // Overall: 50*0.35 + 33*0.30 + 50*0.20 + 100*0.15 = 17.5 + 9.9 + 10 + 15 = 52.4 -> 52
    expect(summary.overall.pct).toBe(52);
  });

  it("handles zero saved opportunities gracefully without NaN", () => {
    const summary = computeProgressSummary({
      profile: AARAV_DEMO_PROFILE,
      sprint: AARAV_DEMO_SPRINT,
      logs: [],
      savedOpportunities: [],
    });
    expect(summary.internships.pct).toBe(0);
    expect(summary.hackathons.pct).toBe(0);
    expect(Number.isFinite(summary.overall.pct)).toBe(true);
  });
});
