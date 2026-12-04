/**
 * Top-down Skillo v4 Roadmap engine:
 * Roadmap -> Months (theme + goal) -> Weeks (goal + milestone) -> Days (tasks with minutes & difficulty).
 * Months and weeks are generated at onboarding; daily tasks are lazily generated per week to keep
 * onboarding fast and client storage lean.
 */

import hackathonsCache from "@data/hackathons-cache.json";
import type {
  CommitmentDuration,
  MatchedOpportunity,
  PlanChecklistItem,
  Roadmap,
  RoadmapDay,
  RoadmapMonth,
  RoadmapTask,
  RoadmapWeek,
  SkillLevel,
  StreamId,
  StudentProfile,
  TaskDifficulty,
  WeeklySprint,
} from "@/lib/types";

const DAYS_PER_WEEK = 5;
const WEEKS_PER_MONTH = 4;

interface TopicPhaseTemplate {
  monthTitleSuffix: string;
  monthGoal: string;
  weekGoals: [string, string, string, string];
  dayTemplates: Array<{
    theme: string;
    tasks: Array<{
      text: string;
      easierText: string;
      difficulty: TaskDifficulty;
      optional: boolean;
      weight: number;
    }>;
  }>;
}

const TOPIC_TEMPLATES: Record<string, TopicPhaseTemplate> = {
  "C++": {
    monthTitleSuffix: "C++ Core & Memory",
    monthGoal: "Write clean, fast C++ using STL, references, and classes.",
    weekGoals: [
      "Master syntax, references, and STL vectors",
      "Use maps, sets, and custom comparators cleanly",
      "Understand pointers, memory, and classes",
      "Build a fast C++ command-line utility",
    ],
    dayTemplates: [
      {
        theme: "Syntax & STL containers",
        tasks: [
          {
            text: "Practice vector, string, and range-loop basics in C++",
            easierText: "Review vector basics with 2 short C++ examples",
            difficulty: "easy",
            optional: false,
            weight: 0.35,
          },
          {
            text: "Solve 3 problems using unordered_map frequency counts",
            easierText: "Solve 1 problem using unordered_map",
            difficulty: "medium",
            optional: false,
            weight: 0.45,
          },
          {
            text: "Write a clean helper header with const references",
            easierText: "Trace one pass-by-reference example",
            difficulty: "hard",
            optional: true,
            weight: 0.2,
          },
        ],
      },
      {
        theme: "Sorting & pointers",
        tasks: [
          {
            text: "Write a custom comparator with std::sort on structs",
            easierText: "Sort a vector of numbers and pairs with std::sort",
            difficulty: "medium",
            optional: false,
            weight: 0.4,
          },
          {
            text: "Trace stack vs heap allocation and smart pointers",
            easierText: "Draw a small diagram of pointers and references",
            difficulty: "hard",
            optional: false,
            weight: 0.4,
          },
          {
            text: "Document edge cases in a short C++ notes file",
            easierText: "Write 3 bullet notes on what tripped you up",
            difficulty: "easy",
            optional: true,
            weight: 0.2,
          },
        ],
      },
    ],
  },
  DSA: {
    monthTitleSuffix: "Data Structures & Algorithms",
    monthGoal: "Recognise patterns quickly and solve timed coding problems.",
    weekGoals: [
      "Lock in arrays, hashing, and two-pointer patterns",
      "Build fluency in sliding window, stacks, and queues",
      "Master recursion, trees, and breadth-first search",
      "Practice timed mixed problem sets and dry runs",
    ],
    dayTemplates: [
      {
        theme: "Patterns & complexity",
        tasks: [
          {
            text: "Dry-run 2 two-pointer problems on paper before coding",
            easierText: "Dry-run 1 two-pointer example step by step",
            difficulty: "easy",
            optional: false,
            weight: 0.3,
          },
          {
            text: "Implement and test 2 sliding-window solutions with O(n) time",
            easierText: "Implement 1 fixed-size sliding window problem",
            difficulty: "hard",
            optional: false,
            weight: 0.5,
          },
          {
            text: "Log time and space complexity for each solved problem",
            easierText: "Note Big-O time for today's solution",
            difficulty: "easy",
            optional: true,
            weight: 0.2,
          },
        ],
      },
      {
        theme: "Trees, recursion & review",
        tasks: [
          {
            text: "Trace BFS and DFS traversal on a sample tree",
            easierText: "Trace pre-order tree traversal on 5 nodes",
            difficulty: "medium",
            optional: false,
            weight: 0.4,
          },
          {
            text: "Solve 2 medium recursion or stack problems without hints",
            easierText: "Solve 1 starter stack problem with test cases",
            difficulty: "hard",
            optional: false,
            weight: 0.4,
          },
          {
            text: "Re-solve one missed problem from earlier this week",
            easierText: "Re-read your cleanest solution from yesterday",
            difficulty: "easy",
            optional: true,
            weight: 0.2,
          },
        ],
      },
    ],
  },
  Python: {
    monthTitleSuffix: "Python Foundations & Scripting",
    monthGoal: "Write idiomatic Python scripts with tests and clean modules.",
    weekGoals: [
      "Master lists, dicts, functions, and virtual environments",
      "Work with JSON, CSV files, and error handling",
      "Build reusable classes and pytest unit checks",
      "Ship an automated Python CLI tool on GitHub",
    ],
    dayTemplates: [
      {
        theme: "Data structures & scripts",
        tasks: [
          {
            text: "Write list and dict comprehensions for data cleanup",
            easierText: "Write 2 short Python loops over a list and dict",
            difficulty: "easy",
            optional: false,
            weight: 0.35,
          },
          {
            text: "Parse a real JSON file and handle missing keys safely",
            easierText: "Read a small JSON dict using .get() defaults",
            difficulty: "medium",
            optional: false,
            weight: 0.45,
          },
          {
            text: "Add 2 quick pytest assertions for your helper functions",
            easierText: "Print and verify 2 expected outputs",
            difficulty: "medium",
            optional: true,
            weight: 0.2,
          },
        ],
      },
    ],
  },
};

