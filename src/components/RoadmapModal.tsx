"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AppModal } from "@/components/ui/modal";
import { MOTION_EASE_ENTER, prefersReducedMotion } from "@/lib/motion";
import type { Roadmap, RoadmapMonth, RoadmapWeek } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RoadmapModalProps {
  roadmap: Roadmap;
  onClose: () => void;
  onOpenWeek: (monthIndex: number, weekIndex: number) => void;
  onEditRoadmap: () => void;
}

/**
 * Full-roadmap modal showing Months as tilted pinned cards in a zigzag connected by
 * dashed lines, expanding smoothly in place to reveal Weeks and daily-task themes.
 */
export function RoadmapModal({
  roadmap,
  onClose,
  onOpenWeek,
  onEditRoadmap,
}: RoadmapModalProps) {
  const [expandedMonthIdx, setExpandedMonthIdx] = useState<number | null>(
    roadmap.currentMonthIndex
  );
  const [expandedWeekId, setExpandedWeekId] = useState<string | null>(() => {
    const activeMonth = roadmap.months[roadmap.currentMonthIndex];
    return activeMonth?.weeks[roadmap.currentWeekIndex]?.id ?? null;
  });

  const activeMonthRef = useRef<HTMLDivElement | null>(null);
  const editHelpId = useId();
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const el = activeMonthRef.current;
    if (!el || typeof el.scrollIntoView !== "function") return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [reduced]);

  function handleToggleMonth(mIdx: number) {
    setExpandedMonthIdx((prev) => (prev === mIdx ? null : mIdx));
  }

  function handleToggleWeek(mIdx: number, wIdx: number, week: RoadmapWeek) {
    if (!week.daysGenerated) {
      onOpenWeek(mIdx, wIdx);
    }
    setExpandedWeekId((prev) => (prev === week.id ? null : week.id));
  }

  function getMonthStatus(mIdx: number): "completed" | "current" | "upcoming" {
    if (roadmap.completed || mIdx < roadmap.currentMonthIndex) {
      return "completed";
    }
    if (mIdx === roadmap.currentMonthIndex) return "current";
    return "upcoming";
  }

  function getWeekStatus(
    mIdx: number,
    wIdx: number
  ): "completed" | "current" | "upcoming" {
    if (roadmap.completed || mIdx < roadmap.currentMonthIndex) {
      return "completed";
    }
    if (mIdx === roadmap.currentMonthIndex) {
      if (wIdx < roadmap.currentWeekIndex) return "completed";
      if (wIdx === roadmap.currentWeekIndex) return "current";
    }
    return "upcoming";
  }

  const headerMeta = (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="periwinkle" size="sm">
        {roadmap.durationMonths}{" "}
        {roadmap.durationMonths === 1 ? "month" : "months"}
      </Badge>
      <Badge tone="teal-soft" size="sm">
        {roadmap.topics.join(" · ")}
      </Badge>
      <Badge tone="slate-soft" size="sm">
        ~{roadmap.totalHoursEstimate} hrs total
      </Badge>
    </div>
  );

  const footer = (
    <div className="w-full flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={onEditRoadmap}
          aria-describedby={editHelpId}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5 w-fit"
        >
          <Pencil className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
          <span>Edit roadmap</span>
        </button>
        <p id={editHelpId} className="text-xs font-medium text-text-muted px-1">
          Change topics, months, or hours while keeping completed work.
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
      >
        Done
      </button>
    </div>
  );

  const goalText = roadmap.goal?.trim();

  return (
    <AppModal
      title="Your roadmap"
      subtitle={
        goalText
          ? `${goalText} · ${roadmap.weeklyHours} hrs/week`
          : `${roadmap.weeklyHours} hrs/week · Tap any month to open weeks`
      }
      headerTone="periwinkle-soft"
      size="xl"
      fullScreenMobile
      headerMeta={headerMeta}
      closeLabel="Close roadmap"
      onClose={onClose}
      footer={footer}
      bodyClassName="bg-bg-canvas"
    >
      <div className="relative py-2 space-y-2">
        {roadmap.months.map((month: RoadmapMonth, mIdx: number) => {
          const isLeft = mIdx % 2 === 0;
          const status = getMonthStatus(mIdx);
          const isExpanded = expandedMonthIdx === mIdx;
          const hasNext = mIdx < roadmap.months.length - 1;
          const numLabel = String(month.monthNumber).padStart(2, "0");
          const staggerMs = Math.min(240, mIdx * 40);

          const cardBg =
            status === "completed"
              ? "bg-deep-green-soft"
              : status === "current"
                ? "bg-periwinkle"
                : "bg-slate-soft";

          const tiltDeg = reduced ? 0 : isLeft ? -1.4 : 1.4;

          return (
            <div
              key={month.id}
              ref={status === "current" ? activeMonthRef : undefined}
              className="relative"
            >
              {/* Month Card Row (alternating zigzag left/right on sm+) */}
              <motion.div
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: reduced ? 0 : staggerMs / 1000,
                  ease: MOTION_EASE_ENTER,
                }}
                className={cn(
                  "flex",
                  isLeft ? "sm:justify-start" : "sm:justify-end"
                )}
              >
                <div
                  className={cn(
                    "relative w-full sm:w-[78%] md:w-[68%] rounded-3xl p-5 sm:p-6 pt-7 shadow-[var(--shadow-card)] transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)]",
                    cardBg
                  )}
                  style={{
                    transform: `rotate(${tiltDeg}deg)`,
                  }}
                >
                  {/* Top Pin */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full shadow-[var(--shadow-card)] flex items-center justify-center",
                      status === "completed"
                        ? "bg-deep-green"
                        : status === "current"
                          ? "bg-teal roadmap-pin-pulse"
                          : "bg-slate"
                    )}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => handleToggleMonth(mIdx)}
                    className="w-full text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-teal focus-visible:outline-offset-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-[family-name:var(--font-display-stack)] text-2xl font-bold tabular-nums text-text-primary leading-none">
                            {numLabel}
                          </span>
                          <Badge
                            tone={
                              status === "completed"
                                ? "deep-green"
                                : status === "current"
                                  ? "teal"
                                  : "periwinkle-soft"
                            }
                            size="sm"
                          >
                            {status === "completed"
                              ? "Done"
                              : status === "current"
                                ? "Current"
                                : "Upcoming"}
                          </Badge>
                        </div>

                        <h3 className="text-lg sm:text-xl font-bold text-text-primary leading-snug">
                          {month.title}
                        </h3>
                        <p className="text-sm text-text-secondary leading-relaxed">
                          {month.goal}
                        </p>
                      </div>

                      <ChevronDown
                        className={cn(
                          "w-5 h-5 text-text-primary shrink-0 mt-1 transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)]",
                          isExpanded ? "rotate-180" : "rotate-0"
                        )}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {/* Expanded Weeks List */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: MOTION_EASE_ENTER }}
                        className="mt-4 pt-4 space-y-2.5"
                      >
                        {month.weeks.map((week, wIdx) => {
                          const wStatus = getWeekStatus(mIdx, wIdx);
                          const weekExpanded = expandedWeekId === week.id;
                          return (
                            <div
                              key={week.id}
                              className={cn(
                                "rounded-2xl p-4 transition-colors duration-[var(--duration-fast)]",
                                wStatus === "completed"
                                  ? "bg-bg-surface/90"
                                  : wStatus === "current"
                                    ? "bg-bg-surface"
                                    : "bg-bg-surface/75"
                              )}
                            >
                              <button
                                type="button"
                                aria-expanded={weekExpanded}
                                onClick={() => handleToggleWeek(mIdx, wIdx, week)}
                                className="w-full text-left flex items-start justify-between gap-3 rounded-xl"
                              >
                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-bold text-text-primary">
                                      Week {week.weekNumber}
                                    </span>
                                    <Badge
                                      tone={
                                        wStatus === "current"
                                          ? "aqua-soft"
                                          : wStatus === "completed"
                                            ? "deep-green-soft"
                                            : "slate-soft"
                                      }
                                      size="sm"
                                    >
                                      {week.focusTopic}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-text-secondary leading-snug">
                                    {week.goal}
                                  </p>
                                </div>

                                <ChevronDown
                                  className={cn(
                                    "w-4 h-4 text-text-muted shrink-0 mt-1 transition-transform duration-[var(--duration-fast)]",
                                    weekExpanded ? "rotate-180" : "rotate-0"
                                  )}
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              </button>

                              <AnimatePresence initial={false}>
                                {weekExpanded && (
                                  <motion.div
                                    initial={
                                      reduced
                                        ? { opacity: 1 }
                                        : { opacity: 0, y: 4 }
                                    }
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={
                                      reduced
                                        ? { opacity: 0 }
                                        : { opacity: 0, y: -4 }
                                    }
                                    transition={{
                                      duration: 0.16,
                                      ease: MOTION_EASE_ENTER,
                                    }}
                                    className="mt-3 pt-3 space-y-2"
                                  >
                                    <div className="rounded-xl bg-teal-soft px-3.5 py-2.5">
                                      <p className="text-xs font-bold text-text-primary">
                                        Milestone
                                      </p>
                                      <p className="text-sm text-text-secondary">
                                        {week.milestone}
                                      </p>
                                    </div>

                                    <div className="space-y-1.5">
                                      <p className="text-xs font-semibold text-text-muted">
                                        Daily themes
                                      </p>
                                      {week.daysGenerated && week.days.length > 0 ? (
                                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                          {week.days.map((day) => (
                                            <li
                                              key={day.id}
                                              className="rounded-xl bg-slate-soft px-3 py-2 text-xs font-medium text-text-primary"
                                            >
                                              Day {day.dayNumber}: {day.theme}
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <p className="text-xs text-text-muted">
                                          Preparing daily themes…
                                        </p>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Dashed Zigzag Connector Line between Month cards */}
              {hasNext && (
                <div
                  aria-hidden="true"
                  className="hidden sm:flex justify-center py-1 pointer-events-none"
                >
                  <svg
                    width="320"
                    height="44"
                    viewBox="0 0 320 44"
                    fill="none"
                    className="overflow-visible"
                  >
                    <path
                      d={
                        isLeft
                          ? "M 70 2 C 70 24, 250 20, 250 42"
                          : "M 250 2 C 250 24, 70 20, 70 42"
                      }
                      stroke="var(--color-slate)"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeDasharray="5 6"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
              {hasNext && (
                <div
                  aria-hidden="true"
                  className="flex sm:hidden justify-center py-1 pointer-events-none"
                >
                  <svg width="8" height="28" viewBox="0 0 8 28" fill="none">
                    <line
                      x1="4"
                      y1="0"
                      x2="4"
                      y2="28"
                      stroke="var(--color-slate)"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeDasharray="4 5"
                    />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AppModal>
  );
}
