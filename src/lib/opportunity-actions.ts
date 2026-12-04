import { getDeadlineDays, isExpiredOpportunity } from "@/lib/copy";
import { addDaysToLocalKey, toLocalDateKey } from "@/lib/schedule";
import type {
  MatchedOpportunity,
  OpportunityType,
  PlanChecklistItem,
  WeeklySprint,
} from "@/lib/types";

export type OpportunitySortMode = "best-match" | "closing-soon";

/**
 * Pure opportunity filtering and sorting used by OpportunitiesView.
 * Active items sort before expired ("Closed") items when sorting by closing-soon.
 */
export function filterAndSortOpportunities(
  items: readonly MatchedOpportunity[],
  section: OpportunityType,
  sortBy: OpportunitySortMode,
  nowMs: number = Date.now()
): MatchedOpportunity[] {
  return items
    .filter((item) => (item.type ?? "hackathon") === section)
    .sort((a, b) => {
      if (sortBy === "closing-soon") {
        const expiredA = isExpiredOpportunity(a, nowMs);
        const expiredB = isExpiredOpportunity(b, nowMs);
        if (expiredA !== expiredB) return expiredA ? 1 : -1;
        const daysDiff = getDeadlineDays(a, nowMs) - getDeadlineDays(b, nowMs);
        if (daysDiff !== 0) return daysDiff;
      }
      return b.readinessPct - a.readinessPct;
    });
}

export interface SprintPlanPreview {
  actionKind: "prep-hours" | "switch-learning";
  title: string;
  summary: string;
  changes: string[];
  nextSprint: WeeklySprint;
}

/**
 * Previews adding an extra prep block (default +3 hrs) to the current week's plan
 * tailored to the selected internship. Does not mutate the original sprint.
 */
export function previewAddPrepHours(
  sprint: WeeklySprint,
  internship: MatchedOpportunity,
  extraHours = 3,
  todayKey: string = toLocalDateKey()
): SprintPlanPreview {
  const tomorrowKey = addDaysToLocalKey(todayKey, 1);
  const skills = internship.requiredSkills?.length
    ? internship.requiredSkills
    : [internship.title];

  const newPrepItems: PlanChecklistItem[] = [
    {
      id: `prep-${internship.id}-1-${Date.now()}`,
      text: `${internship.platform} prep: review ${skills[0]} and map 1 example from your work`,
      estMinutes: 60,
      done: false,
      scheduledDate: todayKey,
    },
    {
      id: `prep-${internship.id}-2-${Date.now()}`,
      text: `${internship.platform} prep: ${internship.whatToPrepare || "polish your project README for application"}`,
      estMinutes: (extraHours - 1) * 60,
      done: false,
      scheduledDate: tomorrowKey,
    },
  ];

  const existingChecklist = sprint.matchedOpportunity.checklist ?? [];
  const nextSprint: WeeklySprint = {
    ...sprint,
    hoursBudget: sprint.hoursBudget + extraHours,
    matchedOpportunity: {
      ...internship,
      type: "internship",
      checklist: [...existingChecklist, ...newPrepItems],
      diffTag: "UPDATED",
      diffReason: `Added +${extraHours} prep hrs for ${internship.platform}.`,
    },
  };

  return {
    actionKind: "prep-hours",
    title: `Add +${extraHours} prep hrs for ${internship.platform}`,
    summary: `Adds ${extraHours} extra hours to your Week ${sprint.weekNumber} budget and schedules 2 focused prep tasks starting today.`,
    changes: [
      `Weekly budget: ${sprint.hoursBudget} hrs -> ${sprint.hoursBudget + extraHours} hrs`,
      `Pinned opportunity: ${internship.title} (${internship.platform})`,
      `Today: "${newPrepItems[0].text}"`,
      `Tomorrow: "${newPrepItems[1].text}"`,
    ],
    nextSprint,
  };
}

/**
 * Previews switching this week's current learning sprint toward the internship's required skills.
 * Does not mutate the original sprint.
 */
export function previewSwitchLearningToPrep(
  sprint: WeeklySprint,
  internship: MatchedOpportunity,
  todayKey: string = toLocalDateKey()
): SprintPlanPreview {
  const tomorrowKey = addDaysToLocalKey(todayKey, 1);
  const dayAfterKey = addDaysToLocalKey(todayKey, 2);
  const skills = internship.requiredSkills?.length
    ? internship.requiredSkills
    : [internship.title, "Portfolio README polish"];

  const newChecklist: PlanChecklistItem[] = skills.slice(0, 3).map((skill, idx) => ({
    id: `switch-${internship.id}-${idx}-${Date.now()}`,
    text: `Internship prep: practice ${skill} for ${internship.platform}`,
    estMinutes: 45,
    done: false,
    scheduledDate: idx === 0 ? todayKey : idx === 1 ? tomorrowKey : dayAfterKey,
  }));

  const newTitle = `${internship.platform} Prep: ${skills[0]}`;
  const nextSprint: WeeklySprint = {
    ...sprint,
    focusTheme: `${internship.platform} Internship Prep (${skills.slice(0, 2).join(" + ")})`,
    skillTask: {
      ...sprint.skillTask,
      title: newTitle,
      why: `Re-prioritized to build ${skills.join(", ")} for ${internship.title} at ${internship.platform}.`,
      objectives: skills.map((s) => `Demonstrate working fluency in ${s}`),
      checklist: newChecklist,
      doneWhen:
        internship.whatToPrepare ||
        `Prepare a concise repo or note covering ${skills[0]}.`,
      status: "pending",
      diffTag: "SWAPPED",
      diffReason: `Switched learning focus to ${internship.platform} internship prep.`,
    },
    matchedOpportunity: {
      ...internship,
      type: "internship",
      diffTag: "SWAPPED",
      diffReason: `Pinned ${internship.title} as this week's target.`,
    },
  };

  return {
    actionKind: "switch-learning",
    title: `Switch learning to ${internship.platform} prep`,
    summary: `Replaces this week's Learn track with ${skills.length} targeted tasks matching ${internship.title}.`,
    changes: [
      `Learn topic: "${sprint.skillTask.title}" -> "${newTitle}"`,
      `Objectives updated to: ${skills.join(", ")}`,
      `Pinned opportunity: ${internship.title} (${internship.platform})`,
    ],
    nextSprint,
  };
}
