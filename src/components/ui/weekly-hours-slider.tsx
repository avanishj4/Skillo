"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const HOURS_SLIDER_MIN = 2;
export const HOURS_SLIDER_MAX = 24;
export const HOURS_SLIDER_STEP = 1; // Whole-hour snap
export const HOURS_SLIDER_TICKS = [4, 8, 12, 16, 20, 24] as const;

const PARTICLE_VECTORS: ReadonlyArray<{ x: number; y: number; color: string }> = [
  { x: -24, y: -18, color: "var(--color-aqua)" },
  { x: -14, y: -26, color: "var(--color-teal)" },
  { x: 0, y: -28, color: "var(--color-aqua)" },
  { x: 14, y: -24, color: "var(--color-periwinkle)" },
  { x: 24, y: -16, color: "var(--color-aqua)" },
  { x: -20, y: 18, color: "var(--color-periwinkle)" },
  { x: -6, y: 24, color: "var(--color-aqua)" },
  { x: 10, y: 22, color: "var(--color-teal)" },
  { x: 22, y: 14, color: "var(--color-aqua)" },
];

export function getWeeklyHoursBand(hours: number): {
  label: "Light" | "Steady" | "Focused" | "Intense";
  tone: BadgeTone;
} {
  if (hours <= 5) return { label: "Light", tone: "slate-soft" };
  if (hours <= 10) return { label: "Steady", tone: "periwinkle-soft" };
  if (hours <= 16) return { label: "Focused", tone: "teal-soft" };
  return { label: "Intense", tone: "aqua" };
}

interface WeeklyHoursSliderProps {
  value: number;
  onChange: (hours: number) => void;
  min?: number;
  max?: number;
  label?: string;
  describedById?: string;
  className?: string;
}

/**
 * Custom accessible pill-shaped weekly hours slider in Skillo tokens.
 * - Snaps to whole hours (1h step) with tick marks every 4h (4, 8, 12, 16, 20, 24)
 * - GPU-composited thumb translation + scaleX fill
 * - Short spring on release-to-snap
 * - Subtle Aqua glow pulse + brief 9-particle burst at maximum (skipped under reduced-motion)
 */
export function WeeklyHoursSlider({
  value,
  onChange,
  min = HOURS_SLIDER_MIN,
  max = HOURS_SLIDER_MAX,
  label = "Weekly hours",
  describedById,
  className,
}: WeeklyHoursSliderProps) {
  const labelId = useId();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [maxBurstKey, setMaxBurstKey] = useState(0);
  const prevValueRef = useRef(value);
  const burstTimerRef = useRef<number | null>(null);

  const clampedValue = Math.min(max, Math.max(min, Math.round(value)));
  const ratio = max > min ? (clampedValue - min) / (max - min) : 0;
  const band = getWeeklyHoursBand(clampedValue);
  const isAtMax = clampedValue === max;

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

  useEffect(() => {
    const wasMax = prevValueRef.current === max;
    prevValueRef.current = clampedValue;

    if (!wasMax && isAtMax && !prefersReducedMotion()) {
      setMaxBurstKey((k) => k + 1);
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
      burstTimerRef.current = window.setTimeout(() => {
        setMaxBurstKey(0);
        burstTimerRef.current = null;
      }, 560);
    }
  }, [clampedValue, isAtMax, max]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  function valueFromClientX(clientX: number): number {
    const el = trackRef.current;
    if (!el) return clampedValue;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return clampedValue;
    const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(min + pct * (max - min));
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const next = valueFromClientX(e.clientX);
    if (next !== clampedValue) onChange(next);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const next = valueFromClientX(e.clientX);
    if (next !== clampedValue) onChange(next);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    let next = clampedValue;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = Math.min(max, clampedValue + 1);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = Math.max(min, clampedValue - 1);
        break;
      case "PageUp":
        next = Math.min(max, clampedValue + 4);
        break;
      case "PageDown":
        next = Math.max(min, clampedValue - 4);
        break;
      case "Home":
        next = min;
        break;
      case "End":
        next = max;
        break;
      default:
        return;
    }
    e.preventDefault();
    if (next !== clampedValue) onChange(next);
  }

  // Thumb geometry: 24px wide pill centered along usable track width
  const thumbWidth = 24;
  const travelWidth = Math.max(0, trackWidth - thumbWidth);
  const thumbX = ratio * travelWidth;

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
            {clampedValue} hrs/week
          </p>
        </div>

        <Badge tone={band.tone} size="md">
          {band.label}
        </Badge>
      </div>

      {/* Accessible Slider Track */}
      <div className="relative py-3">
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-labelledby={labelId}
          aria-describedby={describedById}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={clampedValue}
          aria-valuetext={`${clampedValue} hours per week, ${band.label}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative h-4 w-full rounded-full bg-periwinkle-soft cursor-pointer touch-none focus-visible:outline-2 focus-visible:outline-teal focus-visible:outline-offset-4"
        >
          {/* Teal Fill */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 rounded-full origin-left",
              isAtMax ? "bg-aqua" : "bg-teal"
            )}
            style={{
              transform: `scaleX(${Math.max(0.02, ratio)})`,
              transition: dragging
                ? "none"
                : "transform 220ms var(--ease-spring), background-color 180ms var(--ease-enter)",
            }}
          />

          {/* Tick Marks */}
          {HOURS_SLIDER_TICKS.filter((t) => t > min && t < max).map((tick) => {
            const tickRatio = (tick - min) / (max - min);
            const isCovered = clampedValue >= tick;
            return (
              <span
                key={tick}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[2px] h-2 rounded-full transition-colors duration-[var(--duration-fast)]",
                  isCovered ? "bg-white/60" : "bg-slate/45"
                )}
                style={{ left: `${tickRatio * 100}%` }}
              />
            );
          })}

          {/* Max glow pulse (restrained, Aqua, < 600ms) */}
          {maxBurstKey > 0 && (
            <span
              key={`glow-${maxBurstKey}`}
              aria-hidden="true"
              className="slider-max-glow pointer-events-none absolute inset-0 rounded-full bg-aqua/45"
            />
          )}

          {/* Pill Thumb */}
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
            <span
              className={cn(
                "w-1.5 h-3.5 rounded-full transition-colors duration-[var(--duration-fast)]",
                isAtMax ? "bg-aqua" : "bg-teal"
              )}
            />

            {/* Brief 9-particle burst at maximum */}
            {maxBurstKey > 0 &&
              PARTICLE_VECTORS.map((p, idx) => (
                <span
                  key={`${maxBurstKey}-${idx}`}
                  className="slider-max-particle pointer-events-none absolute w-1.5 h-1.5 rounded-full"
                  style={
                    {
                      backgroundColor: p.color,
                      ["--px" as string]: `${p.x}px`,
                      ["--py" as string]: `${p.y}px`,
                    } as CSSProperties
                  }
                />
              ))}
          </div>
        </div>
      </div>

      {/* Min / Max / Scale hints */}
      <div className="flex items-center justify-between text-xs font-semibold text-text-muted tabular-nums">
        <span>{min}h · Light</span>
        <span>12h · Focused</span>
        <span>{max}h · Intense</span>
      </div>
    </div>
  );
}
