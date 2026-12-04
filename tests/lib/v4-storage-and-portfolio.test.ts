import { describe, expect, it } from "vitest";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import {
  MAX_PORTFOLIO_FILE_BYTES,
  validateGitHubRepoUrl,
  validatePortfolioFile,
} from "@/lib/portfolio-files";
import {
  loadPortfolio,
  loadRoadmap,
  migrateLegacySprintToRoadmap,
  resetCompassState,
  savePortfolio,
  saveRoadmap,
  type StorageAdapter,
} from "@/lib/storage";
import type { PortfolioStore, Roadmap } from "@/lib/types";

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("v4 portfolio validation", () => {
  it("validates GitHub repository URLs strictly and normalizes whitespace", () => {
    expect(validateGitHubRepoUrl(" https://github.com/aarav/skillo-app ")).toEqual({
      valid: true,
      normalized: "https://github.com/aarav/skillo-app",
    });
    expect(validateGitHubRepoUrl("https://github.com/aarav/skillo-app/")).toEqual({
      valid: true,
      normalized: "https://github.com/aarav/skillo-app",
    });

    expect(validateGitHubRepoUrl("http://evil.com/user/repo").valid).toBe(false);
    expect(validateGitHubRepoUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateGitHubRepoUrl("https://github.com/onlyuser").valid).toBe(false);
    expect(validateGitHubRepoUrl("").valid).toBe(false);
  });

  it("allows PDF, DOCX, and PNG files up to 2 MB and rejects others", () => {
    expect(
      validatePortfolioFile({
        name: "report.pdf",
        type: "application/pdf",
        size: 1024 * 500,
      })
    ).toEqual({ valid: true });

    expect(
      validatePortfolioFile({
        name: "slides.docx",
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        size: 1024 * 800,
      })
    ).toEqual({ valid: true });

    expect(
      validatePortfolioFile({
        name: "certificate.png",
        type: "image/png",
        size: MAX_PORTFOLIO_FILE_BYTES,
      })
    ).toEqual({ valid: true });

    const tooBig = validatePortfolioFile({
      name: "huge.pdf",
      type: "application/pdf",
      size: MAX_PORTFOLIO_FILE_BYTES + 1,
    });
    expect(tooBig.valid).toBe(false);

    const wrongType = validatePortfolioFile({
      name: "photo.jpg",
      type: "image/jpeg",
      size: 100_000,
    });
    expect(wrongType.valid).toBe(false);
  });
});

describe("v4 roadmap & portfolio localStorage persistence", () => {
  it("persists and loads Roadmap and rejects corrupt JSON safely", () => {
    const storage = createMemoryStorage();
    const sample: Roadmap = {
      id: "rm-1",
      topics: ["DSA", "C++"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      totalHoursEstimate: 95,
      level: 2,
      currentMonthIndex: 0,
      currentWeekIndex: 0,
      currentDayIndex: 0,
      adaptationSignals: { lighterReasons: [], tooHardCountInWeek: 0 },
      completed: false,
      months: [
        {
          id: "m-1",
          monthNumber: 1,
          title: "Month 1: Foundations",
          theme: "DSA & C++",
          goal: "Build core problem-solving fluency",
          weeks: [
            {
              id: "w-1",
              weekNumber: 1,
              weekInMonth: 1,
              goal: "Arrays and pointers",
              milestone: "Solve 8 array drills",
              focusTopic: "DSA",
              daysGenerated: true,
              days: [
                {
                  id: "d-1",
                  dayNumber: 1,
                  theme: "Array basics",
                  tasks: [
                    {
                      id: "t-1",
                      text: "Practice two-pointer problems",
                      section: "skill",
                      estMinutes: 40,
                      done: false,
                      difficulty: "medium",
                      optional: false,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    saveRoadmap(sample, storage);
    expect(loadRoadmap(storage)?.id).toBe("rm-1");

    storage.setItem("skillo_roadmap_v1", "{broken");
    expect(loadRoadmap(storage)).toBeNull();
  });

  it("persists and loads PortfolioStore and clears on resetCompassState", () => {
    const storage = createMemoryStorage();
    const store: PortfolioStore = {
      version: 1,
      projects: [
        {
          id: "proj-1",
          title: "Study Timer",
          summary: "Pomodoro tracker for exam prep",
          status: "completed",
          repoUrl: "https://github.com/aarav/study-timer",
          tags: ["React", "TypeScript"],
          date: "2026-12-01",
          attachments: [],
          createdAt: "2026-12-01T10:00:00.000Z",
        },
      ],
      hackathons: [
        {
          id: "hack-1",
          name: "Campus Hack",
          date: "2026-11-20",
          roleOrResult: "Finalist",
          projectBuilt: "Study Timer",
          repoUrl: "https://github.com/aarav/study-timer",
          attachments: [],
          createdAt: "2026-11-20T10:00:00.000Z",
        },
      ],
    };

    savePortfolio(store, storage);
    const loaded = loadPortfolio(storage);
    expect(loaded.projects).toHaveLength(1);
    expect(loaded.hackathons).toHaveLength(1);

    resetCompassState(storage);
    expect(loadPortfolio(storage)).toEqual({
      version: 1,
      projects: [],
      hackathons: [],
    });
  });

  it("migrates a legacy WeeklySprint into a valid Roadmap without losing completed work", () => {
    const legacySprint = {
      ...AARAV_DEMO_SPRINT,
      skillTask: {
        ...AARAV_DEMO_SPRINT.skillTask,
        checklist: AARAV_DEMO_SPRINT.skillTask.checklist?.map((c, idx) =>
          idx === 0 ? { ...c, done: true } : c
        ),
      },
    };
    const migrated = migrateLegacySprintToRoadmap(AARAV_DEMO_PROFILE, legacySprint);
    expect(migrated.months.length).toBeGreaterThanOrEqual(1);
    expect(migrated.months[0].weeks[0].daysGenerated).toBe(true);
    const firstDayTasks = migrated.months[0].weeks[0].days[0].tasks;
    expect(firstDayTasks.some((t) => t.done)).toBe(true);
  });
});