function getDayThemesForTopic(topic: string): string[] {
  const lower = topic.toLowerCase();
  if (/ai|ml|machine\s*learning|deep\s*learning|data\s*science/.test(lower)) {
    return [
      "Linear regression intuition",
      "Train/test split and data leakage",
      "Feature scaling and baseline models",
      "Your first evaluation notebook",
      "Error analysis and model tuning",
    ];
  }
  if (/c\+\+|cpp/.test(lower)) {
    return [
      "Vectors, strings, and references",
      "Maps, sets, and frequency counting",
      "Custom sorting and comparators",
      "Pointers, stack, and heap memory",
      "Classes and clean C++ CLI build",
    ];
  }
  if (/dsa|algorithm|data\s*structure/.test(lower)) {
    return [
      "Two-pointer array patterns",
      "Sliding window and prefix sums",
      "Stacks, queues, and monotonic tricks",
      "Recursion and tree traversals",
      "Timed mixed drills and complexity",
    ];
  }
  if (/python/.test(lower)) {
    return [
      "Lists, dicts, and comprehensions",
      "JSON, CSV files, and error handling",
      "Clean functions and modules",
      "Writing pytest unit assertions",
      "Shipping a Python CLI script",
    ];
  }
  if (/react|next|javascript|typescript|web/.test(lower)) {
    return [
      `${topic} components and state`,
      `Handling events and async data in ${topic}`,
      `Form validation and edge states`,
      `Testing ${topic} UI interactions`,
      `Shipping a responsive ${topic} feature`,
    ];
  }
  if (/sql|database/.test(lower)) {
    return [
      "SELECT, filtering, and sorting",
      "GROUP BY and aggregate summaries",
      "INNER and LEFT JOIN patterns",
      "Subqueries, CTEs, and window basics",
      "Querying a realistic dataset",
    ];
  }
  if (/security|cyber|linux|networking|bash/.test(lower)) {
    return [
      `${topic} command-line essentials`,
      `Inspecting requests, ports, and logs`,
      `Common vulnerabilities and input checks`,
      `Automating checks with a short script`,
      `Hardening a sample service`,
    ];
  }
  return [
    `${topic} mental model and setup`,
    `Hands-on ${topic} guided drills`,
    `Common ${topic} patterns and pitfalls`,
    `Applying ${topic} to a mini-build`,
    `Reviewing edge cases in ${topic}`,
  ];
}

/**
 * Ensures no two consecutive days in a week share the same theme text,
 * regenerating any duplicate with a specific topic-grounded fallback.
 */
export function validateConsecutiveDayThemes(
  days: RoadmapDay[],
  topic: string
): RoadmapDay[] {
  const pool = getDayThemesForTopic(topic);
  return days.map((day, idx) => {
    if (idx === 0) return day;
    const prevTheme = days[idx - 1]?.theme?.trim().toLowerCase();
    const curTheme = day.theme.trim().toLowerCase();
    if (curTheme && curTheme !== prevTheme) return day;
    const replacement =
      pool.find((candidate) => candidate.toLowerCase() !== prevTheme) ??
      `${topic}: Day ${day.dayNumber} practice`;
    return { ...day, theme: replacement };
  });
}

