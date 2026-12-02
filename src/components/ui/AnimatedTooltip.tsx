"use client";

import type { ReactNode } from "react";

interface AnimatedTooltipProps {
  title: string;
  description?: string;
  children: ReactNode;
  align?: "center" | "left" | "right";
}

export function AnimatedTooltip({
  title,
  description,
  children,
  align = "center",
}: AnimatedTooltipProps) {
  const alignClasses =
    align === "left"
      ? "left-0 translate-x-0"
      : align === "right"
        ? "right-0 translate-x-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <div className="relative inline-flex group">
      {children}
      <div
        role="tooltip"
        className={`pointer-events-none absolute bottom-full mb-2.5 z-40 w-max max-w-[240px] ${alignClasses} opacity-0 scale-95 translate-y-1 group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:scale-100 group-focus-within:translate-y-0 transition-all duration-150 ease-[cubic-bezier(0.2,0.8,0.2,1)]`}
      >
        <div className="rounded-lg bg-text-primary px-3 py-2 text-left shadow-[var(--shadow-overlay)]">
          <p className="text-xs font-semibold text-white leading-snug">
            {title}
          </p>
          {description && (
            <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
