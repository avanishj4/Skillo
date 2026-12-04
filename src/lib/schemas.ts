import { z } from "zod";

export const ALLOWED_IMAGE_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;

/** 2 MB binary upload limit for images. */
export const MAX_IMAGE_FILE_BYTES = 2 * 1024 * 1024;

// ~2 MB binary image ≈ 2.8M base64 chars
export const MAX_IMAGE_BASE64_LENGTH = 2_800_000;

/**
 * Client-side validation for screenshot/photo uploads (PNG, JPEG, WebP up to 2 MB).
 */
export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: string } {
  const lowerName = file.name.toLowerCase().trim();
  const hasAllowedExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasAllowedMime = file.type
    ? ALLOWED_IMAGE_MIMES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIMES)[number]
      )
    : hasAllowedExt;

  if (!hasAllowedMime || (file.name && !hasAllowedExt && !file.type)) {
    return {
      valid: false,
      error: "Only PNG, JPEG, or WebP images are supported.",
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: "This image file appears to be empty.",
    };
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return {
      valid: false,
      error: "Image exceeds the 2 MB limit. Choose a smaller screenshot.",
    };
  }
  return { valid: true };
}

export const ImagePayloadSchema = z.object({
  imageBase64: z
    .string()
    .min(1)
    .max(MAX_IMAGE_BASE64_LENGTH, "Image exceeds 2 MB limit.")
    .regex(/^[A-Za-z0-9+/=\r\n]+$/, "Invalid base64 image encoding."),
  mimeType: z.enum(ALLOWED_IMAGE_MIMES, {
    message: "Only PNG, JPEG, or WebP images are supported.",
  }),
});

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  done: z.boolean().default(false),
  estMinutes: z.number().optional(),
  scheduledDate: z.string().optional(),
});

export const MatchedOpportunitySchema = z.object({
  id: z.string().min(1),
  type: z.enum(["hackathon", "internship"]).optional(),
  title: z.string().min(1),
  platform: z.string().min(1),
  deadline: z.string().min(1),
  deadlineAt: z.string().optional(),
  eligibility: z.string().optional(),
  format: z.string().optional(),
  lastVerified: z.string().optional(),
  readinessPct: z.number().min(0).max(100),
  fitReason: z.string(),
  url: z.string(),
  source: z.enum(["cache", "custom"]),
  tags: z.array(z.string()).optional(),
  requiredSkills: z.array(z.string()).optional(),
  beginnerFriendly: z.boolean().optional(),
  teamSize: z.string().optional(),
  whoFor: z.string().optional(),
  whatToPrepare: z.string().optional(),
  checklist: z.array(ChecklistItemSchema).optional(),
  diffTag: z
    .enum(["KEPT", "KEEP", "SCOPED_DOWN", "SWAPPED", "UPDATED", "ADDED", "DROPPED"])
    .transform((v) => (v === "KEEP" ? "KEPT" : v))
    .optional(),
  diffReason: z.string().optional(),
});

export const SkillRadarSchema = z.object({
  logic: z.number().min(0).max(100),
  mlFoundations: z.number().min(0).max(100),
  projects: z.number().min(0).max(100),
  shipping: z.number().min(0).max(100),
  competition: z.number().min(0).max(100),
});

