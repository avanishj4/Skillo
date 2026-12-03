"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Compass, MessageSquare, TrendingUp } from "lucide-react";

export type BottomTab = "this-week" | "progress" | "hackathons" | "ai-help";

const NAV_ITEMS = [
  { href: "/", id: "this-week", label: "This week", icon: CalendarDays },
  { href: "/progress", id: "progress", label: "Progress", icon: TrendingUp },
  { href: "/opportunities", id: "hackathons", label: "Opportunities", icon: Compass },
  { href: "/ask-skillo", id: "ask-skillo", label: "Ask Skillo", icon: MessageSquare },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.href === pathname)
  );

  return (
    <nav
      aria-label="Main navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-bg-surface shadow-[0_-4px_18px_-6px_rgba(13,38,34,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-[760px] mx-auto px-1.5 py-2">
        <div className="relative grid grid-cols-4">
          <div
            aria-hidden="true"
            className="nav-pill-track pointer-events-none absolute inset-y-0 left-0 w-1/4 px-0.5"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          >
            <div className="w-full h-full rounded-2xl bg-aqua-soft" />
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group relative z-10 min-h-[52px] py-1.5 px-0.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] sm:text-sm tracking-[-0.01em] transition-colors duration-[var(--duration-tab)] ease-[var(--ease-out)] ${
                  active
                    ? "text-text-primary font-bold"
                    : "text-text-muted font-medium hover:text-text-primary"
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] group-active:scale-90 ${
                    active ? "scale-105 text-teal" : "scale-100"
                  }`}
                  strokeWidth={active ? 2.1 : 1.75}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
