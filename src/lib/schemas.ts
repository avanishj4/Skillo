import { z } from "zod";

export const ALLOWED_IMAGE_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

// ~2 MB binary image ≈ 2.8M base64 chars
export const MAX_IMAGE_BASE64_LENGTH = 2_800_000;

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
  diffTag: z.enum(["KEEP", "SCOPED_DOWN", "SWAPPED", "ADDED"]).optional(),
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
    id: z.string().min(1),
    name: z.string().min(1),
    stream: z
      .enum(["ai-data", "web-app", "cybersecurity", "core-engineering", "not-sure"])
      .optional(),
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
    skillRadar: SkillRadarSchema,
    diagnosedGaps: z.array(z.string()),
  })
  .passthrough();

export const WeeklySprintSchema = z
  .object({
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
    timestamp: z.string(),
    milestoneType: z.enum(["skill", "project"]),
    proofType: z.enum(["github", "text"]),
    verdict: z.enum(["VERIFIED", "NEEDS_WORK"]),
    feedback: z.string(),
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
