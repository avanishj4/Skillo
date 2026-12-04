"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { ProgressAreaMetric } from "@/lib/progress-config";

const animatedCardIds = new Set<string>();

interface ProgressMetricCardProps {
  metric: ProgressAreaMetric;
  accentColor?: string;
  trackColor?: string;
  surfaceBg?: string;
  variant?: "hero" | "standard";
}

/**
 * VO2-Max inspired flat progress card:
 * Title top-left, segmented arc ring with large centered number & one-word status,
 * and one plain-language sentence underneath. Animates on first view only.
 */
export const ProgressMetricCard = memo(function ProgressMetricCard({
  metric,
  accentColor = "var(--color-teal)",
  trackColor = "var(--color-periwinkle-soft)",
  surfaceBg = "bg-bg-surface",
  variant = "standard",
}: ProgressMetricCardProps) {
  const alreadyAnimated = animatedCardIds.has(metric.id);
  const [displayPct, setDisplayPct] = useState<number>(() =>
    alreadyAnimated ? metric.pct : 0
  );
  const rootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (animatedCardIds.has(metric.id) || prefersReduced) {
      animatedCardIds.add(metric.id);
      setDisplayPct(metric.pct);
      return;
    }

    let frameId = 0;
    let started = false;

    const runAnimation = () => {
      if (started) return;
      started = true;
      animatedCardIds.add(metric.id);
      const start = performance.now();
      const duration = 680;
      const target = metric.pct;

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        // Strong cubic ease-out
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplayPct(Math.round(target * eased));
        if (t < 1) {
          frameId = window.requestAnimationFrame(tick);
        } else {
          setDisplayPct(target);
        }
      };

      frameId = window.requestAnimationFrame(tick);
    };

    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      runAnimation();
      return () => {
        if (frameId) window.cancelAnimationFrame(frameId);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          runAnimation();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [metric.id, metric.pct]);

  const segments = 24;
  const litSegments = Math.round((displayPct / 100) * segments);
  const isHero = variant === "hero";
  const size = isHero ? 196 : 168;
  const cx = size / 2;
  const cy = size / 2;
  const radius = isHero ? 78 : 66;
  const strokeWidth = isHero ? 13 : 11;

  // 270-degree open bottom horseshoe arc (135deg to 405deg)
  const startDeg = 135;
  const sweepDeg = 270;
  const stepDeg = sweepDeg / (segments - 1);

  const segmentCoords = Array.from({ length: segments }, (_, i) => {
    const angle = ((startDeg + i * stepDeg) * Math.PI) / 180;
    const innerR = radius - strokeWidth * 0.45;
    const outerR = radius + strokeWidth * 0.45;
    return {
      x1: cx + Math.cos(angle) * innerR,
      y1: cy + Math.sin(angle) * innerR,
      x2: cx + Math.cos(angle) * outerR,
      y2: cy + Math.sin(angle) * outerR,
      lit: i < litSegments,
    };
  });

  return (
    <article
      ref={rootRef}
      className={`rounded-3xl ${surfaceBg} p-6 sm:p-7 flex flex-col justify-between gap-5`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className={`${
            isHero ? "text-[length:var(--text-h2)]" : "text-lg"
          } font-bold text-text-primary`}
        >
          {metric.title}
        </h2>
        <span className="text-sm font-semibold text-text-muted tabular-nums">
          {metric.id === "overall"
            ? `${metric.pct}%`
            : `${metric.completed}/${metric.total}`}
        </span>
      </div>

      <div className="flex items-center justify-center py-1">
        <div
          className="relative flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            aria-hidden="true"
          >
            {segmentCoords.map((seg, idx) => (
              <line
                key={idx}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke={seg.lit ? accentColor : trackColor}
                strokeWidth={isHero ? 5.5 : 4.5}
                strokeLinecap="round"
              />
            ))}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className={`font-[family-name:var(--font-display-stack)] font-bold text-text-primary tabular-nums leading-none ${
                isHero ? "text-[2.75rem]" : "text-[2.25rem]"
              }`}
            >
              {displayPct}
            </span>
            <span className="text-sm font-semibold text-text-secondary mt-1.5">
              {metric.statusWord}
            </span>
          </div>
        </div>
      </div>

      <p
        aria-live="polite"
        className="text-[15px] text-text-secondary leading-relaxed text-center max-w-[34ch] mx-auto"
      >
        {metric.sentence}
      </p>
    </article>
  );
});
