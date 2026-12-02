import { LEVEL_LABELS, STREAM_META } from "@data/questions";
import type {
  MatchedOpportunity,
  StudentProfile,
  VerificationLog,
} from "@/lib/types";

const JARGON_PATTERN =
  /diagnostic|mid-sem crunch|lab\/exam week|normal week|day-0 foundation tier|targets your/i;

const ROLE_PLAIN: Record<StudentProfile["targetRole"], string> = {
  "AI/ML Engineer": "AI & Data",
  "Full-Stack AI Builder": "Web & App Dev",
  "Data & Analytics": "Data & Analytics",
};

const STREAM_PLAIN: Record<NonNullable<StudentProfile["stream"]>, string> = {
  "ai-data": "AI & Data",
  "web-app": "Web & App Dev",
  cybersecurity: "Cybersecurity",
  "core-engineering": "Core Engineering",
  "not-sure": "general coding",
};

/**
 * Converts raw sprint/hackathon reasons into a plain, one-line
 * "Why this for you" sentence free of internal jargon or scenario labels.
 */
export function formatWhyForYou(
  rawText: string | undefined,
  profile: StudentProfile,
  kind: "learn" | "hackathon"
): string {
  const area = profile.stream
    ? STREAM_PLAIN[profile.stream]
    : ROLE_PLAIN[profile.targetRole] ?? "your goal";
  const hours = profile.hoursPerWeek ?? profile.weeklyHours;

  if (!rawText || JARGON_PATTERN.test(rawText)) {
    if (kind === "hackathon") {
      return `Fits your ${area} focus and ${hours} hrs/week pace.`;
    }
    return `Fits your ${area} goal and ${hours} hrs this week.`;
  }

  return rawText
    .replace(/\bMid-Sem Crunch\b/gi, "exam week")
    .replace(/\bLab\/Exam Week\b/gi, "busy lab week")
    .replace(/\bNormal Week\b/gi, "normal week")
    .replace(/\bdiagnostic\b/gi, "skill check")
    .replace(/!/g, ".");
}

/**
 * Derives a plain fit label from stream, level, and opportunity tags/beginner flag.
 */
export function computeHackathonFit(
  opp: MatchedOpportunity,
  profile: StudentProfile
): { label: "Strong fit" | "Good fit"; reason: string } {
  const level = profile.level ?? 1;
  const stream = profile.stream ?? "ai-data";
  const tags = (opp.tags ?? []).join(" ").toLowerCase();

  const streamMatches =
    (stream === "ai-data" && /ai|ml|data|python/.test(tags)) ||
    (stream === "web-app" && /web|next|react|app|ai/.test(tags)) ||
    (stream === "cybersecurity" && /sec|ctf|cloud/.test(tags)) ||
    (stream === "core-engineering" && /algo|dsa|system|open/.test(tags)) ||
    stream === "not-sure";

  const levelMatches = level === 1 ? opp.beginnerFriendly !== false : true;

  if (streamMatches && levelMatches) {
    return {
      label: "Strong fit",
      reason: "Fits your level and stream.",
    };
  }
  return {
    label: "Good fit",
    reason: "Fits your weekly schedule.",
  };
}

export function isUrgentDeadline(deadline: string): boolean {
  const lower = deadline.toLowerCase();
  if (/today|tomorrow/.test(lower)) return true;
  const match = lower.match(/\b([1-3])\s*day/);
  return Boolean(match);
}

export function getDeadlineDays(deadline: string): number {
  const lower = deadline.toLowerCase().trim();
  if (/today/.test(lower)) return 0;
  if (/tomorrow/.test(lower)) return 1;
  const match = lower.match(/(\d+)\s*day/);
  if (match) return Number(match[1]);
  const weekMatch = lower.match(/(\d+)\s*week/);
  if (weekMatch) return Number(weekMatch[1]) * 7;
  return 999;
}

export function formatDeadlineLabel(deadline: string): string {
  const trimmed = deadline.trim();
  if (/^in\s+\d+/i.test(trimmed)) {
    return `Closes ${trimmed.toLowerCase()}`;
  }
  if (/^closes/i.test(trimmed)) return trimmed;
  return `Closes: ${trimmed}`;
}

/**
 * Builds a crisp 3-line hackathon teammate pitch using only the student's
 * real profile, verified logs count, and hackathon details.
 */
export function buildTeammatePitch(
  profile: StudentProfile,
  hackathon: MatchedOpportunity,
  logs: readonly VerificationLog[] = []
): string {
  const name = profile.name.trim() || "Student";
  const stream = profile.stream ?? "not-sure";
  const level = profile.level ?? 1;

  const streamLabel = STREAM_META[stream].label;
  const levelLabel = LEVEL_LABELS[level];

  const verifiedCount = logs.filter((log) => log.verdict === "VERIFIED").length;
  const progressLine =
    verifiedCount > 0
      ? `Shipped ${verifiedCount} verified ${verifiedCount === 1 ? "project" : "projects"}`
      : "Starting Week 1 and ready to build";

  const deadlineLabel = formatDeadlineLabel(hackathon.deadline);

  return [
    `Hi, I'm ${name} (${streamLabel}, ${levelLabel}). ${progressLine}.`,
    `Joining ${hackathon.title} (${deadlineLabel}).`,
    "Looking for 1-2 teammates to build something simple.",
  ].join("\n");
}
