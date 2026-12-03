export type TargetRole =
  | "AI/ML Engineer"
  | "Full-Stack AI Builder"
  | "Data & Analytics";

export type StreamId =
  | "ai-data"
  | "web-app"
  | "cybersecurity"
  | "core-engineering"
  | "not-sure";

export type SkillLevel = 1 | 2 | 3;

export interface SkillCheckAnswer {
  questionId: string;
  level: SkillLevel;
  selectedIndex: number;
  correct: boolean;
}

export interface SkillCheckResults {
  levelReached: SkillLevel;
  totalAnswered: number;
  correctCount: number;
  answers: SkillCheckAnswer[];
}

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
  stream?: StreamId;
  focusTopic?: string;
  goal?: string;
  hoursPerWeek?: number;
  level?: SkillLevel;
  skillCheckResults?: SkillCheckResults;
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

export interface PlanChecklistItem {
  id: string;
  text: string;
  estMinutes?: number;
  done: boolean;
  scheduledDate?: string;
}

export interface PlanResource {
  label: string;
  url: string;
}

export interface SkillTask {
  title: string;
  why: string;
  resourceUrl: string;
  estHours: number;
  objectives?: string[];
  checklist?: PlanChecklistItem[];
  resources?: PlanResource[];
  doneWhen?: string;
  status: TaskStatus;
  diffTag?: DiffTag;
  diffReason?: string;
}

export interface ProjectMilestone {
  title: string;
  deliverable: string;
  steps: string[];
  estHours: number;
  checklist?: PlanChecklistItem[];
  acceptanceCriteria?: string[];
  stretchGoal?: string;
  doneWhen?: string;
  status: TaskStatus;
  diffTag?: DiffTag;
  diffReason?: string;
}

export type OpportunityType = "hackathon" | "internship";
export type OpportunityPrepStatus = "saved" | "prepared" | "applied";

export interface SavedOpportunityEntry {
  id: string;
  type: OpportunityType;
  status: OpportunityPrepStatus;
  updatedAt: string;
}

export interface MatchedOpportunity {
  id: string;
  type?: OpportunityType;
  title: string;
  platform: string;
  deadline: string;
  deadlineAt?: string;
  eligibility?: string;
  format?: string;
  lastVerified?: string;
  readinessPct: number;
  fitReason: string;
  url: string;
  source: "cache" | "custom";
  tags?: string[];
  requiredSkills?: string[];
  beginnerFriendly?: boolean;
  teamSize?: string;
  whoFor?: string;
  whatToPrepare?: string;
  checklist?: PlanChecklistItem[];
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

export interface QuizAttemptQuestion {
  questionId: string;
  question: string;
  topic: string;
  level: SkillLevel;
  options: [string, string, string, string];
  selectedIndex: number;
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  correct: boolean;
}

export interface QuizAttempt {
  id: string;
  date: string;
  level: SkillLevel;
  topicLabel: string;
  score: number;
  total: number;
  durationMs: number;
  missedQuestions: QuizAttemptQuestion[];
  questions: QuizAttemptQuestion[];
}

export interface QuizHistoryStore {
  version: 1;
  attempts: QuizAttempt[];
}

export interface CompassState {
  profile: StudentProfile | null;
  sprint: WeeklySprint | null;
  logs: VerificationLog[];
  quizHistory?: QuizHistoryStore;
}

export interface ProbeQuestion {
  id: string;
  role: TargetRole;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface QuestionBankItem {
  id: string;
  stream: StreamId;
  level: SkillLevel;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface DiagnoseRequest {
  name?: string;
  stream?: StreamId;
  focusTopic?: string;
  goal?: string;
  hoursPerWeek?: number;
  level?: SkillLevel;
  skillCheckResults?: SkillCheckResults;
  targetRole?: TargetRole;
  weeklyHours?: number;
  academicMode?: AcademicMode;
  probeAnswers?: Record<string, number>;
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
