"use client";

import { memo } from "react";
import { Indicator } from "@/components/ui/indicator";

interface StreakCardProps {
  currentStreak: number;
  bestStreak: number;
  todayComplete: boolean;
}

export const StreakCard = memo(function StreakCard({
  currentStreak,
  bestStreak,
  todayComplete,
}: StreakCardProps) {
  return (
    <section className="rounded-3xl bg-bg-surface p-6 sm:p-7 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-text-primary">Daily streak</h2>
        <Indicator
          kind="streak"
          tone={todayComplete ? "deep-green-soft" : "periwinkle-soft"}
          label={todayComplete ? "Done today" : "In progress"}
          showDot
          size="sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-aqua-soft p-4 flex flex-col justify-between gap-1.5">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary whitespace-nowrap">
            Current streak
          </p>
          <p className="font-[family-name:var(--font-display-stack)] text-2xl sm:text-3xl font-bold text-text-primary tabular-nums leading-tight">
            {currentStreak} {currentStreak === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="rounded-2xl bg-periwinkle-soft p-4 flex flex-col justify-between gap-1.5">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary whitespace-nowrap">
            Best streak
          </p>
          <p className="font-[family-name:var(--font-display-stack)] text-2xl sm:text-3xl font-bold text-text-primary tabular-nums leading-tight">
            {bestStreak} {bestStreak === 1 ? "day" : "days"}
          </p>
        </div>
      </div>

      <p className="text-sm text-text-muted leading-relaxed">
        A day counts when all tasks scheduled for that day are checked off. Empty days stay neutral.
      </p>
    </section>
  );
});
