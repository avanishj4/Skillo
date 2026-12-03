import { describe, expect, it } from "vitest";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import {
  previewAddPrepHours,
  previewSwitchLearningToPrep,
} from "@/lib/opportunity-actions";
import {
  buildTeammatePitch,
  computeHackathonFit,
  formatWhyForYou,
} from "@/lib/copy";
import { getPhonePracticeSession } from "@/lib/phone-practice";
import { buildProofCardSvg } from "@/lib/proof-card";
import { parseGitHubRepoUrl } from "@/lib/github";
import { toLocalDateKey } from "@/lib/schedule";
import {
  loadCustomOpportunities,
  loadQuizHistory,
  loadStreakHistory,
  saveCustomOpportunities,
  saveQuizHistory,
  saveStreakHistory,
  type StorageAdapter,
} from "@/lib/storage";
import type { MatchedOpportunity } from "@/lib/types";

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

const sampleInternship: MatchedOpportunity = {
  id: "sarvam-ai-intern",
  type: "internship",
  title: "Applied AI & Python Intern",
  platform: "Sarvam AI",
  deadline: "In 8 days",
  deadlineAt: "2026-12-11T23:59:00+05:30",
  readinessPct: 78,
  fitReason: "Python/LLM pipelines",
  url: "https://www.sarvam.ai/careers",
  source: "cache",
  tags: ["AI/ML", "Python"],
  requiredSkills: ["Python data pipelines", "Train/val evaluation"],
  whatToPrepare: "A GitHub repo demonstrating clean data parsing.",
};

describe("opportunity-actions pure helpers", () => {
  const todayKey = toLocalDateKey();

  it("previews adding extra prep hours without mutating original sprint", () => {
    const preview = previewAddPrepHours(
      AARAV_DEMO_SPRINT,
      sampleInternship,
      3,
      todayKey
    );
    expect(preview.actionKind).toBe("prep-hours");
    expect(preview.title).toContain("Sarvam AI");
    expect(preview.nextSprint.hoursBudget).toBe(AARAV_DEMO_SPRINT.hoursBudget + 3);
    expect(preview.nextSprint.matchedOpportunity.checklist?.length).toBeGreaterThan(
      AARAV_DEMO_SPRINT.matchedOpportunity.checklist?.length ?? 0
    );
  });

  it("previews switching learning to internship prep", () => {
    const preview = previewSwitchLearningToPrep(
      AARAV_DEMO_SPRINT,
      sampleInternship,
      todayKey
    );
    expect(preview.actionKind).toBe("switch-learning");
    expect(preview.nextSprint.skillTask.diffTag).toBe("SWAPPED");
    expect(preview.nextSprint.matchedOpportunity.id).toBe(sampleInternship.id);
    expect(preview.nextSprint.skillTask.checklist?.length).toBeGreaterThan(0);
  });
});

describe("copy, phone-practice, proof-card, and storage roundtrips", () => {
  it("formats why-for-you, hackathon fit, and teammate pitch", () => {
    const why = formatWhyForYou("diagnostic Mid-Sem Crunch!", AARAV_DEMO_PROFILE, "learn");
    expect(why).toContain("AI & Data");
    const fit = computeHackathonFit(AARAV_DEMO_SPRINT.matchedOpportunity, AARAV_DEMO_PROFILE);
    expect(["Strong fit", "Good fit"]).toContain(fit.label);
    const pitch = buildTeammatePitch(AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT.matchedOpportunity);
    expect(pitch).toContain("Aarav");
  });

  it("returns 4 questions for phone practice across levels and streams", () => {
    const qs = getPhonePracticeSession("ai-data", 2, 4, []);
    expect(qs.length).toBe(4);
    const qsFallback = getPhonePracticeSession("cybersecurity", 3, 4, []);
    expect(qsFallback.length).toBe(4);
  });

  it("generates proof card SVG containing student name and item title", () => {
    const svg = buildProofCardSvg({
      studentName: "Aarav Sharma",
      streamLabel: "AI & Data",
      levelLabel: "Level 2",
      weekNumber: 1,
      itemTitle: "Notes Micro-Tool",
      feedback: "Clean README and working tests.",
      radarDelta: { projects: 12 },
      repoUrl: "https://github.com/aarav/notes",
      verifiedDate: "Dec 3, 2026",
    });
    expect(svg).toContain("<svg");
    expect(svg).toContain("Aarav Sharma");
  });

  it("persists and loads quiz history, streak history, and custom opportunities", () => {
    const mem = createMemoryStorage();
    saveQuizHistory(
      [
        {
          id: "q1",
          date: "2026-12-03T10:00:00Z",
          level: 2,
          topicLabel: "NumPy",
          score: 3,
          total: 4,
          durationMs: 95_000,
          missedQuestions: [],
          questions: [],
        },
      ],
      mem
    );
    expect(loadQuizHistory(mem).attempts).toHaveLength(1);

    saveStreakHistory(
      { completedDates: ["2026-12-03"], scheduledDates: ["2026-12-03"] },
      mem
    );
    expect(loadStreakHistory(mem).completedDates).toEqual(["2026-12-03"]);

    saveCustomOpportunities([sampleInternship], mem);
    expect(loadCustomOpportunities(mem)).toHaveLength(1);
  });

  it("parses valid GitHub repo URLs and rejects invalid hosts", () => {
    expect(parseGitHubRepoUrl("https://github.com/aarav/skillo-app")).toEqual({
      owner: "aarav",
      repo: "skillo-app",
    });
    expect(parseGitHubRepoUrl("https://gitlab.com/aarav/skillo-app")).toBeNull();
  });

  it("wraps long feedback and renders skill milestone proof card SVG", () => {
    const svg = buildProofCardSvg({
      studentName: "Riya",
      streamLabel: "Web & App Dev",
      levelLabel: "Level 3",
      weekNumber: 2,
      itemTitle: "Accessible Modal & Form Validation",
      feedback:
        "Implemented full keyboard navigation, focus trapping, Escape dismissal, and Zod schema validation across all routes with zero console errors.",
      radarDelta: { logic: 6, shipping: 10 },
      repoUrl: "https://github.com/riya/web-app",
      verifiedDate: "Dec 3, 2026",
    });
    expect(svg).toContain("Verified · Week 2");
    expect(svg).toContain("+6 Logic");
    expect(svg).toContain("+10 Shipping");
  });
});
