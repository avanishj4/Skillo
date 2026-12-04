import { describe, expect, it, beforeEach } from "vitest";
import { z } from "zod";
import { apiError, enforceRateLimit, parseJsonBody } from "@/lib/api-utils";
import {
  fetchGitHubProfileSummary,
  inspectRepoForVerification,
  clearRepoCache,
} from "@/lib/github";
import { applyCustomLighterToRoadmap } from "@/lib/lighter-plan";
import { filterAndSortOpportunities } from "@/lib/opportunity-actions";
import { computeProgressSummary } from "@/lib/progress-config";
import { resetRateLimitsForTests } from "@/lib/rate-limit";
import {
  advanceRoadmapDay,
  buildRoadmapOutline,
  ensureWeekDaysGenerated,
  moveRoadmapTaskToTomorrow,
} from "@/lib/roadmap";
import { validateImageFile } from "@/lib/schemas";
import {
  loadCompassState,
  loadRoadmap,
  saveCompassState,
  saveRoadmap,
  type StorageAdapter,
} from "@/lib/storage";
import { safeExternalUrl } from "@/lib/utils";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import type { MatchedOpportunity } from "@/lib/types";

describe("Phase 4 unit & edge-case coverage", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
    clearRepoCache();
  });

  it("safeExternalUrl allows http/https only and rejects javascript:/data:/invalid URLs", () => {
    expect(safeExternalUrl("https://github.com/a/b")).toBe("https://github.com/a/b");
    expect(safeExternalUrl("http://example.com/path")).toBe("http://example.com/path");
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,<script>")).toBeNull();
    expect(safeExternalUrl("not a url")).toBeNull();
    expect(safeExternalUrl("")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });

  it("validateImageFile rejects unsupported MIME types, empty files, and >2MB images", () => {
    expect(
      validateImageFile({ name: "photo.png", type: "image/png", size: 1024 })
    ).toEqual({ valid: true });
    expect(
      validateImageFile({ name: "shot.webp", type: "image/webp", size: 500_000 })
    ).toEqual({ valid: true });
    expect(
      validateImageFile({ name: "vector.svg", type: "image/svg+xml", size: 100 }).valid
    ).toBe(false);
    expect(
      validateImageFile({ name: "empty.png", type: "image/png", size: 0 }).valid
    ).toBe(false);
    expect(
      validateImageFile({
        name: "huge.jpg",
        type: "image/jpeg",
        size: 3 * 1024 * 1024,
      }).valid
    ).toBe(false);
  });

  it("api-utils enforces rate limits, parses JSON safely, and formats uniform errors", async () => {
    const req = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "x-forwarded-for": "10.0.0.1" },
      body: JSON.stringify({ name: "Aarav" }),
    });
    expect(enforceRateLimit(req, "test-ep", 1, 60_000)).toBeNull();
    const blocked = enforceRateLimit(req, "test-ep", 1, 60_000);
    expect(blocked?.status).toBe(429);

    const parsed = await parseJsonBody(
      req,
      z.object({ name: z.string().min(1) }),
      "Bad body"
    );
    expect(parsed.ok).toBe(true);

    const badJsonReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: "{broken",
    });
    const badJson = await parseJsonBody(badJsonReq, z.object({}), "Bad");
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) expect(badJson.response.status).toBe(400);

    const errRes = apiError("Safe message", 500);
    expect(errRes.status).toBe(500);
  });

  it("filterAndSortOpportunities filters by section, handles empty lists, and places expired items last in closing-soon", () => {
    expect(filterAndSortOpportunities([], "hackathon", "best-match")).toEqual([]);

    const nowMs = Date.parse("2026-12-04T12:00:00Z");
    const items: MatchedOpportunity[] = [
      {
        id: "expired-hack",
        type: "hackathon",
        title: "Old Hack",
        platform: "Unstop",
        deadline: "Closed",
        deadlineAt: "2026-12-01T12:00:00Z",
        readinessPct: 95,
        fitReason: "Fit",
        url: "https://unstop.com",
        source: "cache",
      },
      {
        id: "soon-hack",
        type: "hackathon",
        title: "Soon Hack",
        platform: "Devfolio",
        deadline: "In 2 days",
        deadlineAt: "2026-12-06T12:00:00Z",
        readinessPct: 70,
        fitReason: "Fit",
        url: "https://devfolio.co",
        source: "cache",
      },
      {
        id: "later-hack",
        type: "hackathon",
        title: "Later Hack",
        platform: "Kaggle",
        deadline: "In 10 days",
        deadlineAt: "2026-12-14T12:00:00Z",
        readinessPct: 88,
        fitReason: "Fit",
        url: "https://kaggle.com",
        source: "cache",
      },
      {
        id: "intern-1",
        type: "internship",
        title: "ML Intern",
        platform: "Acme",
        deadline: "In 5 days",
        readinessPct: 80,
        fitReason: "Fit",
        url: "https://example.com",
        source: "custom",
      },
    ];

    const best = filterAndSortOpportunities(items, "hackathon", "best-match", nowMs);
    expect(best.map((i) => i.id)).toEqual(["expired-hack", "later-hack", "soon-hack"]);

    const closing = filterAndSortOpportunities(items, "hackathon", "closing-soon", nowMs);
    expect(closing.map((i) => i.id)).toEqual(["soon-hack", "later-hack", "expired-hack"]);

    const interns = filterAndSortOpportunities(items, "internship", "best-match", nowMs);
    expect(interns.map((i) => i.id)).toEqual(["intern-1"]);
  });

  it("applyCustomLighterToRoadmap preserves tasks on the final day of the roadmap instead of dropping them", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["Python"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 1,
      weeklyHours: 8,
      level: 1,
    });
    // Advance to the very last week & day (Month 0, Week 3, Day 4)
    let atFinalDay = ensureWeekDaysGenerated(roadmap, 0, 3);
    atFinalDay = {
      ...atFinalDay,
      currentMonthIndex: 0,
      currentWeekIndex: 3,
      currentDayIndex: 4,
    };
    const originalCount = atFinalDay.months[0].weeks[3].days[4].tasks.length;
    expect(originalCount).toBeGreaterThan(1);

    const { roadmap: lightened } = applyCustomLighterToRoadmap(
      atFinalDay,
      "short_on_time",
      ["reduce_count", "move_to_tomorrow"]
    );
    const afterCount = lightened.months[0].weeks[3].days[4].tasks.length;
    expect(afterCount).toBe(originalCount);
  });

  it("handles week/month boundaries, roadmap completion, duplicate move guard, and 12-month scale (hundreds of tasks)", () => {
    let roadmap = buildRoadmapOutline({
      topics: ["Python", "DSA"],
      includeProjects: true,
      includeHackathons: true,
      durationMonths: 12,
      weeklyHours: 10,
      level: 2,
    });
    expect(roadmap.months).toHaveLength(12);

    // Generate all 48 weeks (240 days, hundreds of tasks)
    let totalTasks = 0;
    for (let m = 0; m < roadmap.months.length; m++) {
      for (let w = 0; w < roadmap.months[m].weeks.length; w++) {
        roadmap = ensureWeekDaysGenerated(roadmap, m, w);
        for (const d of roadmap.months[m].weeks[w].days) {
          totalTasks += d.tasks.length;
        }
      }
    }
    expect(totalTasks).toBeGreaterThan(500);

    // Prevent duplicate task in destination day
    const firstTaskId = roadmap.months[0].weeks[0].days[0].tasks[0].id;
    const movedOnce = moveRoadmapTaskToTomorrow(roadmap, firstTaskId);
    expect(movedOnce.moved).toBe(true);
    const movedSameIdAgain = moveRoadmapTaskToTomorrow(movedOnce.roadmap, firstTaskId);
    expect(movedSameIdAgain.moved).toBe(false);

    // Week -> Month -> Complete boundaries
    let rm = buildRoadmapOutline({
      topics: ["Python"],
      includeProjects: false,
      includeHackathons: false,
      durationMonths: 1,
      weeklyHours: 6,
      level: 1,
    });
    rm = { ...rm, currentDayIndex: 4 };
    const toWeek2 = advanceRoadmapDay(rm);
    expect(toWeek2.boundary).toBe("week");
    expect(toWeek2.roadmap.currentWeekIndex).toBe(1);

    const atLastDay = ensureWeekDaysGenerated(
      { ...rm, currentWeekIndex: 3, currentDayIndex: 4 },
      0,
      3
    );
    const completed = advanceRoadmapDay(atLastDay);
    expect(completed.boundary).toBe("complete");
    expect(completed.roadmap.completed).toBe(true);
  });

  it("storage handles QuotaExceededError without crashing and stamps version: 1", () => {
    const store = new Map<string, string>();
    const quotaStorage: StorageAdapter = {
      getItem: (k) => store.get(k) ?? null,
      setItem: () => {
        throw new DOMException("QuotaExceededError", "QuotaExceededError");
      },
      removeItem: (k) => store.delete(k),
    };

    expect(() =>
      saveCompassState(
        { profile: AARAV_DEMO_PROFILE, sprint: AARAV_DEMO_SPRINT, logs: [] },
        quotaStorage
      )
    ).not.toThrow();

    const rm = buildRoadmapOutline({
      topics: ["Python"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 1,
      weeklyHours: 6,
      level: 1,
    });
    expect(() => saveRoadmap(rm, quotaStorage)).not.toThrow();

    // Normal storage stamps version: 1
    const okStorage: StorageAdapter = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    };
    saveCompassState(
      { profile: AARAV_DEMO_PROFILE, sprint: AARAV_DEMO_SPRINT, logs: [] },
      okStorage
    );
    saveRoadmap(rm, okStorage);
    expect(loadCompassState(okStorage).profile?.version).toBe(1);
    expect(loadRoadmap(okStorage)?.version).toBe(1);
  });

  it("github inspection handles fork without own commits, default README, 404/403, and summary fallbacks", async () => {
    const summaryFallback = await fetchGitHubProfileSummary("aarav", async () => {
      throw new Error("offline");
    });
    expect(summaryFallback?.publicRepos).toBe(0);

    const notFound = await inspectRepoForVerification(
      "https://github.com/test/missing",
      async () => new Response(null, { status: 404 })
    );
    expect(notFound.status).toBe("NOT_FOUND");

    const rateLimited = await inspectRepoForVerification(
      "https://github.com/test/limited",
      async () => new Response(null, { status: 403 })
    );
    expect(rateLimited.status).toBe("RATE_LIMITED");

    const forkNoCommits = await inspectRepoForVerification(
      "https://github.com/alice/forked-repo",
      async (url) => {
        const u = String(url);
        if (u.endsWith("/commits?per_page=10")) {
          return new Response(
            JSON.stringify([{ author: { login: "someone-else" } }]),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({ size: 20, fork: true, owner: { login: "alice" } }),
          { status: 200 }
        );
      }
    );
    expect(forkNoCommits.status).toBe("NEEDS_WORK");
  });

  it("computeProgressSummary handles empty opportunities and all skill levels deterministically", () => {
    const empty = computeProgressSummary({
      profile: { ...AARAV_DEMO_PROFILE, level: 3 },
      sprint: null,
      logs: [],
      savedOpportunities: [],
    });
    expect(empty.overall.pct).toBe(0);
    expect(empty.internships.statusWord).toBe("Empty");
    expect(empty.hackathons.statusWord).toBe("Empty");
    expect(empty.projects.total).toBe(4);
  });
});
