"use client";

import { CalendarDays, TrendingUp, Trophy, User } from "lucide-react";

export type BottomTab = "this-week" | "progress" | "hackathons" | "profile";

const NAV_ITEMS: Array<{
  id: BottomTab;
  label: string;
  icon: typeof CalendarDays;
}> = [
  { id: "this-week", label: "This week", icon: CalendarDays },
  { id: "progress", label: "My progress", icon: TrendingUp },
  { id: "hackathons", label: "Opportunities", icon: Trophy },
  { id: "profile", label: "Profile", icon: User },
];

interface BottomNavProps {
  activeTab: BottomTab;
  onChangeTab: (tab: BottomTab) => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab)
  );

  return (
    <nav
      aria-label="Main navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-[760px] mx-auto px-2 py-1.5">
        <div className="relative grid grid-cols-4">
          {/* Sliding Pill Indicator (transform only) */}
          <div
            aria-hidden="true"
            className="nav-pill-track pointer-events-none absolute inset-y-0 left-0 w-1/4 px-1"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          >
            <div className="w-full h-full rounded-2xl bg-primary-soft border border-primary/15" />
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={`group relative z-10 min-h-[52px] py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-xs sm:text-sm transition-colors duration-[var(--duration-tab)] ease-[var(--ease-enter)] ${
                  active
                    ? "text-primary-soft-ink font-semibold"
                    : "text-text-muted font-medium hover:text-text-primary"
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-[var(--duration-fast)] ease-[var(--ease-enter)] group-active:scale-90 ${
                    active ? "scale-105" : "scale-100"
                  }`}
                  strokeWidth={active ? 2 : 1.75}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
