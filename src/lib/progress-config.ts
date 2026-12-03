import type {
  SavedOpportunityEntry,
  SkillLevel,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

/**
 * Single configuration object governing Overall Progress weights.
 * Values sum to 1.00.
 */
export const PROGRESS_WEIGHTS = {
  learning: 0.35,
  projects: 0.3,
  internships: 0.2,
  hackathons: 0.15,
} as const;

export const LEVEL_MILESTONE_TARGETS: Record<SkillLevel, number> = {
  1: 2,
  2: 3,
  3: 4,
};

export interface ProgressAreaMetric {
  id: "overall" | "learning" | "projects" | "internships" | "hackathons";
  title: string;
  pct: number;
  statusWord: string;
  sentence: string;
  completed: number;
  total: number;
}

export interface ProgressSummary {
  overall: ProgressAreaMetric;
  learning: ProgressAreaMetric;
  projects: ProgressAreaMetric;
  internships: ProgressAreaMetric;
  hackathons: ProgressAreaMetric;
}

export function getStatusWord(pct: number, total: number): string {
  if (total === 0 && pct === 0) return "Empty";
  if (pct >= 85) return "Ready";
  if (pct >= 60) return "Strong";
  if (pct >= 35) return "Steady";
  if (pct > 0) return "Building";
  return "Starting";
}

export function computeProgressSummary(params: {
  profile: StudentProfile | null;
  sprint: WeeklySprint | null;
  logs: VerificationLog[];
  savedOpportunities: SavedOpportunityEntry[];
}): ProgressSummary {
  const level: SkillLevel = params.profile?.level ?? 1;

  // 1. Learning = completed roadmap checklist items / total for current level
  const learnChecklist = params.sprint?.skillTask.checklist ?? [];
  const learnTotal = learnChecklist.length;
  const learnDone = learnChecklist.filter((c) => c.done).length;
  const learningPct =
    learnTotal > 0 ? Math.round((learnDone / learnTotal) * 100) : 0;

  // 2. Projects = verified project milestones done / level milestone target
  const projectTarget = LEVEL_MILESTONE_TARGETS[level] ?? 3;
  const verifiedProjectLogs = params.logs.filter(
    (l) => l.milestoneType === "project" && l.verdict === "VERIFIED"
  ).length;
  const currentProjectVerified =
    params.sprint?.projectMilestone.status === "verified" ? 1 : 0;
  const projectDone = Math.min(
    projectTarget,
    Math.max(verifiedProjectLogs, currentProjectVerified)
  );
  const projectsPct = Math.round((projectDone / projectTarget) * 100);

  // 3. Internships = applied or prepared / saved internships
  const savedInternships = params.savedOpportunities.filter(
    (o) => o.type === "internship"
  );
  const preparedInternships = savedInternships.filter(
    (o) => o.status === "prepared" || o.status === "applied"
  ).length;
  const internshipsTotal = savedInternships.length;
  const internshipsPct =
    internshipsTotal > 0
      ? Math.round((preparedInternships / internshipsTotal) * 100)
      : 0;

  // 4. Hackathons = applied or prepared / saved hackathons
  const savedHackathons = params.savedOpportunities.filter(
    (o) => o.type === "hackathon"
  );
  const preparedHackathons = savedHackathons.filter(
    (o) => o.status === "prepared" || o.status === "applied"
  ).length;
  const hackathonsTotal = savedHackathons.length;
  const hackathonsPct =
    hackathonsTotal > 0
      ? Math.round((preparedHackathons / hackathonsTotal) * 100)
      : 0;

  // 5. Overall = weighted average from PROGRESS_WEIGHTS
  const overallPct = Math.round(
    learningPct * PROGRESS_WEIGHTS.learning +
      projectsPct * PROGRESS_WEIGHTS.projects +
      internshipsPct * PROGRESS_WEIGHTS.internships +
      hackathonsPct * PROGRESS_WEIGHTS.hackathons
  );

  return {
    overall: {
      id: "overall",
      title: "Overall progress",
      pct: overallPct,
      statusWord: getStatusWord(overallPct, 1),
      sentence:
        overallPct >= 75
          ? `You are tracking ahead for Level ${level}. Keep shipping consistently.`
          : overallPct > 0
            ? `Weighted across learning, projects, internships, and hackathons for Level ${level}.`
            : `Complete checklist steps, verify a project, or prep an opportunity to raise your score.`,
      completed: overallPct,
      total: 100,
    },
    learning: {
      id: "learning",
      title: "Learning",
      pct: learningPct,
      statusWord: getStatusWord(learningPct, learnTotal),
      sentence:
        learnTotal > 0
          ? `${learnDone} of ${learnTotal} roadmap items done for Level ${level}.`
          : `No learning checklist items in your active sprint yet.`,
      completed: learnDone,
      total: learnTotal,
    },
    projects: {
      id: "projects",
      title: "Projects",
      pct: projectsPct,
      statusWord: getStatusWord(projectsPct, projectTarget),
      sentence: `${projectDone} of ${projectTarget} verified project milestones shipped for Level ${level}.`,
      completed: projectDone,
      total: projectTarget,
    },
    internships: {
      id: "internships",
      title: "Internships",
      pct: internshipsPct,
      statusWord: getStatusWord(internshipsPct, internshipsTotal),
      sentence:
        internshipsTotal > 0
          ? `${preparedInternships} of ${internshipsTotal} saved internships prepared or applied.`
          : `Save an internship in Opportunities to track your prep here.`,
      completed: preparedInternships,
      total: internshipsTotal,
    },
    hackathons: {
      id: "hackathons",
      title: "Hackathons",
      pct: hackathonsPct,
      statusWord: getStatusWord(hackathonsPct, hackathonsTotal),
      sentence:
        hackathonsTotal > 0
          ? `${preparedHackathons} of ${hackathonsTotal} saved hackathons prepared or applied.`
          : `Save a hackathon in Opportunities to track your prep here.`,
      completed: preparedHackathons,
      total: hackathonsTotal,
    },
  };
}
