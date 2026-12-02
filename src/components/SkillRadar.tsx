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
  const cx = 130;
  const cy = 120;
  const maxR = 78;
  const rings = [25, 50, 75, 100];

  const currentPoints = buildPolygonPoints(radar, cx, cy, maxR);
  const basePoints = baselineRadar
    ? buildPolygonPoints(baselineRadar, cx, cy, maxR)
    : null;

  const hasDelta =
    baselineRadar &&
    AXES.some((a) => radar[a.key] !== baselineRadar[a.key]);

  return (
    <section className="rounded-xl border border-border bg-bg-surface p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Skill Readiness Radar
          </h2>
          <p className="text-xs text-text-muted">
            Moves only on verified proof-of-work
          </p>
        </div>
        {hasDelta && (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-accent-soft text-accent-soft-ink">
            +Verified
          </span>
        )}
      </div>

      <div className="flex justify-center">
        <svg
          viewBox="0 0 260 245"
          className="w-full max-w-[260px] h-auto"
          role="img"
          aria-label="5-axis Skill Readiness Radar"
        >
          {/* Concentric Grid Rings */}
          {rings.map((pct) => {
            const pts = AXES.map((_, idx) => {
              const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
              const p = polarToCartesian(cx, cy, (maxR * pct) / 100, angle);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(" ");
            return (
              <polygon
                key={pct}
                points={pts}
                fill="none"
                stroke="var(--color-radar-grid)"
                strokeWidth="1"
              />
            );
          })}

          {/* Axis Lines & Labels */}
          {AXES.map((axis, idx) => {
            const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
            const outer = polarToCartesian(cx, cy, maxR, angle);
            const labelPt = polarToCartesian(cx, cy, maxR + 22, angle);
            return (
              <g key={axis.key}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="var(--color-radar-grid)"
                  strokeWidth="1"
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-[var(--color-text-secondary)] text-[10px] font-medium"
                >
                  {axis.label}
                </text>
              </g>
            );
          })}

          {/* Baseline Polygon (when delta exists) */}
          {basePoints && hasDelta && (
            <polygon
              points={basePoints}
              fill="var(--color-radar-base-fill)"
              stroke="var(--color-radar-base-stroke)"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
          )}

          {/* Current Polygon */}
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
            style={{ transition: "all 250ms cubic-bezier(0.2, 0.8, 0.2, 1)" }}
          />
        </svg>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-border text-xs">
        {AXES.map((axis) => {
          const val = radar[axis.key];
          const prev = baselineRadar?.[axis.key];
          const diff = prev !== undefined ? val - prev : 0;
          return (
            <div key={axis.key} className="flex items-center justify-between">
              <dt className="text-text-secondary">{axis.label}</dt>
              <dd className="font-mono font-semibold text-text-primary tabular-nums">
                {val}
                {diff > 0 && (
                  <span className="ml-1 text-accent">+{diff}</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
