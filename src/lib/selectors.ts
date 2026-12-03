import { STREAM_META } from "@data/questions";
import {
  computeProgressSummary,
  type ProgressSummary,
} from "@/lib/progress-config";
import {
  getNextTaskTarget,
  getTasksForDate,
  toLocalDateKey,
  type NextTaskTarget,
  type ScheduledTaskEntry,
} from "@/lib/schedule";
import { computeStreakStats, type StreakStats } from "@/lib/streak";
import type {
  SavedOpportunityEntry,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export interface TodaySummary {
  todayKey: string;
  tasks: ScheduledTaskEntry[];
  remainingTasks: ScheduledTaskEntry[];
  completedCount: number;
  remainingCount: number;
  totalCount: number;
  totalMinutes: number;
  remainingMinutes: number;
  ratio: number;
  firstUnfinished: ScheduledTaskEntry | undefined;
  nextTaskTarget: NextTaskTarget | null;
}

export interface WorkspaceSummary {
  weeklyHours: number;
  today: TodaySummary;
  streak: StreakStats;
  progress: ProgressSummary;
}

export interface StudentAiContext {
  name: string;
  stream: string;
  level: number;
  goal: string;
  hoursPerWeek: number;
  weekNumber: number;
  focusTheme: string;
  learnTask: string;
  projectTitle: string;
  projectDeliverable: string;
  todayTasks: Array<{ text: string; done: boolean; section: string }>;
  progress: {
    overallPct: number;
    learningPct: number;
    projectsPct: number;
    internshipsPct: number;
    hackathonsPct: number;
  };
  currentStreak: number;
  matchedOpportunity: { title: string; platform: string; deadline: string };
  savedOpportunitiesCount: number;
}

/**
 * Single source of truth for canonical weekly hours.
 */
export function selectWeeklyHours(
  profile: StudentProfile | null | undefined,
  sprint?: WeeklySprint | null
): number {
  return profile?.hoursPerWeek ?? profile?.weeklyHours ?? sprint?.hoursBudget ?? 8;
}

/**
 * Single source of truth for today's scheduled tasks, counts, minutes, and next action.
 */
export function selectTodaySummary(
  sprint: WeeklySprint | null | undefined,
  todayKey: string = toLocalDateKey()
): TodaySummary {
  if (!sprint) {
    return {
      todayKey,
      tasks: [],
      remainingTasks: [],
      completedCount: 0,
      remainingCount: 0,
      totalCount: 0,
      totalMinutes: 0,
      remainingMinutes: 0,
      ratio: 1,
      firstUnfinished: undefined,
      nextTaskTarget: null,
    };
  }

  const tasks = getTasksForDate(sprint, todayKey);
  const remainingTasks = tasks.filter((e) => !e.item.done);
  const completedCount = tasks.length - remainingTasks.length;
  const totalCount = tasks.length;
  const remainingCount = remainingTasks.length;
  const totalMinutes = tasks.reduce(
    (sum, entry) => sum + (entry.item.estMinutes ?? 20),
    0
  );
  const remainingMinutes = remainingTasks.reduce(
    (sum, entry) => sum + (entry.item.estMinutes ?? 20),
    0
  );
  const ratio = totalCount > 0 ? completedCount / totalCount : 1;
  const firstUnfinished = remainingTasks[0];
  const nextTaskTarget = getNextTaskTarget(sprint, todayKey);

  return {
    todayKey,
    tasks,
    remainingTasks,
    completedCount,
    remainingCount,
    totalCount,
    totalMinutes,
    remainingMinutes,
    ratio,
    firstUnfinished,
    nextTaskTarget,
  };
}

/**
 * Single source of truth for workspace-wide derived metrics:
 * weekly hours, today's tasks/counts, streak stats, and progress summary.
 */
export function selectWorkspaceSummary(params: {
  profile: StudentProfile | null;
  sprint: WeeklySprint | null;
  logs: VerificationLog[];
  savedOpportunities: SavedOpportunityEntry[];
  completedDates: string[];
  scheduledDates: string[];
  todayKey?: string;
}): WorkspaceSummary {
  const todayKey = params.todayKey ?? toLocalDateKey();
  return {
    weeklyHours: selectWeeklyHours(params.profile, params.sprint),
    today: selectTodaySummary(params.sprint, todayKey),
    streak: computeStreakStats({
      completedDates: params.completedDates,
      scheduledDates: params.scheduledDates,
      todayKey,
    }),
    progress: computeProgressSummary({
      profile: params.profile,
      sprint: params.sprint,
      logs: params.logs,
      savedOpportunities: params.savedOpportunities,
    }),
  };
}

/**
 * Builds Ask Skillo context directly from the canonical workspace selectors.
 */
export function selectStudentAiContext(params: {
  profile: StudentProfile;
  sprint: WeeklySprint;
  logs: VerificationLog[];
  savedOpportunities: SavedOpportunityEntry[];
  completedDates: string[];
  scheduledDates: string[];
  todayKey?: string;
}): StudentAiContext {
  const summary = selectWorkspaceSummary(params);
  const { profile, sprint, savedOpportunities } = params;
  const streamLabel =
    STREAM_META[profile.stream ?? "not-sure"]?.label ?? profile.targetRole;

  return {
    name: profile.name,
    stream: streamLabel,
    level: profile.level ?? 1,
    goal: profile.goal || profile.targetRole,
    hoursPerWeek: summary.weeklyHours,
    weekNumber: sprint.weekNumber,
    focusTheme: sprint.focusTheme,
    learnTask: sprint.skillTask.title,
    projectTitle: sprint.projectMilestone.title,
    projectDeliverable: sprint.projectMilestone.deliverable,
    todayTasks: summary.today.tasks.map((e) => ({
      text: e.item.text,
      done: e.item.done,
      section: e.sectionLabel,
    })),
    progress: {
      overallPct: summary.progress.overall.pct,
      learningPct: summary.progress.learning.pct,
      projectsPct: summary.progress.projects.pct,
      internshipsPct: summary.progress.internships.pct,
      hackathonsPct: summary.progress.hackathons.pct,
    },
    currentStreak: summary.streak.currentStreak,
    matchedOpportunity: {
      title: sprint.matchedOpportunity.title,
      platform: sprint.matchedOpportunity.platform,
      deadline: sprint.matchedOpportunity.deadline,
    },
    savedOpportunitiesCount: savedOpportunities.length,
  };
}
