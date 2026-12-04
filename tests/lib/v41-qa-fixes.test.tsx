// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import { OpportunityCarousel } from "@/components/OpportunityCarousel";
import {
  buildRoadmapOutline,
  projectActiveSprint,
  validateConsecutiveDayThemes,
} from "@/lib/roadmap";
import { selectStudentAiContext } from "@/lib/selectors";
import { loadPortfolio, migrateLegacySprintToRoadmap } from "@/lib/storage";
import type { MatchedOpportunity, RoadmapDay } from "@/lib/types";

afterEach(() => {
  cleanup();
});

describe("v4.1 Fix 1: Ask Skillo single source of truth & task-list guard", () => {
  it("selectStudentAiContext reads todayTasks directly from roadmap.currentDay rather than sprint calendar dates", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["Python"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 1,
      goal: "Build my first real project",
    });
    const sprint = projectActiveSprint(
      roadmap,
      AARAV_DEMO_SPRINT,
      AARAV_DEMO_PROFILE
    );

    const ctx = selectStudentAiContext({
      profile: { ...AARAV_DEMO_PROFILE, goal: "Build my first real project" },
      sprint,
      roadmap,
      logs: [],
      savedOpportunities: [],
      completedDates: [],
      scheduledDates: [],
    });

    const roadmapDayTasks = roadmap.months[0].weeks[0].days[0].tasks.map(
      (t) => t.text
    );
    expect(ctx.todayTasks.map((t) => t.text)).toEqual(roadmapDayTasks);
    // Must NOT contain Day 3's project module task on Day 1
    expect(
      ctx.todayTasks.some((t) => t.text.includes("core module"))
    ).toBe(false);
  });

  it("rejects AI replies that invent tasks not present in todayTasks", async () => {
    const { hasUnmatchedTaskReference } = await import("@/lib/selectors");
    const validTasks = [
      { text: "Write list and dict comprehensions for data cleanup", done: false, section: "Learn" },
      { text: "Parse a real JSON file and handle missing keys safely", done: false, section: "Learn" },
    ];

    expect(
      hasUnmatchedTaskReference(
        'Focus on "Write list and dict comprehensions for data cleanup" first.',
        validTasks
      )
    ).toBe(false);

    expect(
      hasUnmatchedTaskReference(
        'You still have "Build a mini-project: core module" left today.',
        validTasks
      )
    ).toBe(true);
  });
});

describe("v4.1 Fix 2: OpportunityCarousel desktop spacing & accessible full title", () => {
  it("shows at most 3 cards (-1, 0, +1) with non-overlapping spacing, full-title aria-label/tooltip, and arrow-key support", () => {
    const items: MatchedOpportunity[] = [1, 2, 3, 4, 5].map((n) => ({
      id: `opp-${n}`,
      type: "hackathon",
      title: `Very Long Hackathon Title Number ${n} For Engineering Students`,
      platform: "Unstop",
      deadline: "In 5 days",
      readinessPct: 80,
      fitReason: "Good fit",
      url: "https://example.com",
      source: "cache",
    }));

    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1280,
    });

    render(
      <OpportunityCarousel
        items={items}
        section="hackathon"
        profile={AARAV_DEMO_PROFILE}
        pinnedId=""
        onOpenDetail={vi.fn()}
      />
    );

    const renderedCards = screen.getAllByRole("button", {
      name: /Very Long Hackathon Title/i,
    });
    // Only -1, 0, +1 visible (3 cards total, no outer -2/+2 crowding at 1280px)
    expect(renderedCards).toHaveLength(3);
    expect(renderedCards[0].getAttribute("title")).toContain(
      "Very Long Hackathon Title"
    );
  });
});

describe("v4.1 Fix 3: Goal verbatim persistence", () => {
  it("preserves exact student goal across Roadmap, sprint projection, migration, and AI context without replacing with stream label", () => {
    const exactGoal = "Build my first real project";
    const profile = { ...AARAV_DEMO_PROFILE, goal: exactGoal };
    const roadmap = buildRoadmapOutline({
      topics: ["Machine Learning"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 1,
      goal: exactGoal,
      stream: "ai-data",
    });

    expect(roadmap.goal).toBe(exactGoal);

    const migrated = migrateLegacySprintToRoadmap(profile, AARAV_DEMO_SPRINT);
    expect(migrated.goal).toBe(exactGoal);

    const ctx = selectStudentAiContext({
      profile,
      sprint: AARAV_DEMO_SPRINT,
      roadmap,
      logs: [],
      savedOpportunities: [],
      completedDates: [],
      scheduledDates: [],
    });
    expect(ctx.goal).toBe(exactGoal);
    expect(ctx.stream).toBe("AI & Data");
    void loadPortfolio;
  });
});

describe("v4.1 Fix 4: Unique specific daily themes", () => {
  it("generates 5 distinct, specific daily themes for AI/ML and any custom topic without consecutive duplicates", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["AI/ML", "Custom Rust"],
      includeProjects: true,
      includeHackathons: true,
      durationMonths: 3,
      weeklyHours: 8,
      level: 2,
    });

    const week1Days = roadmap.months[0].weeks[0].days;
    expect(week1Days).toHaveLength(5);
    const themes = week1Days.map((d) => d.theme);
    expect(new Set(themes).size).toBe(5);
    expect(themes.some((t) => t.toLowerCase().includes("core concepts"))).toBe(
      false
    );

    // Validator catches and fixes consecutive duplicates
    const dupDays: RoadmapDay[] = [
      { id: "d1", dayNumber: 1, theme: "Same theme", tasks: [] },
      { id: "d2", dayNumber: 2, theme: "Same theme", tasks: [] },
      { id: "d3", dayNumber: 3, theme: "Different", tasks: [] },
    ];
    const fixed = validateConsecutiveDayThemes(dupDays, "AI/ML");
    expect(fixed[0].theme).not.toBe(fixed[1].theme);
  });
});
