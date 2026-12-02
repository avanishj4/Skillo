"use client";

import { useState } from "react";
import { Bookmark, MoreVertical, RotateCcw } from "lucide-react";
import type { SprintMode } from "@/lib/types";

interface TopBarProps {
  mode?: SprintMode | null;
  hasActiveSprint: boolean;
  isBusy: boolean;
  onLoadSampleScenario: () => void;
  onReset: () => void;
  onBrandClick?: () => void;
}

export function TopBar({
  mode,
  hasActiveSprint,
  isBusy,
  onReset,
  onBrandClick,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const brandContent = (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-primary-bright text-white flex items-center justify-center shrink-0">
        <Bookmark className="w-5 h-5 fill-current" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-2.5">
        <span className="text-lg font-bold tracking-tight text-text-primary font-[family-name:var(--font-display-stack)]">
          Skillo
        </span>
        {hasActiveSprint && mode && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-sm font-medium border ${
              mode === "live"
                ? "bg-verified-bg border-verified-border text-verified-ink"
                : "bg-warning-bg border-warning-border text-warning-ink"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                mode === "live" ? "bg-verified-ink" : "bg-warning-ink"
              }`}
            />
            {mode === "live" ? "Live AI" : "Sample plan"}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <>
      <header className="border-b border-border bg-bg-surface sticky top-0 z-30">
        <div className="max-w-[760px] mx-auto px-4 min-h-[64px] flex items-center justify-between gap-4">
          {onBrandClick ? (
            <button
              type="button"
              onClick={onBrandClick}
              className="min-h-[44px] px-1 -ml-1 rounded-xl hover:bg-bg-subtle/70 flex items-center"
              title="Back to Skillo home"
            >
              {brandContent}
            </button>
          ) : (
            brandContent
          )}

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
                <MoreVertical className="w-5 h-5" aria-hidden="true" />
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
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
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
        <div
          className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-bg-surface p-6 shadow-[var(--shadow-overlay)] space-y-5 verify-pop">
            <div className="space-y-1.5">
              <h2
                id="reset-confirm-title"
                className="text-xl font-bold text-text-primary"
              >
                Start over from scratch?
              </h2>
              <p className="text-base text-text-secondary">
                This clears your current week and saved progress.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 min-h-[44px] px-4 rounded-xl text-base font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onReset();
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl text-base font-semibold bg-error-ink text-white hover:opacity-90"
              >
                Start over
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
