"use client";

import type { SkillRadar as SkillRadarType } from "@/lib/types";

interface SkillRadarProps {
  radar: SkillRadarType;
  baselineRadar?: SkillRadarType | null;
}

const AXES: Array<{ key: keyof SkillRadarType; label: string }> = [
  { key: "logic", label: "Python/Logic" },
  { key: "mlFoundations", label: "Data/ML" },
  { key: "projects", label: "Projects" },
  { key: "shipping", label: "Git/Shipping" },
  { key: "competition", label: "Compete" },
];

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleRad: number
): { x: number; y: number } {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function buildPolygonPoints(
  radar: SkillRadarType,
  cx: number,
  cy: number,
  maxRadius: number
): string {
  return AXES.map((axis, idx) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
    const val = Math.max(0, Math.min(100, radar[axis.key])) / 100;
    const pt = polarToCartesian(cx, cy, maxRadius * val, angle);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(" ");
}

export function SkillRadar({ radar, baselineRadar }: SkillRadarProps) {
  const cx = 140;
  const cy = 128;
  const maxR = 76;
  const rings = [25, 50, 75, 100];

  const currentPoints = buildPolygonPoints(radar, cx, cy, maxR);
  const basePoints = baselineRadar
    ? buildPolygonPoints(baselineRadar, cx, cy, maxR)
    : null;

  const hasDelta =
    Boolean(baselineRadar) &&
    AXES.some((a) => radar[a.key] !== baselineRadar?.[a.key]);

  return (
    <section className="rounded-xl border border-border bg-bg-surface p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Skill Readiness Radar
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Moves only on verified proof of work
          </p>
        </div>
        {hasDelta && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-accent-soft text-accent-soft-ink">
            +Verified
          </span>
        )}
      </div>

      <div className="flex justify-center">
        <svg
          viewBox="0 0 280 256"
          className="w-full max-w-[280px] h-auto"
          role="img"
          aria-label="5-axis Skill Readiness Radar chart"
        >
          {rings.map((ring) => {
            const r = (maxR * ring) / 100;
            const ringPts = AXES.map((_, idx) => {
              const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
              const pt = polarToCartesian(cx, cy, r, angle);
              return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
            }).join(" ");
            return (
              <polygon
                key={ring}
                points={ringPts}
                fill="none"
                stroke="var(--color-radar-grid)"
                strokeWidth="1"
              />
            );
          })}

          {AXES.map((axis, idx) => {
            const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
            const end = polarToCartesian(cx, cy, maxR, angle);
            const labelPt = polarToCartesian(cx, cy, maxR + 24, angle);
            return (
              <g key={axis.key}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  stroke="var(--color-radar-grid)"
                  strokeWidth="1"
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-text-secondary text-[10.5px] font-medium"
                >
                  {axis.label}
                </text>
              </g>
            );
          })}

          {basePoints && hasDelta && (
            <polygon
              points={basePoints}
              fill="var(--color-radar-base-fill)"
              stroke="var(--color-radar-base-stroke)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          )}

          <polygon
            points={currentPoints}
            fill={
              hasDelta
                ? "var(--color-radar-delta-fill)"
                : "var(--color-radar-base-fill)"
            }
            stroke={
              hasDelta
                ? "var(--color-radar-delta-stroke)"
                : "var(--color-radar-base-stroke)"
            }
            strokeWidth="2"
            className="transition-all duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          />

          {AXES.map((axis, idx) => {
            const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
            const val = Math.max(0, Math.min(100, radar[axis.key])) / 100;
            const pt = polarToCartesian(cx, cy, maxR * val, angle);
            return (
              <circle
                key={`dot-${axis.key}`}
                cx={pt.x}
                cy={pt.y}
                r="3.2"
                fill={
                  hasDelta
                    ? "var(--color-radar-delta-stroke)"
                    : "var(--color-radar-base-stroke)"
                }
                className="transition-all duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
              />
            );
          })}
        </svg>
      </div>

      {hasDelta && (
        <div className="flex items-center justify-center gap-4 text-[11px] font-mono text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-primary" />
            Baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-accent" />
            Verified
          </span>
        </div>
      )}

      <ul className="divide-y divide-border/60 border-t border-border pt-2">
        {AXES.map((axis) => {
          const currentVal = radar[axis.key];
          const baseVal = baselineRadar?.[axis.key] ?? currentVal;
          const diff = currentVal - baseVal;
          return (
            <li
              key={axis.key}
              className="flex items-center justify-between py-1.5 text-xs"
            >
              <span className="text-text-secondary">{axis.label}</span>
              <span className="font-mono font-semibold text-text-primary tabular-nums">
                {currentVal}
                {diff > 0 && (
                  <span className="text-accent ml-1.5">(+{diff})</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
