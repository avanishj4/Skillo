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

/** Supported multi-month commitment lengths on the onboarding and settings duration slider. */
export type CommitmentDuration = 1 | 3 | 6 | 9 | 12;

/** Task difficulty tier used by "Make it lighter" swapping and week-level adaptation. */
export type TaskDifficulty = "easy" | "medium" | "hard";

/** Reasons a student can pick when requesting a lighter day, stored to adapt future weeks. */
export type LighterReasonId =
  | "short_on_time"
  | "tired"
  | "too_hard"
  | "exams"
  | "other";

/** Concrete adjustments a student can combine in "Make it lighter" Option B. */
export type LighterChangeId =
  | "reduce_count"
  | "shorten_durations"
  | "swap_hard_for_easier"
  | "move_to_tomorrow"
  | "skip_optional";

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
  version?: 1;
  id: string;
  name: string;
  stream?: StreamId;
  focusTopic?: string;
  /** Multi-select topics chosen during v4 onboarding or roadmap editing. */
  topics?: string[];
  /** Whether hands-on build projects are interleaved inside the commitment budget. */
  includeProjects?: boolean;
  /** Whether hackathon prep is interleaved inside the commitment budget. */
  includeHackathons?: boolean;
  /** Total roadmap commitment duration in months (1, 3, 6, 9, or 12). */
  durationMonths?: CommitmentDuration;
  /** Derived display label for the student's stream (kept separate from their verbatim goal). */
  streamLabel?: string;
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
  version?: 1;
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
  topics?: string[];
  includeProjects?: boolean;
  includeHackathons?: boolean;
  durationMonths?: CommitmentDuration;
  /** Derived display label for the student's stream (kept separate from their verbatim goal). */
  streamLabel?: string;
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

/** Single actionable task inside a RoadmapDay, carrying difficulty and optional metadata for "Make it lighter". */
export interface RoadmapTask {
  id: string;
  text: string;
  section: "skill" | "project" | "hackathon";
  estMinutes: number;
  done: boolean;
  difficulty: TaskDifficulty;
  optional: boolean;
  /** Pre-computed simpler fallback used when swapping hard tasks for easier ones. */
  easierVariant?: {
    text: string;
    estMinutes: number;
  };
}

/** Single study day inside a RoadmapWeek (5 study days per week). */
export interface RoadmapDay {
  id: string;
  dayNumber: number;
  theme: string;
  tasks: RoadmapTask[];
}

/** Weekly milestone inside a RoadmapMonth; days are lazily generated when the week begins or opens. */
export interface RoadmapWeek {
  id: string;
  weekNumber: number;
  weekInMonth: number;
  goal: string;
  milestone: string;
  focusTopic: string;
  difficultyAdjustment?: "normal" | "easier";
  daysGenerated: boolean;
  days: RoadmapDay[];
}

/** Monthly phase grouping 4 weeks under a shared learning theme and goal. */
export interface RoadmapMonth {
  id: string;
  monthNumber: number;
  title: string;
  theme: string;
  goal: string;
  weeks: RoadmapWeek[];
}

/** Persisted adaptation history so repeated "too hard" selections soften upcoming weeks. */
export interface RoadmapAdaptationSignals {
  lighterReasons: Array<{
    reason: LighterReasonId;
    detail?: string;
    date: string;
  }>;
  tooHardCountInWeek: number;
}

/** Top-down persisted v4 Roadmap: Roadmap -> Months -> Weeks -> Days -> Tasks. */
export interface Roadmap {
  version?: 1;
  id: string;
  /** Student's verbatim goal preserved from onboarding or My Progress edits. */
  goal?: string;
  topics: string[];
  includeProjects: boolean;
  includeHackathons: boolean;
  durationMonths: CommitmentDuration;
  weeklyHours: number;
  totalHoursEstimate: number;
  level: SkillLevel;
  currentMonthIndex: number;
  currentWeekIndex: number;
  currentDayIndex: number;
  adaptationSignals: RoadmapAdaptationSignals;
  completed: boolean;
  months: RoadmapMonth[];
}

/** Metadata for a Portfolio file attachment; binary bytes live in IndexedDB under `id`. */
export interface PortfolioAttachmentMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  addedAt: string;
}

/** Lifecycle status for a student's portfolio project card. */
export type PortfolioProjectStatus = "in_progress" | "completed" | "shipped";

/** Portfolio project entry created manually or auto-prefilled from Home project verification. */
export interface PortfolioProjectItem {
  id: string;
  title: string;
  summary: string;
  status: PortfolioProjectStatus;
  repoUrl?: string;
  tags: string[];
  date: string;
  attachments: PortfolioAttachmentMeta[];
  sourceWeekNumber?: number;
  createdAt: string;
}

/** Portfolio hackathon entry tracking participation, outcome, built project, and proof files. */
export interface PortfolioHackathonItem {
  id: string;
  name: string;
  date: string;
  roleOrResult: string;
  projectBuilt?: string;
  repoUrl?: string;
  attachments: PortfolioAttachmentMeta[];
  createdAt: string;
}

/** Versioned Portfolio container stored in localStorage alongside IndexedDB attachment blobs. */
export interface PortfolioStore {
  version: 1;
  projects: PortfolioProjectItem[];
  hackathons: PortfolioHackathonItem[];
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