export const StudentProfileSchema = z
  .object({
    version: z.literal(1).optional(),
    id: z.string().min(1),
    name: z.string().min(1),
    stream: z
      .enum(["ai-data", "web-app", "cybersecurity", "core-engineering", "not-sure"])
      .optional(),
    topics: z.array(z.string()).optional(),
    includeProjects: z.boolean().optional(),
    includeHackathons: z.boolean().optional(),
    durationMonths: z
      .union([
        z.literal(1),
        z.literal(3),
        z.literal(6),
        z.literal(9),
        z.literal(12),
      ])
      .optional(),
    streamLabel: z.string().optional(),
    goal: z.string().optional(),
    hoursPerWeek: z.number().min(1).max(40).optional(),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    targetRole: z.enum([
      "AI/ML Engineer",
      "Full-Stack AI Builder",
      "Data & Analytics",
    ]),
    weeklyHours: z.number().min(1).max(40),
    academicMode: z.enum(["Normal Week", "Mid-Sem Crunch", "Lab/Exam Week"]),
    collegeTier: z.string().default("Tier-2/3 Engineering College"),
    year: z.string().default("1st Year"),
    githubUsername: z.string().default(""),
    githubSummary: z
      .object({
        username: z.string(),
        publicRepos: z.number(),
        topLanguages: z.array(z.string()),
        hasReadme: z.boolean(),
        tierLabel: z.enum([
          "Day-0 Foundation Tier",
          "Active Builder",
          "Early Shipper",
        ]),
      })
      .nullable()
      .default(null),
    skillRadar: SkillRadarSchema,
    diagnosedGaps: z.array(z.string()),
  })
  .passthrough();

export const WeeklySprintSchema = z
  .object({
    version: z.literal(1).optional(),
    weekNumber: z.number().int().min(1),
    focusTheme: z.string(),
    hoursBudget: z.number().min(1).max(40),
    mode: z.enum(["live", "fallback"]),
    skillTask: z
      .object({
        title: z.string(),
        why: z.string(),
        resourceUrl: z.string(),
        estHours: z.number(),
        objectives: z.array(z.string()).optional(),
        checklist: z.array(ChecklistItemSchema).optional(),
        status: z.enum(["pending", "verified", "needs_work"]),
      })
      .passthrough(),
    projectMilestone: z
      .object({
        title: z.string(),
        deliverable: z.string(),
        steps: z.array(z.string()),
        estHours: z.number(),
        checklist: z.array(ChecklistItemSchema).optional(),
        status: z.enum(["pending", "verified", "needs_work"]),
      })
      .passthrough(),
    matchedOpportunity: MatchedOpportunitySchema,
  })
  .passthrough();

export const VerificationLogSchema = z
  .object({
    id: z.string().min(1),
    timestamp: z.string().optional(),
    weekNumber: z.number().int().min(1).default(1),
    milestoneType: z.enum(["skill", "project"]),
    proofType: z.enum(["github", "text"]),
    proofInput: z.string().default(""),
    verdict: z.enum(["VERIFIED", "NEEDS_WORK"]),
    feedback: z.string(),
    radarDelta: SkillRadarSchema.partial().default({}),
    verifiedAt: z.string().default(""),
  })
  .passthrough();

export const SavedOpportunityEntrySchema = z.object({
  id: z.string().min(1),
  type: z.enum(["hackathon", "internship"]),
  status: z.enum(["saved", "prepared", "applied"]),
  updatedAt: z.string(),
});

export const AiHelpRequestSchema = z.object({
  mode: z.enum(["preset", "chat"]).optional(),
  prompt: z.string().max(4000).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(30)
    .optional(),
  context: z
    .object({
      name: z.string().max(120),
      stream: z.string().max(120),
      level: z.number().min(1).max(3),
      goal: z.string().max(400),
      hoursPerWeek: z.number().min(1).max(40),
      weekNumber: z.number().int().min(1).max(52),
      focusTheme: z.string().max(300),
      learnTask: z.string().max(300),
      projectTitle: z.string().max(300),
      projectDeliverable: z.string().max(500),
      todayTasks: z
        .array(
          z.object({
            text: z.string().max(400),
            done: z.boolean(),
            section: z.string().max(80),
          })
        )
        .max(30),
      progress: z.object({
        overallPct: z.number().min(0).max(100),
        learningPct: z.number().min(0).max(100),
        projectsPct: z.number().min(0).max(100),
        internshipsPct: z.number().min(0).max(100),
        hackathonsPct: z.number().min(0).max(100),
      }),
      currentStreak: z.number().int().min(0).max(3650),
      matchedOpportunity: z.object({
        title: z.string().max(240),
        platform: z.string().max(120),
        deadline: z.string().max(120),
      }),
      savedOpportunitiesCount: z.number().int().min(0).max(500),
    })
    .optional(),
  imageBase64: z.string().max(MAX_IMAGE_BASE64_LENGTH).optional(),
  imageMimeType: z.string().max(64).optional(),
});