function getTemplateForTopic(topic: string): TopicPhaseTemplate {
  const exact = TOPIC_TEMPLATES[topic];
  if (exact) return exact;
  const lower = topic.toLowerCase();
  const matchedKey = Object.keys(TOPIC_TEMPLATES).find(
    (k) => k.toLowerCase() === lower
  );
  if (matchedKey) return TOPIC_TEMPLATES[matchedKey];

  const themes = getDayThemesForTopic(topic);
  return {
    monthTitleSuffix: `${topic} Fluency`,
    monthGoal: `Build practical confidence in ${topic} through guided drills and small builds.`,
    weekGoals: [
      `Learn core ${topic} concepts and setup`,
      `Practice ${topic} patterns with small exercises`,
      `Apply ${topic} to a focused mini-deliverable`,
      `Review ${topic} edge cases and consolidate notes`,
    ],
    dayTemplates: themes.map((theme, idx) => ({
      theme,
      tasks: [
        {
          text: `Study ${theme.toLowerCase()} and run 2 short examples`,
          easierText: `Read a 10-minute primer on ${theme.toLowerCase()}`,
          difficulty: "easy",
          optional: false,
          weight: 0.35,
        },
        {
          text: `Complete a hands-on ${topic} exercise on ${theme.toLowerCase()}`,
          easierText: `Modify a starter snippet for ${theme.toLowerCase()}`,
          difficulty: idx % 2 === 0 ? "medium" : "hard",
          optional: false,
          weight: 0.45,
        },
        {
          text: `Write 2 short notes on ${theme.toLowerCase()}`,
          easierText: `Write 1 takeaway from today's ${topic} session`,
          difficulty: "easy",
          optional: true,
          weight: 0.2,
        },
      ],
    })),
  };
}

/**
 * Formats the live one-line commitment caption under the duration/hours sliders.
 * Uses 4 weeks per month rounded to the nearest 5 hours (e.g. 6m x 8h -> ~190 hours).
 */
export function formatCommitmentSummary(
  durationMonths: CommitmentDuration,
  weeklyHours: number
): string {
  const rawHours = durationMonths * WEEKS_PER_MONTH * weeklyHours;
  const approxHours = Math.max(5, Math.round(rawHours / 5) * 5);
  const monthWord = durationMonths === 1 ? "month" : "months";
  return `${durationMonths} ${monthWord}, ${weeklyHours} hrs/week, about ${approxHours} hours in total`;
}

export function computeTotalCommitmentHours(
  durationMonths: CommitmentDuration,
  weeklyHours: number
): number {
  return Math.max(5, Math.round((durationMonths * WEEKS_PER_MONTH * weeklyHours) / 5) * 5);
}

/**
 * Generates 5 study days (Day 1..Day 5) for a given week, sized to weeklyHours/5
 * and softened when adaptation signals show repeated "too hard" selections.
 */
