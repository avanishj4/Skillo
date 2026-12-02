import { describe, it, expect } from "vitest";
import { buildTeammatePitch } from "@/lib/copy";
import type {
  MatchedOpportunity,
  StudentProfile,
  VerificationLog,
} from "@/lib/types";

const BASE_PROFILE: StudentProfile = {
  id: "stu-1",
  name: "Aarav",
  stream: "ai-data",
  level: 1,
  collegeTier: "Tier 2",
  year: "1st Year",
  targetRole: "AI/ML Engineer",
  weeklyHours: 8,
  academicMode: "Normal Week",
  githubUsername: "",
  githubSummary: null,
  skillRadar: {
    logic: 40,
    mlFoundations: 30,
    projects: 20,
    shipping: 20,
    competition: 10,
  },
  diagnosedGaps: [],
};

const HACKATHON: MatchedOpportunity = {
  id: "hack-1",
  title: "Smart India Campus Hack",
  platform: "Devfolio",
  deadline: "in 5 days",
  readinessPct: 78,
  fitReason: "Beginner friendly",
  url: "https://devfolio.co",
  source: "cache",
};

describe("buildTeammatePitch", () => {
  it("builds a 3-line pitch for a student with 0 verified items", () => {
    const pitch = buildTeammatePitch(BASE_PROFILE, HACKATHON, []);
    const lines = pitch.split("\n");

    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      "Hi, I'm Aarav (AI & Data, Level 1 · Basics). Starting Week 1 and ready to build."
    );
    expect(lines[1]).toBe("Joining Smart India Campus Hack (Closes in 5 days).");
    expect(lines[2]).toBe(
      "Looking for 1-2 teammates to build something simple."
    );
  });

  it("includes verified project count when logs have 1+ verified items and ignores unverified logs", () => {
    const logs: VerificationLog[] = [
      {
        id: "v-1",
        weekNumber: 1,
        milestoneType: "project",
        proofType: "github",
        proofInput: "https://github.com/aarav/demo",
        verdict: "VERIFIED",
        feedback: "Looks good.",
        radarDelta: { projects: 10 },
        verifiedAt: "2026-12-01T10:00:00.000Z",
      },
      {
        id: "v-2",
        weekNumber: 1,
        milestoneType: "skill",
        proofType: "text",
        proofInput: "Notes",
        verdict: "NEEDS_WORK",
        feedback: "Add an example.",
        radarDelta: {},
        verifiedAt: "2026-12-01T11:00:00.000Z",
      },
    ];

    const singlePitch = buildTeammatePitch(
      { ...BASE_PROFILE, stream: "web-app", level: 2 },
      HACKATHON,
      logs
    );
    expect(singlePitch.split("\n")[0]).toBe(
      "Hi, I'm Aarav (Web & App Dev, Level 2 · Intermediate). Shipped 1 verified project."
    );

    const twoVerifiedLogs: VerificationLog[] = [
      ...logs,
      {
        ...logs[0],
        id: "v-3",
        weekNumber: 2,
      },
    ];

    const multiPitch = buildTeammatePitch(
      { ...BASE_PROFILE, stream: "cybersecurity", level: 3 },
      HACKATHON,
      twoVerifiedLogs
    );
    expect(multiPitch.split("\n")[0]).toBe(
      "Hi, I'm Aarav (Cybersecurity, Level 3 · Advanced). Shipped 2 verified projects."
    );
  });
});
