import { describe, it, expect } from "vitest";
import {
  diagnoseAndPlan,
  normalizeFocusTopic,
  replanSprint,
} from "@/lib/gemini";

describe("focusTopic planning & fallback", () => {
  it("normalizeFocusTopic treats omitted, empty, and 'auto' as undefined", () => {
    expect(normalizeFocusTopic(undefined)).toBeUndefined();
    expect(normalizeFocusTopic("")).toBeUndefined();
    expect(normalizeFocusTopic("   ")).toBeUndefined();
    expect(normalizeFocusTopic("auto")).toBeUndefined();
    expect(normalizeFocusTopic("AUTO")).toBeUndefined();
    expect(normalizeFocusTopic("  Rust  ")).toBe("Rust");
  });

  it("uses stream/level defaults when focusTopic is omitted or 'auto'", async () => {
    const omittedRes = await diagnoseAndPlan(
      {
        name: "Aarav",
        stream: "web-app",
        level: 1,
        targetRole: "Full-Stack AI Builder",
        weeklyHours: 8,
        academicMode: "Normal Week",
        probeScore: 1,
        probeTotal: 3,
        weakTopics: [],
        githubUsername: "",
        githubSummary: null,
      },
      { apiKey: "" }
    );

    const autoRes = await diagnoseAndPlan(
      {
        name: "Aarav",
        stream: "web-app",
        focusTopic: "auto",
        level: 1,
        targetRole: "Full-Stack AI Builder",
        weeklyHours: 8,
        academicMode: "Normal Week",
        probeScore: 1,
        probeTotal: 3,
        weakTopics: [],
        githubUsername: "",
        githubSummary: null,
      },
      { apiKey: "" }
    );

    expect(omittedRes.mode).toBe("fallback");
    expect(omittedRes.profile.focusTopic).toBe("auto");
    expect(autoRes.profile.focusTopic).toBe("auto");
    expect(omittedRes.sprint.skillTask.title).toBe(
      autoRes.sprint.skillTask.title
    );
    expect(omittedRes.sprint.skillTask.title).toContain("HTML");
  });

  it("tailors fallback Learn task and Project when explicit focusTopic is chosen", async () => {
    const res = await diagnoseAndPlan(
      {
        name: "Diya",
        stream: "ai-data",
        focusTopic: "C++",
        level: 2,
        targetRole: "AI/ML Engineer",
        weeklyHours: 8,
        academicMode: "Normal Week",
        probeScore: 2,
        probeTotal: 3,
        weakTopics: [],
        githubUsername: "",
        githubSummary: null,
      },
      { apiKey: "" }
    );

    expect(res.mode).toBe("fallback");
    expect(res.profile.focusTopic).toBe("C++");
    expect(res.sprint.skillTask.title).toContain("C++");
    expect(res.sprint.projectMilestone.title).toContain("C++");
    expect(res.sprint.focusTheme).toContain("C++");
  });

  it("handles arbitrary custom topics cleanly in fallback plan", async () => {
    const res = await diagnoseAndPlan(
      {
        name: "Kabir",
        stream: "core-engineering",
        focusTopic: "Rust",
        level: 1,
        targetRole: "AI/ML Engineer",
        weeklyHours: 6,
        academicMode: "Normal Week",
        probeScore: 1,
        probeTotal: 3,
        weakTopics: [],
        githubUsername: "",
        githubSummary: null,
      },
      { apiKey: "" }
    );

    expect(res.profile.focusTopic).toBe("Rust");
    expect(res.sprint.skillTask.title).toContain("Rust");
    expect(res.sprint.projectMilestone.title).toContain("Rust");
    expect(res.sprint.projectMilestone.deliverable).toContain("Rust");
  });

  it("replanSprint realigns current week Learn and Project when focusTopic changes", async () => {
    const initial = await diagnoseAndPlan(
      {
        name: "Meera",
        stream: "web-app",
        focusTopic: "auto",
        level: 2,
        targetRole: "Full-Stack AI Builder",
        weeklyHours: 8,
        academicMode: "Normal Week",
        probeScore: 2,
        probeTotal: 3,
        weakTopics: [],
        githubUsername: "",
        githubSummary: null,
      },
      { apiKey: "" }
    );

    const updatedProfile = {
      ...initial.profile,
      focusTopic: "SQL",
    };

    const replanned = await replanSprint(
      {
        profile: updatedProfile,
        currentSprint: initial.sprint,
        constraint: "Focus topic changed to SQL",
        mode: "realign",
      },
      { apiKey: "" }
    );

    expect(replanned.sprint.weekNumber).toBe(initial.sprint.weekNumber);
    expect(replanned.sprint.skillTask.title).toContain("SQL");
    expect(replanned.sprint.skillTask.diffTag).toBe("SWAPPED");
    expect(replanned.sprint.projectMilestone.title).toContain("SQL");
    expect(replanned.sprint.projectMilestone.diffTag).toBe("UPDATED");
    expect(replanned.sprint.matchedOpportunity.diffTag).toBe("KEPT");
  });
});
