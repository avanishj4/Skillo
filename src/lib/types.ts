export type TargetRole =
  | "AI/ML Engineer"
  | "Full-Stack AI Builder"
  | "Data & Analytics";

export type AcademicMode =
  | "Normal Week"
  | "Mid-Sem Crunch"
  | "Lab/Exam Week";

export type DiffTag =
  | "KEPT"
  | "SCOPED_DOWN"
  | "SWAPPED"
  | "UPDATED"
  | "ADDED"
  | "DROPPED";

export type SprintMode = "live" | "fallback";

export type TaskStatus = "pending" | "verified" | "needs_work";

export interface SkillRadar {
  logic: number;
  mlFoundations: number;
  projects: number;
  shipping: number;
  competition: number;
}

export interface GitHubSummary {
  username: string;
  publicRepos: number;
  topLanguages: string[];
  hasReadme: boolean;
  tierLabel: "Day-0 Foundation Tier" | "Active Builder" | "Early Shipper";
}

export interface StudentProfile {
  id: string;
  name: string;
  collegeTier: string;
  year: string;
  targetRole: TargetRole;
  weeklyHours: number;
  academicMode: AcademicMode;
  githubUsername: string;
  githubSummary: GitHubSummary | null;
  skillRadar: SkillRadar;
  diagnosedGaps: string[];
}

export interface SkillTask {
  title: string;
  why: string;
  resourceUrl: string;
  estHours: number;
  status: TaskStatus;
  diffTag?: DiffTag;
  diffReason?: string;
}

export interface ProjectMilestone {
  title: string;
  deliverable: string;
  steps: string[];
  estHours: number;
  status: TaskStatus;
  diffTag?: DiffTag;
  diffReason?: string;
}

export interface MatchedOpportunity {
  id: string;
  title: string;
  platform: string;
  deadline: string;
  readinessPct: number;
  fitReason: string;
  url: string;
  source: "cache";
  tags?: string[];
  beginnerFriendly?: boolean;
  teamSize?: string;
  diffTag?: DiffTag;
  diffReason?: string;
}

export interface WeeklySprint {
  weekNumber: number;
  focusTheme: string;
  hoursBudget: number;
  mode: SprintMode;
  skillTask: SkillTask;
  projectMilestone: ProjectMilestone;
  matchedOpportunity: MatchedOpportunity;
}

export interface VerificationLog {
  id: string;
  weekNumber: number;
  milestoneType: "skill" | "project";
  proofType: "github" | "text";
  proofInput: string;
  verdict: "VERIFIED" | "NEEDS_WORK";
  feedback: string;
  radarDelta: Partial<SkillRadar>;
  verifiedAt: string;
}

export interface CompassState {
  profile: StudentProfile | null;
  sprint: WeeklySprint | null;
  logs: VerificationLog[];
}

export interface ProbeQuestion {
  id: string;
  role: TargetRole;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface DiagnoseRequest {
  name?: string;
  targetRole: TargetRole;
  weeklyHours: number;
  academicMode: AcademicMode;
  probeAnswers: Record<string, number>;
  githubUsername?: string;
}

export interface ReplanRequest {
  profile: StudentProfile;
  currentSprint: WeeklySprint;
  constraint: string;
  mode?: "constraint" | "week2" | "realign";
  pinnedOpportunity?: MatchedOpportunity;
  latestVerification?: VerificationLog | null;
}

export interface VerifyRequest {
  profile: StudentProfile;
  sprint: WeeklySprint;
  milestoneType: "skill" | "project";
  proofType: "github" | "text";
  proofInput: string;
}
