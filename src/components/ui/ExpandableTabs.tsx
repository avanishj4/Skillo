"use client";

import { useRef } from "react";
import type { LucideIcon } from "lucide-react";

export interface ExpandableTabItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

interface ExpandableTabsProps {
  tabs: ExpandableTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}

export function ExpandableTabs({
  tabs,
  activeId,
  onChange,
  ariaLabel = "Workspace sections",
}: ExpandableTabsProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIdx];
      onChange(targetTab.id);
      buttonRefs.current[nextIdx]?.focus();
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-bg-surface p-1.5"
    >
      {tabs.map((tab, idx) => {
        const Icon = tab.icon;
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={tab.label}
            title={tab.label}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`group relative flex items-center rounded-lg min-h-[40px] text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
              isActive
                ? "bg-primary-soft text-primary-soft-ink px-3.5 gap-2 font-semibold"
                : "text-text-muted hover:text-text-primary hover:bg-bg-subtle px-2.5 gap-0"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span
              className={`overflow-hidden whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
                isActive
                  ? "max-w-[160px] opacity-100"
                  : "max-w-0 opacity-0 sm:group-hover:max-w-[140px] sm:group-hover:opacity-100 sm:group-hover:ml-2"
              }`}
            >
              {tab.label}
            </span>
            {tab.badge !== undefined && tab.badge !== 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums leading-none ${
                  isActive
                    ? "bg-primary text-white"
                    : "bg-bg-subtle text-text-secondary border border-border"
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
