"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { SkillRadar as SkillRadarType } from "@/lib/types";

interface SkillRadarProps {
  radar: SkillRadarType;
  baselineRadar?: SkillRadarType | null;
  shippedItemName?: string | null;
  currentWeek?: number;
  verifiedCount?: number;
}

const AXES: Array<{ key: keyof SkillRadarType; label: string }> = [
  { key: "logic", label: "Python" },
  { key: "mlFoundations", label: "Data & AI" },
  { key: "projects", label: "Projects" },
  { key: "shipping", label: "Git & Ship" },
  { key: "competition", label: "Hackathons" },
];

export function SkillRadar({
  radar,
  baselineRadar,
  shippedItemName,
  currentWeek = 1,
  verifiedCount = 0,
}: SkillRadarProps) {
  const overall = Math.round(
    AXES.reduce((sum, a) => sum + Math.max(0, Math.min(100, radar[a.key])), 0) /
      AXES.length
  );

  const hasAnimatedRef = useRef(false);
  const [displayPct, setDisplayPct] = useState(overall);
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    if (hasAnimatedRef.current) {
      setDisplayPct(overall);
      setBarsReady(true);
      return;
    }
    hasAnimatedRef.current = true;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setDisplayPct(overall);
      setBarsReady(true);
      return;
    }

    setBarsReady(true);
    const duration = 300;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayPct(Math.round(eased * overall));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [overall]);

  const hasDelta =
    Boolean(baselineRadar) &&
    AXES.some((a) => radar[a.key] !== baselineRadar?.[a.key]);

  const weeksCompleted = Math.max(
    0,
    currentWeek - 1 + (verifiedCount > 0 ? 1 : 0)
  );
  const weekNodes = [1, 2, 3].map((w) =>
    currentWeek > 3 ? currentWeek - 3 + w : w
  );

  const size = 104;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - displayPct / 100);

  return (
    <section className="rounded-[18px] border border-border bg-bg-surface p-5 sm:p-6 space-y-5">
      {/* Readiness Ring + Weeks Completed */}
      <div className="flex items-center gap-5">
        <div className="relative w-[104px] h-[104px] shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="readinessGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="var(--color-primary-bright)" />
                <stop offset="100%" stopColor="var(--color-primary)" />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--color-bg-subtle)"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#readinessGrad)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-text-primary tabular-nums leading-none">
              {displayPct}%
            </span>
            <span className="text-sm font-medium text-text-muted mt-1">
              Readiness
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
              Your skills
            </h2>
            <span
              className={`px-3 py-0.5 rounded-full text-sm font-semibold border ${
                hasDelta
                  ? "bg-verified-bg border-verified-border text-verified-ink"
                  : "bg-bg-subtle border-border text-text-muted"
              }`}
            >
              {hasDelta ? "Updated" : "Starting point"}
            </span>
          </div>

          <p className="text-[17px] text-text-secondary leading-snug">
            {hasDelta
              ? "Updated from the work you shipped."
              : "Grows only when you show your work."}
          </p>

          <p className="text-sm font-medium text-text-muted tabular-nums">
            {weeksCompleted} {weeksCompleted === 1 ? "week" : "weeks"} completed
          </p>
        </div>
      </div>

      {/* Weeks Strip (Week 1 -> Week 2 -> Week 3) */}
      <div className="rounded-xl border border-border bg-bg-subtle/50 p-3.5 space-y-2">
        <p className="text-sm font-semibold text-text-primary">Weeks</p>
        <div className="flex items-center justify-between gap-1.5">
          {weekNodes.map((w, idx) => {
            const isCurrent = w === currentWeek;
            const isDone = w < currentWeek;
            return (
              <div key={w} className="flex items-center gap-1.5 flex-1">
                <div
                  className={`flex-1 min-h-[40px] px-2.5 py-1.5 rounded-xl border text-sm font-semibold flex items-center justify-center gap-1.5 tabular-nums ${
                    isCurrent
                      ? "bg-primary text-white border-primary"
                      : isDone
                        ? "bg-verified-bg border-verified-border text-verified-ink"
                        : "bg-bg-surface border-border text-text-muted"
                  }`}
                >
                  {isDone && (
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>Week {w}</span>
                </div>
                {idx < weekNodes.length - 1 && (
                  <ArrowRight
                    className="w-4 h-4 text-text-muted shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Five Skill Bars (animated with transform: scaleX) */}
      <div className="space-y-4">
        {AXES.map((axis) => {
          const score = Math.max(0, Math.min(100, Math.round(radar[axis.key])));
          const baseScore = baselineRadar
            ? Math.max(0, Math.min(100, Math.round(baselineRadar[axis.key])))
            : score;
          const delta = score - baseScore;

          return (
            <div key={axis.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-text-primary">
                  {axis.label}
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  {delta <= 0 && (
                    <span className="text-sm text-text-muted">
                      Starting point
                    </span>
                  )}
                  <span className="font-semibold text-text-secondary">
                    {score}%
                  </span>
                </div>
              </div>

              <div className="relative w-full h-3 rounded-full bg-bg-subtle overflow-hidden">
                <div
                  className="h-full w-full rounded-full bg-gradient-progress origin-left transition-transform duration-[var(--duration-slow)] ease-[var(--ease-enter)]"
                  style={{
                    transform: barsReady
                      ? `scaleX(${score / 100})`
                      : "scaleX(0)",
                  }}
                />
                {baseScore > 0 && baseScore < 100 && (
                  <span
                    title={`Starting point: ${baseScore}%`}
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 w-0.5 bg-text-primary/35"
                    style={{ left: `${baseScore}%` }}
                  />
                )}
              </div>

              {delta > 0 && (
                <div className="pt-0.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-verified-bg border border-verified-border text-verified-ink text-sm font-medium verify-pop">
                    +{delta} from {shippedItemName || "what you shipped"}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
