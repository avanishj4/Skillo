import { NextRequest, NextResponse } from "next/server";
import { STREAM_META } from "@data/questions";
import { diagnoseAndPlan } from "@/lib/gemini";
import { fetchGitHubProfileSummary } from "@/lib/github";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { buildRoadmapOutline, projectActiveSprint } from "@/lib/roadmap";
import { DiagnoseRequestSchema } from "@/lib/schemas";
import { scoreProbeAnswers } from "@/data/probe-bank";
import type {
  AcademicMode,
  CommitmentDuration,
  SkillCheckResults,
  SkillLevel,
  StreamId,
  TargetRole,
} from "@/lib/types";

const VALID_ROLES: TargetRole[] = [
  "AI/ML Engineer",
  "Full-Stack AI Builder",
  "Data & Analytics",
];

const VALID_STREAMS: StreamId[] = [
  "ai-data",
  "web-app",
  "cybersecurity",
  "core-engineering",
  "not-sure",
];

const VALID_MODES: AcademicMode[] = [
  "Normal Week",
  "Mid-Sem Crunch",
  "Lab/Exam Week",
];

function streamToTargetRole(stream: StreamId): TargetRole {
  switch (stream) {
    case "web-app":
    case "cybersecurity":
      return "Full-Stack AI Builder";
    case "ai-data":
    case "core-engineering":
    case "not-sure":
    default:
      return "AI/ML Engineer";
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`diagnose:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = DiagnoseRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Invalid onboarding diagnostic payload.",
      },
      { status: 400 }
    );
  }
  const body = parsed.data;

  try {

  const stream =
    body.stream && VALID_STREAMS.includes(body.stream) ? body.stream : undefined;

  let targetRole: TargetRole | undefined;
  if (body.targetRole) {
    if (!VALID_ROLES.includes(body.targetRole)) {
      return NextResponse.json(
        {
          error:
            "targetRole must be one of: AI/ML Engineer, Full-Stack AI Builder, Data & Analytics",
        },
        { status: 400 }
      );
    }
    targetRole = body.targetRole;
  } else if (stream) {
    targetRole = streamToTargetRole(stream);
  }

  if (!targetRole) {
    return NextResponse.json(
      { error: "Either stream or valid targetRole is required" },
      { status: 400 }
    );
  }

  const rawHours = body.hoursPerWeek ?? body.weeklyHours;
  const weeklyHours =
    typeof rawHours === "number" && rawHours >= 1 && rawHours <= 40
      ? rawHours
      : null;

  if (weeklyHours === null) {
    return NextResponse.json(
      { error: "weeklyHours / hoursPerWeek must be a number between 1 and 40" },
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

  const probeResult = scoreProbeAnswers(targetRole, probeAnswers);
  const githubUsername =
    typeof body.githubUsername === "string" ? body.githubUsername.trim() : "";

  const githubSummary = githubUsername
    ? await fetchGitHubProfileSummary(githubUsername)
    : null;

  const level: SkillLevel | undefined =
    body.level === 1 || body.level === 2 || body.level === 3
      ? body.level
      : body.skillCheckResults?.levelReached;

  const focusTopic =
    typeof body.focusTopic === "string" && body.focusTopic.trim()
      ? body.focusTopic.trim()
      : undefined;

  const validDurations: CommitmentDuration[] = [1, 3, 6, 9, 12];
  const durationMonths: CommitmentDuration = validDurations.includes(
    body.durationMonths as CommitmentDuration
  )
    ? (body.durationMonths as CommitmentDuration)
    : 3;

  const rawTopics = Array.isArray(body.topics)
    ? body.topics
        .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        .map((t) => t.trim())
    : [];
  const topics =
    rawTopics.length > 0
      ? rawTopics
      : focusTopic && focusTopic.toLowerCase() !== "auto"
        ? focusTopic
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [targetRole];

  const includeProjects =
    typeof body.includeProjects === "boolean" ? body.includeProjects : true;
  const includeHackathons =
    typeof body.includeHackathons === "boolean" ? body.includeHackathons : true;

  const result = await diagnoseAndPlan({
    name: typeof body.name === "string" ? body.name : undefined,
    stream,
    focusTopic: focusTopic ?? topics.join(", "),
    goal: typeof body.goal === "string" ? body.goal.trim() : undefined,
    hoursPerWeek: weeklyHours,
    level,
    skillCheckResults: body.skillCheckResults as SkillCheckResults | undefined,
    targetRole,
    weeklyHours,
    academicMode,
    probeScore: body.skillCheckResults
      ? body.skillCheckResults.correctCount
      : probeResult.score,
    probeTotal: body.skillCheckResults
      ? body.skillCheckResults.totalAnswered
      : probeResult.total,
    weakTopics: probeResult.weakTopics,
    githubUsername,
    githubSummary,
  });

  const enrichedProfile = {
    ...result.profile,
    streamLabel: stream ? STREAM_META[stream].label : result.profile.streamLabel,
    goal:
      typeof body.goal === "string"
        ? body.goal.trim()
        : result.profile.goal ?? "",
    topics,
    includeProjects,
    includeHackathons,
    durationMonths,
    focusTopic: topics.join(", "),
  };

  const roadmap = buildRoadmapOutline({
    topics,
    includeProjects,
    includeHackathons,
    durationMonths,
    weeklyHours,
    level: enrichedProfile.level ?? level ?? 1,
    goal: enrichedProfile.goal,
    stream,
  });

  const activeSprint = projectActiveSprint(
    roadmap,
    result.sprint,
    enrichedProfile
  );

  return NextResponse.json(
    {
      ...result,
      profile: enrichedProfile,
      sprint: activeSprint,
      roadmap,
    },
    { status: 200 }
  );
  } catch {
    return NextResponse.json(
      { error: "Could not build your plan right now. Please try again." },
      { status: 500 }
    );
  }
}