export function generateDaysForWeek(params: {
  monthNumber: number;
  week: RoadmapWeek;
  weeklyHours: number;
  level: SkillLevel;
  includeProjects: boolean;
  includeHackathons: boolean;
  forceEasier?: boolean;
}): RoadmapDay[] {
  const { monthNumber, week, weeklyHours, level, includeProjects, includeHackathons, forceEasier } =
    params;

  const baseDailyMinutes = Math.max(30, Math.round((weeklyHours * 60) / DAYS_PER_WEEK));
  const targetDailyMinutes = forceEasier
    ? Math.max(25, Math.round((baseDailyMinutes * 0.75) / 5) * 5)
    : baseDailyMinutes;

  const tpl = getTemplateForTopic(week.focusTopic);
  const distinctThemes = getDayThemesForTopic(week.focusTopic);
  const isProjectWeek =
    includeProjects && (week.weekInMonth === 4 || week.milestone.toLowerCase().includes("project"));
  const isHackathonWeek =
    includeHackathons && week.milestone.toLowerCase().includes("hackathon");

  const rawDays: RoadmapDay[] = Array.from({ length: DAYS_PER_WEEK }, (_, idx) => {
    const dayNumber = idx + 1;
    const dayTpl = tpl.dayTemplates[idx % tpl.dayTemplates.length];
    const specificTheme =
      distinctThemes[idx] ?? dayTpl.theme ?? `${week.focusTopic} practice`;

    const tasks: RoadmapTask[] = dayTpl.tasks.map((raw, tIdx) => {
      const scaledMinutes = Math.max(
        10,
        Math.round((targetDailyMinutes * raw.weight) / 5) * 5
      );
      const difficulty: TaskDifficulty = forceEasier
        ? raw.difficulty === "hard"
          ? "medium"
          : "easy"
        : level === 1 && raw.difficulty === "hard"
          ? "medium"
          : raw.difficulty;

      const text = forceEasier ? raw.easierText : raw.text;
      return {
        id: `m${monthNumber}-w${week.weekNumber}-d${dayNumber}-t${tIdx + 1}`,
        text,
        section: "skill",
        estMinutes: scaledMinutes,
        done: false,
        difficulty,
        optional: raw.optional,
        easierVariant: {
          text: raw.easierText,
          estMinutes: Math.max(10, Math.round((scaledMinutes * 0.65) / 5) * 5),
        },
      };
    });

    // Inject project build step inside Day 3 & Day 5 when projects are active
    if ((isProjectWeek || includeProjects) && (dayNumber === 3 || dayNumber === 5)) {
      const projMinutes = Math.max(15, Math.round((targetDailyMinutes * 0.35) / 5) * 5);
      tasks.push({
        id: `m${monthNumber}-w${week.weekNumber}-d${dayNumber}-proj`,
        text:
          dayNumber === 3
            ? `Build ${week.focusTopic} mini-project: core module`
            : `Test, document, and push ${week.focusTopic} milestone to GitHub`,
        section: "project",
        estMinutes: projMinutes,
        done: false,
        difficulty: forceEasier ? "easy" : "medium",
        optional: false,
        easierVariant: {
          text: `Write a small working prototype for ${week.focusTopic}`,
          estMinutes: Math.max(15, Math.round((projMinutes * 0.7) / 5) * 5),
        },
      });
    }

    // Inject hackathon prep inside Day 4 when hackathons track is active
    if (isHackathonWeek && dayNumber === 4) {
      tasks.push({
        id: `m${monthNumber}-w${week.weekNumber}-d${dayNumber}-hack`,
        text: "Draft a 1-page hackathon pitch and scope MVP features",
        section: "hackathon",
        estMinutes: 25,
        done: false,
        difficulty: "easy",
        optional: true,
        easierVariant: {
          text: "Jot down 3 bullet points for a weekend project idea",
          estMinutes: 15,
        },
      });
    }

    return {
      id: `m${monthNumber}-w${week.weekNumber}-d${dayNumber}`,
      dayNumber,
      theme:
        isProjectWeek && dayNumber === 5
          ? `Ship ${week.focusTopic} milestone`
          : isHackathonWeek && dayNumber === 4
            ? "Hackathon sprint prep"
            : specificTheme,
      tasks,
    };
  });

  return validateConsecutiveDayThemes(rawDays, week.focusTopic);
}

function buildMonthsSkeleton(params: {
  topics: string[];
  includeProjects: boolean;
  includeHackathons: boolean;
  durationMonths: CommitmentDuration;
  weeklyHours: number;
  level: SkillLevel;
  startMonthNumber?: number;
  generateFirstWeekDays?: boolean;
}): RoadmapMonth[] {
  const {
    topics,
    includeProjects,
    includeHackathons,
    durationMonths,
    weeklyHours,
    level,
    startMonthNumber = 1,
    generateFirstWeekDays = true,
  } = params;

  const cleanTopics = topics.length > 0 ? topics : ["Core Foundations"];

  return Array.from({ length: durationMonths }, (_, mOffset) => {
    const monthNumber = startMonthNumber + mOffset;
    const primaryTopic = cleanTopics[mOffset % cleanTopics.length];
    const secondaryTopic =
      cleanTopics.length > 1
        ? cleanTopics[(mOffset + 1) % cleanTopics.length]
        : null;
    const tpl = getTemplateForTopic(primaryTopic);

    const monthTheme = secondaryTopic
      ? `${primaryTopic} + ${secondaryTopic}`
      : tpl.monthTitleSuffix;

    const weeks: RoadmapWeek[] = Array.from({ length: WEEKS_PER_MONTH }, (__, wIdx) => {
      const weekNumber = (monthNumber - 1) * WEEKS_PER_MONTH + wIdx + 1;
      // Interleave selected topics across weeks when multiple topics exist
      const weekTopic = cleanTopics[(wIdx + mOffset) % cleanTopics.length];
      const weekTpl = getTemplateForTopic(weekTopic);

      const isHackathonSlot =
        includeHackathons && wIdx === 2 && (monthNumber % 2 === 1 || durationMonths === 1);
      const isProjectSlot = includeProjects && wIdx === 3;

      const goal = isHackathonSlot
        ? `Apply ${weekTopic} in a timed hackathon prep sprint`
        : isProjectSlot
          ? `Combine ${primaryTopic}${secondaryTopic ? ` and ${secondaryTopic}` : ""} in a portfolio project`
          : weekTpl.weekGoals[wIdx];

      const milestone = isHackathonSlot
        ? `Complete hackathon prototype & pitch (${weekTopic})`
        : isProjectSlot
          ? `Ship ${primaryTopic} project milestone`
          : `Finish ${weekTopic} Week ${weekNumber} drills`;

      const week: RoadmapWeek = {
        id: `m${monthNumber}-w${weekNumber}`,
        weekNumber,
        weekInMonth: wIdx + 1,
        goal,
        milestone,
        focusTopic: weekTopic,
        difficultyAdjustment: "normal",
        daysGenerated: false,
        days: [],
      };

      if (generateFirstWeekDays && mOffset === 0 && wIdx === 0) {
        week.daysGenerated = true;
        week.days = generateDaysForWeek({
          monthNumber,
          week,
          weeklyHours,
          level,
          includeProjects,
          includeHackathons,
        });
      }

      return week;
    });

    return {
      id: `m-${monthNumber}`,
      monthNumber,
      title: `Month ${monthNumber}: ${monthTheme}`,
      theme: monthTheme,
      goal: tpl.monthGoal,
      weeks,
    };
  });
}

