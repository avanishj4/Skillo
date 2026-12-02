import { NextRequest, NextResponse } from "next/server";
import { diagnoseAndPlan } from "@/lib/gemini";
import { fetchGitHubProfileSummary } from "@/lib/github";
import { scoreProbeAnswers } from "@/data/probe-bank";
import type { AcademicMode, DiagnoseRequest, TargetRole } from "@/lib/types";

const VALID_ROLES: TargetRole[] = [
  "AI/ML Engineer",
  "Full-Stack AI Builder",
  "Data & Analytics",
];

const VALID_MODES: AcademicMode[] = [
  "Normal Week",
  "Mid-Sem Crunch",
  "Lab/Exam Week",
];

export async function POST(req: NextRequest) {
  let body: Partial<DiagnoseRequest>;
  try {
    body = (await req.json()) as Partial<DiagnoseRequest>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.targetRole || !VALID_ROLES.includes(body.targetRole)) {
    return NextResponse.json(
      { error: "targetRole must be one of: AI/ML Engineer, Full-Stack AI Builder, Data & Analytics" },
      { status: 400 }
    );
  }

  const weeklyHours =
    typeof body.weeklyHours === "number" &&
    body.weeklyHours >= 3 &&
    body.weeklyHours <= 20
      ? body.weeklyHours
      : null;

  if (weeklyHours === null) {
    return NextResponse.json(
      { error: "weeklyHours must be a number between 3 and 20" },
      { status: 400 }
    );
  }

  const academicMode: AcademicMode =
    body.academicMode && VALID_MODES.includes(body.academicMode)
      ? body.academicMode
      : "Normal Week";

  const probeAnswers =
    body.probeAnswers && typeof body.probeAnswers === "object"
      ? body.probeAnswers
      : {};

  const probeResult = scoreProbeAnswers(body.targetRole, probeAnswers);
  const githubUsername =
    typeof body.githubUsername === "string" ? body.githubUsername.trim() : "";

  const githubSummary = githubUsername
    ? await fetchGitHubProfileSummary(githubUsername)
    : null;

  const result = await diagnoseAndPlan({
    name: typeof body.name === "string" ? body.name : undefined,
    targetRole: body.targetRole,
    weeklyHours,
    academicMode,
    probeScore: probeResult.score,
    probeTotal: probeResult.total,
    weakTopics: probeResult.weakTopics,
    githubUsername,
    githubSummary,
  });

  return NextResponse.json(result, { status: 200 });
}
