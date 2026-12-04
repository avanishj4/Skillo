import { describe, expect, it } from "vitest";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import {
  advanceRoadmapDay,
  buildRoadmapOutline,
  completeActiveDayTasks,
  ensureWeekDaysGenerated,
  formatCommitmentSummary,
  getActiveRoadmapPointers,
  moveRoadmapTaskToTomorrow,
  projectActiveSprint,
  regenerateRemainingRoadmap,
} from "@/lib/roadmap";

describe("Skillo v4 top-down roadmap engine", () => {
  it("formats commitment summary accurately (~190 hours for 6 months x 8 hrs/week)", () => {
    expect(formatCommitmentSummary(6, 8)).toBe(
      "6 months, 8 hrs/week, about 190 hours in total"
    );
    expect(formatCommitmentSummary(1, 5)).toBe(
      "1 month, 5 hrs/week, about 20 hours in total"
    );
  });

  it("builds Months -> Weeks upfront with interleaved topics and lazy Days on Week 2+", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["DSA", "C++"],
      includeProjects: true,
      includeHackathons: true,
      durationMonths: 6,
      weeklyHours: 8,
      level: 2,
      stream: "core-engineering",
      goal: "Crack internships",
    });

    expect(roadmap.months).toHaveLength(6);
    expect(roadmap.months[0].weeks).toHaveLength(4);
    expect(roadmap.totalHoursEstimate).toBe(190);

    // Interleaves DSA and C++ across weeks/months
    const weekTopics = roadmap.months[0].weeks.map((w) => w.focusTopic);
    expect(weekTopics.some((t) => t.includes("DSA"))).toBe(true);
    expect(weekTopics.some((t) => t.includes("C++"))).toBe(true);

    // Lazy generation: Week 1 has 5 study days, Week 2+ has daysGenerated=false
    expect(roadmap.months[0].weeks[0].daysGenerated).toBe(true);
    expect(roadmap.months[0].weeks[0].days).toHaveLength(5);
    expect(roadmap.months[0].weeks[1].daysGenerated).toBe(false);
    expect(roadmap.months[0].weeks[1].days).toHaveLength(0);
  });

  it("lazily generates Week 2 days and softens difficulty after 2+ too_hard reasons", () => {
    let roadmap = buildRoadmapOutline({
      topics: ["Python"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 2,
    });

    roadmap = {
      ...roadmap,
      adaptationSignals: {
        lighterReasons: [
          { reason: "too_hard", date: "2026-12-01" },
          { reason: "too_hard", date: "2026-12-02" },
        ],
        tooHardCountInWeek: 2,
      },
    };

    const next = ensureWeekDaysGenerated(roadmap, 0, 1);
    const week2 = next.months[0].weeks[1];
    expect(week2.daysGenerated).toBe(true);
    expect(week2.days).toHaveLength(5);
    expect(week2.difficultyAdjustment).toBe("easier");
    const hasHard = week2.days.some((d) =>
      d.tasks.some((t) => t.difficulty === "hard")
    );
    expect(hasHard).toBe(false);
  });

  it("advances across days, week boundaries, month boundaries, and marks roadmap complete", () => {
    let roadmap = buildRoadmapOutline({
      topics: ["React"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 1,
      weeklyHours: 10,
      level: 1,
    });

    // Day 1 -> Day 2
    const step = advanceRoadmapDay(roadmap);
    expect(step.boundary).toBe("day");
    expect(step.roadmap.currentDayIndex).toBe(1);

    // Advance through remaining days of Week 1 (Days 2..5 -> Week 2 Day 1)
    roadmap = step.roadmap;
    for (let i = 0; i < 3; i++) {
      roadmap = advanceRoadmapDay(roadmap).roadmap;
    }
    expect(roadmap.currentDayIndex).toBe(4);
    const weekBoundary = advanceRoadmapDay(roadmap);
    expect(weekBoundary.boundary).toBe("week");
    expect(weekBoundary.roadmap.currentWeekIndex).toBe(1);
    expect(weekBoundary.roadmap.currentDayIndex).toBe(0);
    expect(weekBoundary.roadmap.months[0].weeks[1].daysGenerated).toBe(true);

    // Walk all remaining weeks in Month 1 until complete
    roadmap = weekBoundary.roadmap;
    let finalBoundary: ReturnType<typeof advanceRoadmapDay>["boundary"] = "day";
    for (let guard = 0; guard < 30 && !roadmap.completed; guard++) {
      const res = advanceRoadmapDay(roadmap);
      roadmap = res.roadmap;
      finalBoundary = res.boundary;
    }
    expect(roadmap.completed).toBe(true);
    expect(finalBoundary).toBe("complete");
  });

  it("moves a task from Day 5 into Week 2 Day 1 (lazy-generating Week 2)", () => {
    let roadmap = buildRoadmapOutline({
      topics: ["SQL"],
      includeProjects: false,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 6,
      level: 1,
    });

    roadmap = { ...roadmap, currentDayIndex: 4 };
    const ptr = getActiveRoadmapPointers(roadmap)!;
    const taskId = ptr.day.tasks[0].id;

    const moved = moveRoadmapTaskToTomorrow(roadmap, taskId);
    expect(moved.moved).toBe(true);
    expect(moved.roadmap.months[0].weeks[1].daysGenerated).toBe(true);
    expect(
      moved.roadmap.months[0].weeks[1].days[0].tasks.some((t) => t.id === taskId)
    ).toBe(true);
  });

  it("regenerates remaining weeks when settings change while preserving completed work", () => {
    let roadmap = buildRoadmapOutline({
      topics: ["Python"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 1,
    });

    // Complete Day 1 of Week 1
    roadmap = completeActiveDayTasks(roadmap);
    const day1FirstTaskText = roadmap.months[0].weeks[0].days[0].tasks[0].text;

    const regenerated = regenerateRemainingRoadmap(roadmap, {
      topics: ["C++", "DSA"],
      includeProjects: true,
      includeHackathons: true,
      durationMonths: 6,
      weeklyHours: 12,
      level: 2,
    });

    expect(regenerated.durationMonths).toBe(6);
    expect(regenerated.months).toHaveLength(6);
    expect(regenerated.topics).toEqual(["C++", "DSA"]);
    // Completed Day 1 task is preserved intact
    expect(regenerated.months[0].weeks[0].days[0].tasks[0].done).toBe(true);
    expect(regenerated.months[0].weeks[0].days[0].tasks[0].text).toBe(
      day1FirstTaskText
    );
    // Future weeks reflect updated topics
    expect(regenerated.months[1].theme).toMatch(/C\+\+|DSA/);
  });

  it("projects active week/day into WeeklySprint cleanly", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["Machine Learning", "Python"],
      includeProjects: true,
      includeHackathons: true,
      durationMonths: 3,
      weeklyHours: 8,
      level: 2,
    });
    const projected = projectActiveSprint(
      roadmap,
      AARAV_DEMO_SPRINT,
      AARAV_DEMO_PROFILE
    );
    expect(projected.weekNumber).toBe(1);
    expect(projected.hoursBudget).toBe(8);
    expect((projected.skillTask.checklist ?? []).length).toBeGreaterThan(0);
  });
});
