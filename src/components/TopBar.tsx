"use client";

import { useEffect, useState } from "react";
import { Bookmark, MoreHorizontal, RotateCcw } from "lucide-react";
import type { BottomTab } from "@/components/BottomNav";
import { ModalPortal } from "@/components/ModalPortal";
import type { SprintMode } from "@/lib/types";

const DESKTOP_TABS: Array<{ id: BottomTab; label: string }> = [
  { id: "this-week", label: "This week" },
  { id: "progress", label: "My progress" },
  { id: "hackathons", label: "Opportunities" },
  { id: "profile", label: "Profile" },
];

interface TopBarProps {
  mode?: SprintMode | null;
  hasActiveSprint: boolean;
  activeTab?: BottomTab;
  onChangeTab?: (tab: BottomTab) => void;
  isBusy: boolean;
  onLoadSampleScenario: () => void;
  onReset: () => void;
  onBrandClick?: () => void;
}

export function TopBar({
  hasActiveSprint,
  activeTab = "this-week",
  onChangeTab,
  isBusy,
  onReset,
  onBrandClick,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const activeIndex = Math.max(
    0,
    DESKTOP_TABS.findIndex((t) => t.id === activeTab)
  );

  useEffect(() => {
    if (!menuOpen && !confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, confirmOpen]);

  const brandContent = (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
        <Bookmark className="w-4 h-4 fill-current" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <span className="text-lg font-bold tracking-tight text-text-primary font-[family-name:var(--font-display-stack)]">
        Skillo
      </span>
    </div>
  );

  return (
    <>
      <header className="border-b border-border bg-bg-surface sticky top-0 z-30">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-10">
            {onBrandClick ? (
              <button
                type="button"
                onClick={onBrandClick}
                className="min-h-[44px] px-1.5 -ml-1.5 rounded-xl hover:bg-bg-subtle flex items-center"
                title="Back to Skillo home"
              >
                {brandContent}
              </button>
            ) : (
              brandContent
            )}

            {hasActiveSprint && onChangeTab && (
              <nav
                aria-label="Primary navigation"
                className="hidden lg:block relative"
              >
                <div className="grid grid-cols-4 w-[480px]">
                  {DESKTOP_TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onChangeTab(tab.id)}
                        aria-current={active ? "page" : undefined}
                        className={`min-h-[44px] px-3 text-[15px] text-center transition-colors duration-[var(--duration-tab)] ease-[var(--ease-enter)] ${
                          active
                            ? "text-text-primary font-semibold"
                            : "text-text-muted font-medium hover:text-text-primary"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <div
                  aria-hidden="true"
                  className="nav-pill-track pointer-events-none absolute -bottom-[10px] left-0 w-1/4 px-3"
                  style={{ transform: `translateX(${activeIndex * 100}%)` }}
                >
                  <div className="h-[2px] w-full bg-primary rounded-full" />
                </div>
              </nav>
            )}
          </div>

          {hasActiveSprint && (
            <div className="relative">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Open menu"
                aria-expanded={menuOpen}
                className="min-h-[44px] min-w-[44px] rounded-xl text-text-secondary hover:bg-bg-subtle hover:text-text-primary inline-flex items-center justify-center"
              >
                <MoreHorizontal className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] p-1.5 z-50 verify-pop"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmOpen(true);
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium text-error-ink hover:bg-error-bg inline-flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Start over</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {confirmOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-confirm-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmOpen(false);
            }}
          >
            <div className="w-full max-w-sm rounded-2xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] p-6 space-y-4 modal-enter">
              <div className="space-y-1.5">
                <h2
                  id="reset-confirm-title"
                  className="text-lg font-bold text-text-primary"
                >
                  Start over?
                </h2>
                <p className="text-[17px] text-text-secondary">
                  This clears your current plan and progress from this browser.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-semibold border border-border text-text-primary hover:bg-bg-subtle"
                >
                  Keep plan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    onReset();
                  }}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-error-ink text-white hover:opacity-90"
                >
                  Start over
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