export const ExtractOpportunityRequestSchema = z.object({
  text: z.string().max(6000).optional(),
  imageBase64: z.string().max(MAX_IMAGE_BASE64_LENGTH).optional(),
  mimeType: z.string().max(64).optional(),
  kindHint: z.enum(["hackathon", "internship"]).optional(),
});

/** Validates persisted Roadmap tasks so corrupt storage never crashes Home. */
export const RoadmapTaskSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  section: z.enum(["skill", "project", "hackathon"]),
  estMinutes: z.number().min(1),
  done: z.boolean(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  optional: z.boolean(),
  easierVariant: z
    .object({
      text: z.string().min(1),
      estMinutes: z.number().min(1),
    })
    .optional(),
});

export const RoadmapDaySchema = z.object({
  id: z.string().min(1),
  dayNumber: z.number().int().min(1),
  theme: z.string(),
  tasks: z.array(RoadmapTaskSchema),
});

export const RoadmapWeekSchema = z.object({
  id: z.string().min(1),
  weekNumber: z.number().int().min(1),
  weekInMonth: z.number().int().min(1),
  goal: z.string(),
  milestone: z.string(),
  focusTopic: z.string(),
  difficultyAdjustment: z.enum(["normal", "easier"]).optional(),
  daysGenerated: z.boolean(),
  days: z.array(RoadmapDaySchema),
});

export const RoadmapMonthSchema = z.object({
  id: z.string().min(1),
  monthNumber: z.number().int().min(1),
  title: z.string(),
  theme: z.string(),
  goal: z.string(),
  weeks: z.array(RoadmapWeekSchema),
});

/** Top-level Roadmap schema guarding localStorage hydration. */
export const RoadmapSchema = z.object({
  version: z.literal(1).optional(),
  id: z.string().min(1),
  goal: z.string().optional(),
  topics: z.array(z.string()),
  includeProjects: z.boolean(),
  includeHackathons: z.boolean(),
  durationMonths: z.union([
    z.literal(1),
    z.literal(3),
    z.literal(6),
    z.literal(9),
    z.literal(12),
  ]),
  weeklyHours: z.number().min(1).max(40),
  totalHoursEstimate: z.number().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  currentMonthIndex: z.number().int().min(0),
  currentWeekIndex: z.number().int().min(0),
  currentDayIndex: z.number().int().min(0),
  adaptationSignals: z.object({
    lighterReasons: z.array(
      z.object({
        reason: z.enum(["short_on_time", "tired", "too_hard", "exams", "other"]),
        detail: z.string().optional(),
        date: z.string(),
      })
    ),
    tooHardCountInWeek: z.number().int().min(0),
  }),
  completed: z.boolean(),
  months: z.array(RoadmapMonthSchema),
});

export const PortfolioAttachmentMetaSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().min(0),
  addedAt: z.string(),
});

export const PortfolioProjectItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string(),
  status: z.enum(["in_progress", "completed", "shipped"]),
  repoUrl: z.string().optional(),
  tags: z.array(z.string()),
  date: z.string(),
  attachments: z.array(PortfolioAttachmentMetaSchema),
  sourceWeekNumber: z.number().int().min(1).optional(),
  createdAt: z.string(),
});

export const PortfolioHackathonItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  date: z.string(),
  roleOrResult: z.string(),
  projectBuilt: z.string().optional(),
  repoUrl: z.string().optional(),
  attachments: z.array(PortfolioAttachmentMetaSchema),
  createdAt: z.string(),
});