/**
 * Creates a complete top-down Roadmap (Months -> Weeks) with Week 1 Days generated immediately
 * and Week 2+ kept lazy (`daysGenerated: false`).
 */
export function buildRoadmapOutline(input: {
  topics: string[];
  includeProjects: boolean;
  includeHackathons: boolean;
  durationMonths: CommitmentDuration;
  weeklyHours: number;
  level: SkillLevel;
  goal?: string;
  stream?: StreamId;
}): Roadmap {
  const cleanTopics =
    input.topics.map((t) => t.trim()).filter(Boolean).length > 0
      ? input.topics.map((t) => t.trim()).filter(Boolean)
      : ["Core Foundations"];

  const months = buildMonthsSkeleton({
    topics: cleanTopics,
    includeProjects: input.includeProjects,
    includeHackathons: input.includeHackathons,
    durationMonths: input.durationMonths,
    weeklyHours: input.weeklyHours,
    level: input.level,
    generateFirstWeekDays: true,
  });

  return {
    id: `rm-${Date.now()}`,
    goal: input.goal?.trim() || undefined,
    topics: cleanTopics,
    includeProjects: input.includeProjects,
    includeHackathons: input.includeHackathons,
    durationMonths: input.durationMonths,
    weeklyHours: input.weeklyHours,
    totalHoursEstimate: computeTotalCommitmentHours(
      input.durationMonths,
      input.weeklyHours
    ),
    level: input.level,
    currentMonthIndex: 0,
    currentWeekIndex: 0,
    currentDayIndex: 0,
    adaptationSignals: {
      lighterReasons: [],
      tooHardCountInWeek: 0,
    },
    completed: false,
    months,
  };
}

/**
 * Lazily populates `days` for a specific week when it starts or is opened in the Roadmap popup.
 * Automatically lowers difficulty if `tooHardCountInWeek >= 2`.
 */
export function ensureWeekDaysGenerated(
  roadmap: Roadmap,
  monthIndex: number,
  weekIndex: number
): Roadmap {
  const month = roadmap.months[monthIndex];
  const week = month?.weeks[weekIndex];
  if (!month || !week || week.daysGenerated) return roadmap;

  const forceEasier = roadmap.adaptationSignals.tooHardCountInWeek >= 2;
  const days = generateDaysForWeek({
    monthNumber: month.monthNumber,
    week,
    weeklyHours: roadmap.weeklyHours,
    level: roadmap.level,
    includeProjects: roadmap.includeProjects,
    includeHackathons: roadmap.includeHackathons,
    forceEasier,
  });

  const nextWeek: RoadmapWeek = {
    ...week,
    difficultyAdjustment: forceEasier ? "easier" : "normal",
    daysGenerated: true,
    days,
  };

  const nextMonths = roadmap.months.map((m, mIdx) =>
    mIdx === monthIndex
      ? {
          ...m,
          weeks: m.weeks.map((w, wIdx) => (wIdx === weekIndex ? nextWeek : w)),
        }
      : m
  );

  return {
    ...roadmap,
    months: nextMonths,
  };
}

/**
 * Returns the active Month, Week, Day, and 1-based global day counter for Home.
 */
export function getActiveRoadmapPointers(roadmap: Roadmap): {
  month: RoadmapMonth;
  week: RoadmapWeek;
  day: RoadmapDay;
  globalDayNumber: number;
} | null {
  if (roadmap.completed) return null;
  const month = roadmap.months[roadmap.currentMonthIndex];
  const week = month?.weeks[roadmap.currentWeekIndex];
  const day = week?.days[roadmap.currentDayIndex];
  if (!month || !week || !day) return null;

  const globalDayNumber =
    (week.weekNumber - 1) * DAYS_PER_WEEK + day.dayNumber;

  return { month, week, day, globalDayNumber };
}

