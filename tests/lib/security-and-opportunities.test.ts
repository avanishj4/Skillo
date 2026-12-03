import { describe, expect, it, beforeEach } from "vitest";
import {
  formatDeadlineLabel,
  formatExactDeadline,
  getDeadlineDays,
  isExpiredOpportunity,
  isUrgentDeadline,
} from "@/lib/copy";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/rate-limit";
import { loadCompassState, loadSavedOpportunities, type StorageAdapter } from "@/lib/storage";

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}
import { POST as aiHelpPost } from "@/app/api/ai-help/route";
import { POST as extractPost } from "@/app/api/opportunities/extract/route";

describe("opportunities deadline and expired handling", () => {
  const fixedNow = Date.parse("2026-12-03T12:00:00+05:30");

  it("marks past ISO deadlines as Closed and not urgent", () => {
    const expired = {
      deadline: "In 2 days",
      deadlineAt: "2026-12-02T23:59:00+05:30",
    };
    expect(isExpiredOpportunity(expired, fixedNow)).toBe(true);
    expect(formatDeadlineLabel(expired, fixedNow)).toBe("Closed");
    expect(isUrgentDeadline(expired, fixedNow)).toBe(false);
    expect(getDeadlineDays(expired, fixedNow)).toBe(-1);
  });

  it("computes urgent countdowns and exact timezone display for active ISO deadlines", () => {
    const active = {
      deadline: "In 2 days",
      deadlineAt: "2026-12-05T23:59:00+05:30",
    };
    expect(isExpiredOpportunity(active, fixedNow)).toBe(false);
    expect(isUrgentDeadline(active, fixedNow)).toBe(true);
    expect(formatDeadlineLabel(active, fixedNow)).toBe("Closes in 3 days");
    expect(formatExactDeadline(active)).toContain("2026");
  });
});

describe("localStorage schema validation and migration", () => {
  it("falls back safely on corrupted JSON or invalid schema", () => {
    const mem = createMemoryStorage();
    mem.setItem("compass_profile", "{not valid json");
    mem.setItem("compass_sprint", JSON.stringify({ broken: true }));
    mem.setItem("skillo_saved_opportunities", JSON.stringify([{ bad: 1 }]));

    const state = loadCompassState(mem);
    expect(state.profile).toBeNull();
    expect(state.sprint).toBeNull();
    expect(state.logs).toEqual([]);
    expect(loadSavedOpportunities(mem)).toEqual([]);
  });

  it("migrates legacy profile missing hoursPerWeek from weeklyHours", () => {
    const mem = createMemoryStorage();
    mem.setItem(
      "compass_profile",
      JSON.stringify({
        id: "legacy-1",
        name: "Riya",
        targetRole: "AI/ML Engineer",
        weeklyHours: 10,
        academicMode: "Normal Week",
        skillRadar: {
          logic: 50,
          mlFoundations: 40,
          projects: 30,
          shipping: 20,
          competition: 10,
        },
        diagnosedGaps: ["NumPy"],
      })
    );

    const state = loadCompassState(mem);
    expect(state.profile?.hoursPerWeek).toBe(10);
  });
});

describe("API rate limiting and Zod validation", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it("enforces per-IP sliding window rate limits", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("ip-1", 3, 60_000, t + i).allowed).toBe(true);
    }
    const blocked = checkRateLimit("ip-1", 3, 60_000, t + 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("rejects invalid image MIME types on /api/opportunities/extract", async () => {
    const req = new Request("http://localhost/api/opportunities/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: "AAAA",
        mimeType: "image/svg+xml",
      }),
    });
    const res = await extractPost(req);
    expect(res.status).toBe(400);
  });

  it("names all remaining tasks in Ask Skillo fallback when > 1 task remains", async () => {
    const req = new Request("http://localhost/api/ai-help", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "preset",
        prompt: "What should I focus on today?",
        context: {
          name: "Aarav",
          stream: "AI & Data",
          level: 2,
          goal: "Ship AI project",
          hoursPerWeek: 8,
          weekNumber: 1,
          focusTheme: "Foundations",
          learnTask: "NumPy",
          projectTitle: "Notes Tool",
          projectDeliverable: "GitHub repo",
          todayTasks: [
            { text: "Task Alpha", done: false, section: "Learn" },
            { text: "Task Beta", done: false, section: "Project" },
          ],
          progress: {
            overallPct: 10,
            learningPct: 20,
            projectsPct: 0,
            internshipsPct: 0,
            hackathonsPct: 0,
          },
          currentStreak: 0,
          matchedOpportunity: {
            title: "Sprint",
            platform: "Unstop",
            deadline: "In 5 days",
          },
          savedOpportunitiesCount: 1,
        },
      }),
    });
    const res = await aiHelpPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.answer.shortAnswer).toContain("Task Alpha");
    expect(data.answer.shortAnswer).toContain("Task Beta");
  });
});
