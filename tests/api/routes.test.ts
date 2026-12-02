import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST as diagnosePost } from "@/app/api/diagnose/route";
import { POST as replanPost } from "@/app/api/replan/route";
import { POST as verifyPost } from "@/app/api/verify/route";
import {
  GET as hackathonsGet,
  POST as hackathonsPost,
} from "@/app/api/hackathons/route";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";

function makeJsonReq(url: string, body: unknown, method = "POST"): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("stateless Next.js API routes", () => {
  it("POST /api/diagnose rejects invalid payload with 400", async () => {
    const res = await diagnosePost(
      makeJsonReq("http://localhost/api/diagnose", { targetRole: "Wizard" })
    );
    expect(res.status).toBe(400);
  });

  it("POST /api/diagnose returns profile, sprint, and mode on valid payload", async () => {
    const res = await diagnosePost(
      makeJsonReq("http://localhost/api/diagnose", {
        name: "Aarav",
        targetRole: "AI/ML Engineer",
        weeklyHours: 8,
        academicMode: "Normal Week",
        probeAnswers: { "aiml-1": 2, "aiml-2": 0, "aiml-3": 2 },
        githubUsername: "",
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.profile.targetRole).toBe("AI/ML Engineer");
    expect(data.sprint.weekNumber).toBe(1);
    expect(["live", "fallback"]).toContain(data.mode);
  });

  it("POST /api/replan rejects missing constraint with 400 and replans on valid input", async () => {
    const bad = await replanPost(
      makeJsonReq("http://localhost/api/replan", { profile: AARAV_DEMO_PROFILE })
    );
    expect(bad.status).toBe(400);

    const ok = await replanPost(
      makeJsonReq("http://localhost/api/replan", {
        profile: AARAV_DEMO_PROFILE,
        currentSprint: AARAV_DEMO_SPRINT,
        constraint: "Mid-sems next week — drop to 4 hrs",
        mode: "constraint",
      })
    );
    expect(ok.status).toBe(200);
    const data = await ok.json();
    expect(data.sprint.hoursBudget).toBeLessThanOrEqual(4);
    expect(data.sprint.skillTask.diffTag).toBeTruthy();
  });

  it("POST /api/verify rejects empty proofInput with 400 and handles invalid GitHub URL deterministically", async () => {
    const bad = await verifyPost(
      makeJsonReq("http://localhost/api/verify", {
        profile: AARAV_DEMO_PROFILE,
        sprint: AARAV_DEMO_SPRINT,
        milestoneType: "project",
        proofType: "github",
        proofInput: "   ",
      })
    );
    expect(bad.status).toBe(400);

    const invalidUrl = await verifyPost(
      makeJsonReq("http://localhost/api/verify", {
        profile: AARAV_DEMO_PROFILE,
        sprint: AARAV_DEMO_SPRINT,
        milestoneType: "project",
        proofType: "github",
        proofInput: "https://not-github.com/foo/bar",
      })
    );
    expect(invalidUrl.status).toBe(200);
    const invalidData = await invalidUrl.json();
    expect(invalidData.verdict).toBe("NEEDS_WORK");
    expect(invalidData.precheckStatus).toBe("INVALID_URL");

    const textOk = await verifyPost(
      makeJsonReq("http://localhost/api/verify", {
        profile: AARAV_DEMO_PROFILE,
        sprint: AARAV_DEMO_SPRINT,
        milestoneType: "project",
        proofType: "text",
        proofInput:
          "Built a Python script that parses lecture notes into 200-word chunks and flags attendance below 75%.",
      })
    );
    expect(textOk.status).toBe(200);
    const textData = await textOk.json();
    expect(textData.verdict).toBe("VERIFIED");
  });

  it("GET and POST /api/hackathons return curated hackathons", async () => {
    const getRes = await hackathonsGet();
    expect(getRes.status).toBe(200);
    const getData = await getRes.json();
    expect(getData.hackathons.length).toBeGreaterThanOrEqual(12);

    const postRes = await hackathonsPost(
      makeJsonReq("http://localhost/api/hackathons", {
        profile: AARAV_DEMO_PROFILE,
      })
    );
    expect(postRes.status).toBe(200);
    const postData = await postRes.json();
    expect(postData.hackathons.length).toBeGreaterThanOrEqual(12);
  });
});
