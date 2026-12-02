import type {
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export const AARAV_DEMO_PROFILE: StudentProfile = {
  id: "aarav-demo-01",
  name: "Aarav Sharma",
  collegeTier: "Tier-2 Engineering College (B.Tech CSE, Sem 2)",
  year: "1st Year",
  targetRole: "AI/ML Engineer",
  weeklyHours: 8,
  academicMode: "Normal Week",
  githubUsername: "aarav-builds-ai",
  githubSummary: {
    username: "aarav-builds-ai",
    publicRepos: 1,
    topLanguages: ["Python"],
    hasReadme: false,
    tierLabel: "Day-0 Foundation Tier",
  },
  skillRadar: {
    logic: 54,
    mlFoundations: 32,
    projects: 28,
    shipping: 35,
    competition: 40,
  },
  diagnosedGaps: [
    "NumPy Broadcasting & Shapes",
    "Train/Validation Split & Data Leakage",
    "Shipping documented public GitHub repositories",
  ],
};

export const AARAV_DEMO_SPRINT: WeeklySprint = {
  weekNumber: 1,
  focusTheme: "Python + NumPy Foundations -> Ship Notes/Attendance Micro-Tool",
  hoursBudget: 8,
  mode: "live",
  skillTask: {
    title: "NumPy Array Shapes & Clean Train/Val Splitting",
    why: "Your diagnostic probe flagged broadcasting and data-leakage gaps. Mastering vector shapes unlocks every ML pipeline.",
    resourceUrl: "https://numpy.org/doc/stable/user/absolute_beginners.html",
    estHours: 3,
    status: "pending",
  },
  projectMilestone: {
    title: "College Attendance & Notes Q&A Micro-Tool",
    deliverable:
      "Public GitHub repo with Python script or Next.js route that summarizes lecture notes and tracks attendance risk.",
    steps: [
      "Create a clean public GitHub repo with a 5-line README explaining the problem.",
      "Write a Python or TypeScript parser that chunks sample lecture notes.",
      "Add an attendance percentage calculator with 75% threshold warning.",
      "Push working code + sample input/output screenshot or CLI log.",
    ],
    estHours: 4,
    status: "pending",
  },
  matchedOpportunity: {
    id: "unstop-ai-campus-sprint",
    title: "Campus AI Builder Sprint 2026",
    platform: "Unstop",
    deadline: "In 6 days",
    readinessPct: 78,
    fitReason:
      "Beginner-friendly Python + Gemini track; matches a weekend single-tool deliverable.",
    url: "https://unstop.com/hackathons",
    source: "cache",
    tags: ["AI/ML", "Beginner", "Solo/Team"],
    beginnerFriendly: true,
    teamSize: "1-3",
  },
};

export const AARAV_DEMO_LOGS: VerificationLog[] = [];