/** Portfolio metadata store schema stored in localStorage. */
export const PortfolioStoreSchema = z.object({
  version: z.literal(1),
  projects: z.array(PortfolioProjectItemSchema),
  hackathons: z.array(PortfolioHackathonItemSchema),
});

export const DiagnoseRequestSchema = z
  .object({
    name: z.string().max(120).optional(),
    stream: z
      .enum(["ai-data", "web-app", "cybersecurity", "core-engineering", "not-sure"])
      .optional(),
    focusTopic: z.string().max(300).optional(),
    topics: z.array(z.string().max(80)).max(20).optional(),
    includeProjects: z.boolean().optional(),
    includeHackathons: z.boolean().optional(),
    durationMonths: z
      .union([
        z.literal(1),
        z.literal(3),
        z.literal(6),
        z.literal(9),
        z.literal(12),
      ])
      .optional(),
    streamLabel: z.string().max(120).optional(),
    goal: z.string().max(400).optional(),
    hoursPerWeek: z.number().min(1).max(40).optional(),
    weeklyHours: z.number().min(1).max(40).optional(),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    skillCheckResults: z
      .object({
        levelReached: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        totalAnswered: z.number().int().min(0).max(50),
        correctCount: z.number().int().min(0).max(50),
        answers: z
          .array(
            z.object({
              questionId: z.string().max(80),
              level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
              selectedIndex: z.number().int().min(0).max(10),
              correct: z.boolean(),
            })
          )
          .max(50),
      })
      .optional(),
    targetRole: z
      .enum(["AI/ML Engineer", "Full-Stack AI Builder", "Data & Analytics"])
      .optional(),
    academicMode: z
      .enum(["Normal Week", "Mid-Sem Crunch", "Lab/Exam Week"])
      .optional(),
    probeAnswers: z
      .record(z.string().max(80), z.number().int().min(0).max(10))
      .optional(),
    githubUsername: z.string().max(60).optional(),
  })
  .refine((d) => Boolean(d.stream || d.targetRole), {
    message: "Either stream or valid targetRole is required",
  })
  .refine((d) => typeof (d.hoursPerWeek ?? d.weeklyHours) === "number", {
    message: "weeklyHours / hoursPerWeek must be a number between 1 and 40",
  });

export const ReplanRequestSchema = z.object({
  profile: StudentProfileSchema,
  currentSprint: WeeklySprintSchema,
  constraint: z.string().trim().min(1).max(600),
  mode: z.enum(["constraint", "week2", "realign"]).optional(),
  pinnedOpportunity: MatchedOpportunitySchema.optional(),
  latestVerification: VerificationLogSchema.nullable().optional(),
});

export const VerifyRequestSchema = z.object({
  profile: StudentProfileSchema,
  sprint: WeeklySprintSchema,
  milestoneType: z.enum(["skill", "project"]),
  proofType: z.enum(["github", "text"]),
  proofInput: z.string().trim().min(1).max(4000),
});

export const HackathonsRequestSchema = z.object({
  profile: StudentProfileSchema.optional(),
});

export const RoadmapWeekRequestSchema = z.object({
  roadmap: RoadmapSchema,
  monthIndex: z.number().int().min(0).max(24).default(0),
  weekIndex: z.number().int().min(0).max(12).default(0),
});

