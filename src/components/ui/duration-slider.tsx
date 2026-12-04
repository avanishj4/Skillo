"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { CommitmentDuration } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Allowed commitment stops on the duration slider (in months). */
export const DURATION_STOPS: readonly CommitmentDuration[] = [1, 3, 6, 9, 12];

function getDurationBand(months: CommitmentDuration): {
  label: "Sprint" | "Term" | "Semester" | "Deep" | "Full year";
  tone: BadgeTone;
} {
  if (months === 1) return { label: "Sprint", tone: "slate-soft" };
  if (months === 3) return { label: "Term", tone: "periwinkle-soft" };
  if (months === 6) return { label: "Semester", tone: "teal-soft" };
  if (months === 9) return { label: "Deep", tone: "periwinkle" };
  return { label: "Full year", tone: "aqua" };
}

interface DurationSliderProps {
  value: CommitmentDuration;
  onChange: (months: CommitmentDuration) => void;
  label?: string;
  helperText?: string;
  describedById?: string;
  className?: string;
}

/**
 * Custom accessible pill-shaped commitment duration slider matching WeeklyHoursSlider.
 * Snaps strictly to [1, 3, 6, 9, 12] month stops so roadmap pacing stays balanced.
 */
export function DurationSlider({
  value,
  onChange,
  label = "Commitment length",
  helperText = "Projects and hackathons fit inside this timeline.",
  describedById,
  className,
}: DurationSliderProps) {
  const labelId = useId();
  const internalHelpId = useId();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stopIndex = Math.max(0, DURATION_STOPS.indexOf(value));
  const maxIndex = DURATION_STOPS.length - 1;
  const ratio = maxIndex > 0 ? stopIndex / maxIndex : 0;
  const band = getDurationBand(value);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const updateWidth = () => setTrackWidth(el.clientWidth);
    updateWidth();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function stopFromClientX(clientX: number): CommitmentDuration {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return value;
    const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const idx = Math.round(pct * maxIndex);
    return DURATION_STOPS[idx] ?? value;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const next = stopFromClientX(e.clientX);
    if (next !== value) onChange(next);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const next = stopFromClientX(e.clientX);
    if (next !== value) onChange(next);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    let nextIdx = stopIndex;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
      case "PageUp":
        nextIdx = Math.min(maxIndex, stopIndex + 1);
        break;
      case "ArrowLeft":
      case "ArrowDown":
      case "PageDown":
        nextIdx = Math.max(0, stopIndex - 1);
        break;
      case "Home":
        nextIdx = 0;
        break;
      case "End":
        nextIdx = maxIndex;
        break;
      default:
        return;
    }
    e.preventDefault();
    const nextVal = DURATION_STOPS[nextIdx];
    if (nextVal && nextVal !== value) onChange(nextVal);
  }

  const thumbWidth = 24;
  const travelWidth = Math.max(0, trackWidth - thumbWidth);
  const thumbX = ratio * travelWidth;
  const ariaDescribedBy = [internalHelpId, describedById]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("space-y-3 select-none", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="space-y-0.5">
          <span
            id={labelId}
            className="block text-sm font-semibold text-text-muted"
          >
            {label}
          </span>
          <p className="font-[family-name:var(--font-display-stack)] text-2xl sm:text-3xl font-bold text-text-primary tabular-nums leading-tight">
            {value} {value === 1 ? "month" : "months"}
          </p>
        </div>

        <Badge tone={band.tone} size="md">
          {band.label}
        </Badge>
      </div>

      {/* Accessible Pill Track */}
      <div className="relative py-3">
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-labelledby={labelId}
          aria-describedby={ariaDescribedBy}
          aria-valuemin={1}
          aria-valuemax={12}
          aria-valuenow={value}
          aria-valuetext={`${value} ${value === 1 ? "month" : "months"}, ${band.label}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative h-4 w-full rounded-full bg-periwinkle-soft cursor-pointer touch-none focus-visible:outline-2 focus-visible:outline-teal focus-visible:outline-offset-4"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full origin-left bg-teal"
            style={{
              transform: `scaleX(${Math.max(0.04, ratio)})`,
              transition: dragging
                ? "none"
                : "transform 220ms var(--ease-spring)",
            }}
          />

          {DURATION_STOPS.map((stop, idx) => {
            if (idx === 0 || idx === maxIndex) return null;
            const tickRatio = idx / maxIndex;
            const covered = stopIndex >= idx;
            return (
              <span
                key={stop}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-2 rounded-full transition-colors duration-[var(--duration-fast)]",
                  covered ? "bg-white/60" : "bg-slate/45"
                )}
                style={{ left: `${tickRatio * 100}%` }}
              />
            );
          })}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-0 w-6 h-7 rounded-full bg-bg-surface shadow-[var(--shadow-card)] flex items-center justify-center"
            style={{
              transform: `translate3d(${thumbX}px, -50%, 0) scale(${
                dragging ? 1.14 : 1
              })`,
              transition: dragging
                ? "none"
                : "transform 260ms var(--ease-spring)",
            }}
          >
            <span className="w-1.5 h-3.5 rounded-full bg-teal" />
          </div>
        </div>
      </div>

      {/* Stop labels */}
      <div className="flex items-center justify-between text-xs font-semibold text-text-muted tabular-nums">
        {DURATION_STOPS.map((stop) => (
          <span key={stop}>{stop}m</span>
        ))}
      </div>

      <p id={internalHelpId} className="text-xs font-medium text-text-muted">
        {helperText}
      </p>
    </div>
  );
}