/**
 * Toggles a single task inside the currently active day.
 */
export function toggleRoadmapTask(
  roadmap: Roadmap,
  taskId: string
): { roadmap: Roadmap; toggledDone: boolean } {
  const ptr = getActiveRoadmapPointers(roadmap);
  if (!ptr) return { roadmap, toggledDone: false };

  let toggledDone = false;
  const nextTasks = ptr.day.tasks.map((t) => {
    if (t.id !== taskId) return t;
    toggledDone = !t.done;
    return { ...t, done: !t.done };
  });

  const nextDay: RoadmapDay = { ...ptr.day, tasks: nextTasks };
  return {
    roadmap: replaceDayInRoadmap(
      roadmap,
      roadmap.currentMonthIndex,
      roadmap.currentWeekIndex,
      roadmap.currentDayIndex,
      nextDay
    ),
    toggledDone,
  };
}

/**
 * Marks all remaining tasks in the active day as done.
 */
export function completeActiveDayTasks(roadmap: Roadmap): Roadmap {
  const ptr = getActiveRoadmapPointers(roadmap);
  if (!ptr) return roadmap;
  const nextDay: RoadmapDay = {
    ...ptr.day,
    tasks: ptr.day.tasks.map((t) => ({ ...t, done: true })),
  };
  return replaceDayInRoadmap(
    roadmap,
    roadmap.currentMonthIndex,
    roadmap.currentWeekIndex,
    roadmap.currentDayIndex,
    nextDay
  );
}

/**
 * Moves an unfinished task from the active day to the next study day
 * (lazy-generating the next week if moving from Day 5).
 */
export function moveRoadmapTaskToTomorrow(
  roadmap: Roadmap,
  taskId: string
): { roadmap: Roadmap; moved: boolean; movedText?: string } {
  const ptr = getActiveRoadmapPointers(roadmap);
  if (!ptr) return { roadmap, moved: false };

  const target = ptr.day.tasks.find((t) => t.id === taskId && !t.done);
  if (!target) return { roadmap, moved: false };

  const remainingTasks = ptr.day.tasks.filter((t) => t.id !== taskId);
  let nextRoadmap = replaceDayInRoadmap(
    roadmap,
    roadmap.currentMonthIndex,
    roadmap.currentWeekIndex,
    roadmap.currentDayIndex,
    { ...ptr.day, tasks: remainingTasks }
  );

  // Determine destination (dayIndex + 1, or next week day 0, or next month week 0 day 0)
  const dest = resolveNextDayCoords(nextRoadmap);
  if (!dest) {
    // At final day of entire roadmap: keep in place rather than dropping
    return { roadmap, moved: false };
  }

  nextRoadmap = ensureWeekDaysGenerated(
    nextRoadmap,
    dest.monthIndex,
    dest.weekIndex
  );
  const destDay =
    nextRoadmap.months[dest.monthIndex]?.weeks[dest.weekIndex]?.days[
      dest.dayIndex
    ];
  if (!destDay) return { roadmap, moved: false };

  const alreadyAtDest = destDay.tasks.some((t) => t.id === target.id);
  nextRoadmap = replaceDayInRoadmap(
    nextRoadmap,
    dest.monthIndex,
    dest.weekIndex,
    dest.dayIndex,
    {
      ...destDay,
      tasks: alreadyAtDest
        ? destDay.tasks
        : [...destDay.tasks, { ...target, done: false }],
    }
  );

  return { roadmap: nextRoadmap, moved: true, movedText: target.text };
}

/**
 * Advances from the active day to the next day, handling week, month, and roadmap completion.
 */
export function advanceRoadmapDay(roadmap: Roadmap): {
  roadmap: Roadmap;
  boundary: "day" | "week" | "month" | "complete";
} {
  if (roadmap.completed) {
    return { roadmap, boundary: "complete" };
  }

  const nextCoords = resolveNextDayCoords(roadmap);
  if (!nextCoords) {
    return {
      roadmap: { ...roadmap, completed: true },
      boundary: "complete",
    };
  }

  const boundary: "day" | "week" | "month" =
    nextCoords.monthIndex !== roadmap.currentMonthIndex
      ? "month"
      : nextCoords.weekIndex !== roadmap.currentWeekIndex
        ? "week"
        : "day";

  let updated = ensureWeekDaysGenerated(
    roadmap,
    nextCoords.monthIndex,
    nextCoords.weekIndex
  );

  // Reset weekly too-hard counter once we cross into a new week
  const nextAdaptation =
    boundary === "week" || boundary === "month"
      ? { ...updated.adaptationSignals, tooHardCountInWeek: 0 }
      : updated.adaptationSignals;

  updated = {
    ...updated,
    currentMonthIndex: nextCoords.monthIndex,
    currentWeekIndex: nextCoords.weekIndex,
    currentDayIndex: nextCoords.dayIndex,
    adaptationSignals: nextAdaptation,
  };

  return { roadmap: updated, boundary };
}