export const DiagnoseAiOutputSchema = z.object({
  diagnosedGaps: z.array(z.string().max(200)).max(12),
  skillRadar: SkillRadarSchema,
  focusTheme: z.string().min(1).max(300),
  skillTask: z.object({
    title: z.string().min(1).max(240),
    why: z.string().min(1).max(600),
    resourceUrl: z.string().max(500),
    estHours: z.number().min(0.5).max(40),
    objectives: z.array(z.string().max(300)).min(1).max(6),
    checklist: z
      .array(
        z.object({
          id: z.string().max(80),
          text: z.string().min(1).max(300),
          estMinutes: z.number().min(1).max(480).optional(),
        })
      )
      .min(1)
      .max(8),
    resources: z
      .array(
        z.object({
          label: z.string().min(1).max(120),
          url: z.string().max(500),
        })
      )
      .max(6),
    doneWhen: z.string().min(1).max(400),
  }),
  projectMilestone: z.object({
    title: z.string().min(1).max(240),
    deliverable: z.string().min(1).max(500),
    steps: z.array(z.string().max(300)).max(8),
    estHours: z.number().min(0.5).max(40),
    checklist: z
      .array(
        z.object({
          id: z.string().max(80),
          text: z.string().min(1).max(300),
          estMinutes: z.number().min(1).max(480).optional(),
        })
      )
      .min(1)
      .max(8),
    acceptanceCriteria: z.array(z.string().max(300)).min(1).max(6),
    stretchGoal: z.string().max(400),
    doneWhen: z.string().max(400),
  }),
  matchedOpportunityId: z.string().max(120),
  matchedFitReason: z.string().max(400),
  matchedReadinessPct: z.number().min(0).max(100),
  matchedWhoFor: z.string().max(300),
  matchedWhatToPrepare: z.string().max(400),
  matchedChecklist: z
    .array(
      z.object({
        id: z.string().max(80),
        text: z.string().min(1).max(300),
      })
    )
    .max(6),
});

export const ReplanAiOutputSchema = z.object({
  weekNumber: z.number().int().min(1).max(104),
  focusTheme: z.string().min(1).max(300),
  hoursBudget: z.number().min(1).max(40),
  skillTask: z.object({
    title: z.string().min(1).max(240),
    why: z.string().min(1).max(600),
    resourceUrl: z.string().max(500),
    estHours: z.number().min(0.5).max(40),
    diffTag: z.string().max(40),
    diffReason: z.string().max(400),
  }),
  projectMilestone: z.object({
    title: z.string().min(1).max(240),
    deliverable: z.string().min(1).max(500),
    steps: z.array(z.string().max(300)).max(8),
    estHours: z.number().min(0.5).max(40),
    diffTag: z.string().max(40),
    diffReason: z.string().max(400),
  }),
  matchedOpportunityId: z.string().max(120),
  matchedDiffTag: z.string().max(40),
  matchedDiffReason: z.string().max(400),
  matchedFitReason: z.string().max(400).optional(),
});

export const VerifyAiOutputSchema = z.object({
  verdict: z.enum(["VERIFIED", "NEEDS_WORK"]),
  feedback: z.string().min(1).max(1500),
  radarDelta: z
    .object({
      logic: z.number().min(0).max(30).optional(),
      mlFoundations: z.number().min(0).max(30).optional(),
      projects: z.number().min(0).max(30).optional(),
      shipping: z.number().min(0).max(30).optional(),
      competition: z.number().min(0).max(30).optional(),
    })
    .default({}),
});

export const ScoreHackathonsAiOutputSchema = z.object({
  scores: z
    .array(
      z.object({
        id: z.string().max(120),
        readinessPct: z.number().min(0).max(100),
        fitReason: z.string().max(400),
      })
    )
    .max(30),
});

export const AiPresetOutputSchema = z.object({
  shortAnswer: z.string().min(1).max(1200),
  steps: z.array(z.string().min(1).max(400)).min(1).max(8),
  whatToDoNext: z.string().min(1).max(500),
});

export const ExtractOpportunityAiOutputSchema = z.object({
  type: z.enum(["hackathon", "internship"]),
  title: z.string().min(1).max(200),
  platform: z.string().min(1).max(120),
  deadline: z.string().min(1).max(80),
  fitReason: z.string().min(1).max(400),
  url: z.string().max(500),
  requiredSkills: z.array(z.string().max(80)).max(10).optional(),
  whatToPrepare: z.string().max(500).optional(),
  whoFor: z.string().max(300).optional(),
});
