import type { ProbeQuestion, TargetRole } from "@/lib/types";

export const PROBE_BANK: Record<TargetRole, ProbeQuestion[]> = {
  "AI/ML Engineer": [
    {
      id: "aiml-1",
      role: "AI/ML Engineer",
      topic: "NumPy Broadcasting & Shapes",
      question:
        "If `a` has shape (3, 1) and `b` has shape (1, 4), what is the shape of `a + b` in NumPy?",
      options: ["(3, 1)", "(1, 4)", "(3, 4)", "ValueError: incompatible shapes"],
      correctIndex: 2,
    },
    {
      id: "aiml-2",
      role: "AI/ML Engineer",
      topic: "Train/Validation Split & Data Leakage",
      question:
        "When normalizing features with `StandardScaler`, when should `.fit()` be called?",
      options: [
        "On the entire dataset before splitting",
        "Only on the training split, then `.transform()` on val/test",
        "Separately `.fit_transform()` on train and test",
        "Only on the test split",
      ],
      correctIndex: 1,
    },
    {
      id: "aiml-3",
      role: "AI/ML Engineer",
      topic: "Python API & Prompt Structuring",
      question:
        "Why do production LLM apps request structured JSON schemas instead of free-form text?",
      options: [
        "JSON makes the model run 10x faster on GPUs",
        "It prevents the need for an API key",
        "It enforces deterministic fields so UI/state logic never breaks",
        "Free-form text cannot contain numbers",
      ],
      correctIndex: 2,
    },
  ],
  "Full-Stack AI Builder": [
    {
      id: "fsai-1",
      role: "Full-Stack AI Builder",
      topic: "Next.js Server vs Client Boundaries",
      question:
        "Where should `GEMINI_API_KEY` be read and used in a Next.js App Router app?",
      options: [
        "Inside a `'use client'` React component",
        "Inside `localStorage` so it persists",
        "Inside server-only Route Handlers or Server Actions",
        "In `NEXT_PUBLIC_GEMINI_API_KEY`",
      ],
      correctIndex: 2,
    },
    {
      id: "fsai-2",
      role: "Full-Stack AI Builder",
      topic: "HTTP Status & Rate-Limit Resilience",
      question:
        "When an upstream AI or GitHub API returns HTTP `429`, what is the safest UX pattern?",
      options: [
        "Infinite tight retry loop until it succeeds",
        "Crash with an unhandled 500 page",
        "Bounded single retry with a clean fallback or mode toggle",
        "Clear the user's form inputs immediately",
      ],
      correctIndex: 2,
    },
    {
      id: "fsai-3",
      role: "Full-Stack AI Builder",
      topic: "Git & Shipping Discipline",
      question:
        "What makes a GitHub repository credible as proof-of-work for a weekend project?",
      options: [
        "Forking a popular repo with zero new commits",
        "A working README, source files, and your own commits",
        "An empty repo with only a license file",
        "Keeping the repo private with no description",
      ],
      correctIndex: 1,
    },
  ],
  "Data & Analytics": [
    {
      id: "data-1",
      role: "Data & Analytics",
      topic: "Pandas Grouping & Aggregation",
      question:
        "Which Pandas method computes the mean `score` per `department` in a DataFrame `df`?",
      options: [
        "df.sort_values('department').mean()",
        "df.groupby('department')['score'].mean()",
        "df.pivot('score', 'department')",
        "df.filter('department').sum()",
      ],
      correctIndex: 1,
    },
    {
      id: "data-2",
      role: "Data & Analytics",
      topic: "Missing Data & Skewed Metrics",
      question:
        "When a dataset has extreme salary outliers, which central tendency metric is more robust?",
      options: ["Mean", "Median", "Range", "Variance"],
      correctIndex: 1,
    },
    {
      id: "data-3",
      role: "Data & Analytics",
      topic: "SQL Filtering vs Grouping",
      question:
        "In SQL, which clause filters aggregated groups *after* `GROUP BY`?",
      options: ["WHERE", "ORDER BY", "HAVING", "LIMIT"],
      correctIndex: 2,
    },
  ],
};

export function scoreProbeAnswers(
  role: TargetRole,
  answers: Record<string, number>
): { score: number; total: number; weakTopics: string[] } {
  const questions = PROBE_BANK[role];
  let score = 0;
  const weakTopics: string[] = [];

  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) {
      score += 1;
    } else {
      weakTopics.push(q.topic);
    }
  }

  return {
    score,
    total: questions.length,
    weakTopics,
  };
}