/**
 * Updates topics, duration, or weekly hours while preserving all completed months/weeks/days
 * and regenerating only remaining incomplete weeks from the active position forward.
 */
export function regenerateRemainingRoadmap(
  roadmap: Roadmap,
  patch: {
    goal?: string;
    topics: string[];
    includeProjects: boolean;
    includeHackathons: boolean;
    durationMonths: CommitmentDuration;
    weeklyHours: number;
    level: SkillLevel;
  }
): Roadmap {
  const cleanTopics =
    patch.topics.map((t) => t.trim()).filter(Boolean).length > 0
      ? patch.topics.map((t) => t.trim()).filter(Boolean)
      : roadmap.topics;

  const targetMonthsCount = patch.durationMonths;
  const currentM = Math.min(roadmap.currentMonthIndex, targetMonthsCount - 1);
  const currentW = Math.min(roadmap.currentWeekIndex, WEEKS_PER_MONTH - 1);
  const currentD = Math.min(roadmap.currentDayIndex, DAYS_PER_WEEK - 1);

  const freshMonths = buildMonthsSkeleton({
    topics: cleanTopics,
    includeProjects: patch.includeProjects,
    includeHackathons: patch.includeHackathons,
    durationMonths: targetMonthsCount,
    weeklyHours: patch.weeklyHours,
    level: patch.level,
    generateFirstWeekDays: false,
  });

  const mergedMonths: RoadmapMonth[] = freshMonths.map((freshMonth, mIdx) => {
    const existingMonth = roadmap.months[mIdx];
    if (!existingMonth) return freshMonth;
    if (mIdx < currentM) return existingMonth;
    if (mIdx > currentM) return freshMonth;

    // Active month: keep completed weeks and active week's completed/current day
    const mergedWeeks = freshMonth.weeks.map((freshWeek, wIdx) => {
      const existingWeek = existingMonth.weeks[wIdx];
      if (!existingWeek) return freshWeek;
      if (wIdx < currentW) return existingWeek;
      if (wIdx > currentW) return freshWeek;

      const generated = generateDaysForWeek({
        monthNumber: freshMonth.monthNumber,
        week: freshWeek,
        weeklyHours: patch.weeklyHours,
        level: patch.level,
        includeProjects: patch.includeProjects,
        includeHackathons: patch.includeHackathons,
      });

      const mergedDays = generated.map((freshDay, dIdx) => {
        const existingDay = existingWeek.days[dIdx];
        if (!existingDay) return freshDay;
        const hasDone = existingDay.tasks.some((t) => t.done);
        if (dIdx < currentD || hasDone) {
          return existingDay;
        }
        return freshDay;
      });

      return {
        ...existingWeek,
        goal: freshWeek.goal,
        milestone: freshWeek.milestone,
        focusTopic: freshWeek.focusTopic,
        daysGenerated: true,
        days: mergedDays,
      };
    });

    return {
      ...existingMonth,
      weeks: mergedWeeks,
    };
  });

  let result: Roadmap = {
    ...roadmap,
    goal: patch.goal !== undefined ? patch.goal.trim() || undefined : roadmap.goal,
    topics: cleanTopics,
    includeProjects: patch.includeProjects,
    includeHackathons: patch.includeHackathons,
    durationMonths: patch.durationMonths,
    weeklyHours: patch.weeklyHours,
    totalHoursEstimate: computeTotalCommitmentHours(
      patch.durationMonths,
      patch.weeklyHours
    ),
    level: patch.level,
    currentMonthIndex: currentM,
    currentWeekIndex: currentW,
    currentDayIndex: currentD,
    completed: false,
    months: mergedMonths,
  };

  result = ensureWeekDaysGenerated(result, currentM, currentW);
  return result;
}

/**
 * Projects the active Roadmap week/day into a WeeklySprint shape so Streak,
 * Ask Skillo, Verify, and My Progress continue reading a single source of truth.
 */
