import { describe, expect, it } from "vitest";
import {
  applyCustomLighterToRoadmap,
  LIGHTER_CHANGES,
  LIGHTER_REASONS,
  previewCustomLighterDay,
} from "@/lib/lighter-plan";
import { buildRoadmapOutline, ensureWeekDaysGenerated } from "@/lib/roadmap";
import type { RoadmapTask } from "@/lib/types";

const SAMPLE_TASKS: RoadmapTask[] = [
  {
    id: "t1",
    text: "Read pointers overview",
    section: "skill",
    estMinutes: 25,
    done: false,
    difficulty: "easy",
    optional: false,
  },
  {
    id: "t2",
    text: "Solve two hard sliding window problems",
    section: "skill",
    estMinutes: 40,
    done: false,
    difficulty: "hard",
    optional: false,
    easierVariant: {
      text: "Solve one starter sliding window problem",
      estMinutes: 20,
    },
  },
  {
    id: "t3",
    text: "Implement array benchmark script",
    section: "project",
    estMinutes: 30,
    done: false,
    difficulty: "medium",
    optional: false,
  },
  {
    id: "t4",
    text: "Write complexity notes",
    section: "skill",
    estMinutes: 25,
    done: false,
    difficulty: "easy",
    optional: true,
  },
  {
    id: "t5",
    text: "Draft hackathon pitch bullets",
    section: "hackathon",
    estMinutes: 20,
    done: false,
    difficulty: "medium",
    optional: true,
  },
];

describe("Skillo v4 two-mode Make it lighter", () => {
  it("exposes the 5 required reasons and 5 change options", () => {
    expect(LIGHTER_REASONS).toHaveLength(5);
    expect(LIGHTER_CHANGES).toHaveLength(5);
  });

  it("computes an accurate live preview string for multi-select changes", () => {
    const preview = previewCustomLighterDay(SAMPLE_TASKS, [
      "skip_optional",
      "swap_hard_for_easier",
    ]);

    expect(preview.canApply).toBe(true);
    expect(preview.beforeCount).toBe(5);
    expect(preview.beforeMinutes).toBe(140);
    // Skips 2 optional tasks (t4, t5) and swaps t2 (40 -> 20 min) => 3 tasks, 75 min
    expect(preview.afterCount).toBe(3);
    expect(preview.afterMinutes).toBe(75);
    expect(preview.summaryLine).toBe("5 tasks, 140 min to 3 tasks, 75 min");
  });

  it("moves tasks to Day N+1 when move_to_tomorrow or reduce_count is selected without deleting required work", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["DSA"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 2,
    });

    const day1CountBefore = roadmap.months[0].weeks[0].days[0].tasks.length;
    const day2CountBefore = roadmap.months[0].weeks[0].days[1].tasks.length;

    const { roadmap: updated, preview } = applyCustomLighterToRoadmap(
      roadmap,
      "short_on_time",
      ["move_to_tomorrow", "shorten_durations"]
    );

    expect(preview.canApply).toBe(true);
    expect(updated.months[0].weeks[0].days[0].tasks.length).toBeLessThan(
      day1CountBefore
    );
    expect(updated.months[0].weeks[0].days[1].tasks.length).toBeGreaterThan(
      day2CountBefore
    );
  });

  it("records reasons and lowers next week difficulty after 2+ too_hard selections", () => {
    let roadmap = buildRoadmapOutline({
      topics: ["C++"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 2,
    });

    roadmap = applyCustomLighterToRoadmap(roadmap, "too_hard", [
      "swap_hard_for_easier",
    ]).roadmap;
    expect(roadmap.adaptationSignals.tooHardCountInWeek).toBe(1);

    roadmap = applyCustomLighterToRoadmap(roadmap, "too_hard", [
      "shorten_durations",
    ]).roadmap;
    expect(roadmap.adaptationSignals.tooHardCountInWeek).toBe(2);
    expect(roadmap.adaptationSignals.lighterReasons).toHaveLength(2);

    const withWeek2 = ensureWeekDaysGenerated(roadmap, 0, 1);
    expect(withWeek2.months[0].weeks[1].difficultyAdjustment).toBe("easier");
  });
});
