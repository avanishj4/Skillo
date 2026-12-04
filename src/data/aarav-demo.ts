import type {
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export const AARAV_DEMO_PROFILE: StudentProfile = {
  id: "aarav-demo-01",
  name: "Aarav Sharma",
  stream: "ai-data",
  streamLabel: "AI & Data",
  focusTopic: "Python, NumPy",
  topics: ["Python", "NumPy"],
  includeProjects: true,
  includeHackathons: true,
  durationMonths: 3,
  goal: "Build real AI & Python projects and join my first hackathon",
  hoursPerWeek: 8,
  level: 2,
  skillCheckResults: {
    levelReached: 2,
    totalAnswered: 4,
    correctCount: 2,
    answers: [
      { questionId: "ai-1-1", level: 1, selectedIndex: 0, correct: true },
      { questionId: "ai-2-1", level: 2, selectedIndex: 0, correct: true },
      { questionId: "ai-3-1", level: 3, selectedIndex: 1, correct: false },
      { questionId: "ai-2-6", level: 2, selectedIndex: 2, correct: false },
    ],
  },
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
    why: "Picked for your AI & Data goal so your arrays and train/test splits never leak data.",
    resourceUrl: "https://numpy.org/doc/stable/user/absolute_beginners.html",
    estHours: 3,
    objectives: [
      "Read and reshape 2D NumPy arrays without shape mismatch errors.",
      "Predict the output shape of basic NumPy broadcasting operations.",
      "Split data into train and validation sets before fitting a scaler.",
    ],
    checklist: [
      { id: "aarav-learn-1", text: "Read the NumPy beginner guide on shapes and axes.", estMinutes: 20, done: false },
      { id: "aarav-learn-2", text: "Try reshaping a 1D array into (3, 4) in Python.", estMinutes: 20, done: false },
      { id: "aarav-learn-3", text: "Practise fitting StandardScaler on X_train only.", estMinutes: 25, done: false },
      { id: "aarav-learn-4", text: "Quiz yourself: write why leakage happens in 2 lines.", estMinutes: 15, done: false },
    ],
    resources: [
      { label: "NumPy Absolute Beginners", url: "https://numpy.org/doc/stable/user/absolute_beginners.html" },
      { label: "Scikit-Learn Common Pitfalls", url: "https://scikit-learn.org/stable/common_pitfalls.html" },
    ],
    doneWhen: "You can explain train/val splitting in 2 lines or share a working Python snippet.",
    status: "pending",
  },
  projectMilestone: {
    title: "College Attendance & Notes Q&A Micro-Tool",
    deliverable:
      "A small public GitHub repo that chunks lecture notes and flags subjects below 75% attendance.",
    steps: [
      "Create a clean public GitHub repo with a 5-line README explaining the problem.",
      "Write a Python or TypeScript parser that chunks sample lecture notes.",
      "Add an attendance percentage calculator with 75% threshold warning.",
      "Push working code + sample input/output screenshot or CLI log.",
    ],
    estHours: 4,
    checklist: [
      { id: "aarav-proj-1", text: "Set up a public GitHub repo with a short README.", estMinutes: 15, done: false },
      { id: "aarav-proj-2", text: "Build the note chunker and 75% attendance checker.", estMinutes: 60, done: false },
      { id: "aarav-proj-3", text: "Test with 2 sample subject files and fix edge cases.", estMinutes: 25, done: false },
      { id: "aarav-proj-4", text: "Document run steps in the README.", estMinutes: 15, done: false },
      { id: "aarav-proj-5", text: "Push your working code to GitHub.", estMinutes: 10, done: false },
    ],
    acceptanceCriteria: [
      "Public GitHub repo with a README explaining what the tool does.",
      "Working script that computes attendance % and flags < 75%.",
      "Sample input and output included in the repo.",
    ],
    stretchGoal: "Add a CLI flag that searches your chunked notes by keyword.",
    doneWhen: "Your public GitHub repo has working code, a README, and sample output.",
    status: "pending",
  },
  matchedOpportunity: {
    id: "unstop-ai-campus-sprint",
    title: "Campus AI Builder Sprint 2026",
    platform: "Unstop",
    deadline: "In 6 days",
    readinessPct: 78,
    fitReason:
      "Beginner-friendly Python + AI track; fits a weekend single-tool project.",
    url: "https://unstop.com/hackathons",
    source: "cache",
    tags: ["AI/ML", "Beginner", "Solo/Team"],
    beginnerFriendly: true,
    teamSize: "1-3",
    whoFor: "First-year and beginner college builders in India",
    whatToPrepare: "A 1-paragraph problem statement and a clean GitHub repo link.",
    checklist: [
      { id: "aarav-hack-1", text: "Read the Campus AI Builder Sprint rules and track list.", done: false },
      { id: "aarav-hack-2", text: "Pick one small campus problem to solve with your Week 1 script.", done: false },
      { id: "aarav-hack-3", text: "Invite 1–2 classmates if you want to build as a team.", done: false },
    ],
  },
};

export const AARAV_DEMO_LOGS: VerificationLog[] = [];