export function projectActiveSprint(
  roadmap: Roadmap,
  baseSprint?: WeeklySprint | null,
  profile?: StudentProfile | null
): WeeklySprint {
  const ptr = getActiveRoadmapPointers(roadmap);
  const activeWeek =
    ptr?.week ??
    roadmap.months[roadmap.months.length - 1]?.weeks[0];
  const activeTaskIds = new Set((ptr?.day.tasks ?? []).map((t) => t.id));
  const localToday = (() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  })();
  const allWeekTasks = (activeWeek?.days ?? []).flatMap((d) => d.tasks);

  const toChecklist = (section: "skill" | "project" | "hackathon"): PlanChecklistItem[] =>
    allWeekTasks
      .filter((t) => t.section === section)
      .map((t) => ({
        id: t.id,
        text: t.text,
        estMinutes: t.estMinutes,
        done: t.done,
        // Keep active day tasks aligned with localToday so sprint & roadmap never diverge
        scheduledDate: activeTaskIds.has(t.id) ? localToday : undefined,
      }));

  const defaultOpp =
    baseSprint?.matchedOpportunity ??
    ((hackathonsCache[0] as unknown) as MatchedOpportunity);

  const learnList = toChecklist("skill");
  const projList = toChecklist("project");
  const oppList = toChecklist("hackathon");

  return {
    weekNumber: activeWeek?.weekNumber ?? 1,
    focusTheme: activeWeek?.focusTopic || roadmap.topics.join(" + "),
    hoursBudget: roadmap.weeklyHours,
    mode: baseSprint?.mode ?? "fallback",
    skillTask: {
      title: activeWeek ? `${activeWeek.focusTopic} focus` : "Weekly focus",
      why:
        activeWeek?.goal ??
        `Build ${roadmap.topics.join(" & ")} in ${roadmap.weeklyHours} hrs/week.`,
      resourceUrl:
        baseSprint?.skillTask.resourceUrl ?? "https://roadmap.sh",
      estHours: Math.max(1, Math.round(roadmap.weeklyHours * 0.6)),
      objectives: activeWeek ? [activeWeek.goal, activeWeek.milestone] : [],
      checklist: learnList,
      status:
        baseSprint && baseSprint.weekNumber === activeWeek?.weekNumber
          ? baseSprint.skillTask.status
          : "pending",
    },
    projectMilestone: {
      title: activeWeek?.milestone ?? "Weekly project milestone",
      deliverable:
        activeWeek?.milestone ??
        `Ship a small ${roadmap.topics[0] ?? "coding"} deliverable`,
      steps: projList.map((p) => p.text).slice(0, 4),
      estHours: Math.max(1, Math.round(roadmap.weeklyHours * 0.4)),
      checklist:
        projList.length > 0
          ? projList
          : [
              {
                id: `proj-fallback-w${activeWeek?.weekNumber ?? 1}`,
                text: activeWeek?.milestone ?? "Complete weekly deliverable",
                estMinutes: 35,
                done: false,
              },
            ],
      status:
        baseSprint && baseSprint.weekNumber === activeWeek?.weekNumber
          ? baseSprint.projectMilestone.status
          : "pending",
    },
    matchedOpportunity: {
      ...defaultOpp,
      checklist: oppList.length > 0 ? oppList : defaultOpp.checklist,
      fitReason:
        defaultOpp.fitReason ||
        `Fits your ${profile?.stream ?? "engineering"} focus.`,
    },
  };
}

function resolveNextDayCoords(roadmap: Roadmap): {
  monthIndex: number;
  weekIndex: number;
  dayIndex: number;
} | null {
  const m = roadmap.months[roadmap.currentMonthIndex];
  const w = m?.weeks[roadmap.currentWeekIndex];
  if (!m || !w) return null;

  const maxDayIndex = Math.max(DAYS_PER_WEEK - 1, w.days.length - 1);
  if (roadmap.currentDayIndex < maxDayIndex) {
    return {
      monthIndex: roadmap.currentMonthIndex,
      weekIndex: roadmap.currentWeekIndex,
      dayIndex: roadmap.currentDayIndex + 1,
    };
  }
  if (roadmap.currentWeekIndex + 1 < m.weeks.length) {
    return {
      monthIndex: roadmap.currentMonthIndex,
      weekIndex: roadmap.currentWeekIndex + 1,
      dayIndex: 0,
    };
  }
  if (roadmap.currentMonthIndex + 1 < roadmap.months.length) {
    return {
      monthIndex: roadmap.currentMonthIndex + 1,
      weekIndex: 0,
      dayIndex: 0,
    };
  }
  return null;
}

export function replaceDayInRoadmap(
  roadmap: Roadmap,
  monthIndex: number,
  weekIndex: number,
  dayIndex: number,
  nextDay: RoadmapDay
): Roadmap {
  return {
    ...roadmap,
    months: roadmap.months.map((m, mIdx) =>
      mIdx !== monthIndex
        ? m
        : {
            ...m,
            weeks: m.weeks.map((w, wIdx) =>
              wIdx !== weekIndex
                ? w
                : {
                    ...w,
                    daysGenerated: true,
                    days: w.days.map((d, dIdx) =>
                      dIdx === dayIndex ? nextDay : d
                    ),
                  }
            ),
          }
    ),
  };
}
