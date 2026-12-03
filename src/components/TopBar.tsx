"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, MoreHorizontal, RotateCcw } from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import { useCompass } from "@/components/CompassProvider";

export const NAV_ROUTES = [
  { href: "/", label: "This week" },
  { href: "/progress", label: "My progress" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/ai-help", label: "AI Help" },
] as const;

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    profile,
    sprint,
    isBusy,
    showDiagnostic,
    setShowDiagnostic,
    handleReset,
    streakStats,
  } = useCompass();

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [logoFlipped, setLogoFlipped] = useState(false);
  const flipTimerRef = useRef<number | null>(null);

  const hasActiveSprint = Boolean(profile && sprint);
  const activeIndex = Math.max(
    0,
    NAV_ROUTES.findIndex((r) => r.href === pathname)
  );

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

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

  function handleLogoClick() {
    if (!hasActiveSprint && showDiagnostic) {
      setShowDiagnostic(false);
      return;
    }

    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }

    setLogoFlipped((prev) => {
      const next = !prev;
      if (next) {
        flipTimerRef.current = window.setTimeout(() => {
          setLogoFlipped(false);
          flipTimerRef.current = null;
        }, 2500);
      }
      return next;
    });
  }

  const logoButton = (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleLogoClick}
        aria-label="Skillo"
        className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-xl"
      >
        <span className="logo-flip-scene block w-10 h-10 shrink-0">
          <span
            className="logo-flip-card block w-full h-full"
            data-flipped={logoFlipped ? "true" : "false"}
          >
            <span className="logo-flip-face logo-flip-front bg-teal text-white">
              <Bookmark
                className="w-4 h-4 fill-current"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <span
              className="logo-flip-face logo-flip-back bg-aqua text-text-primary font-[family-name:var(--font-display-stack)] text-[20px] font-bold leading-none tabular-nums"
              aria-hidden={!logoFlipped}
            >
              {streakStats.currentStreak}
            </span>
          </span>
        </span>
      </button>

      <Link
        href="/"
        onClick={() => {
          if (!hasActiveSprint && showDiagnostic) setShowDiagnostic(false);
        }}
        className="min-h-[44px] px-1 rounded-xl flex items-center text-[19px] font-bold tracking-tight text-text-primary font-[family-name:var(--font-display-stack)]"
      >
        Skillo
      </Link>
    </div>
  );

  return (
    <>
      <header className="bg-bg-surface sticky top-0 z-30">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-10">
            {logoButton}

            {hasActiveSprint && (
              <nav aria-label="Primary navigation" className="hidden lg:block relative">
                <div className="grid grid-cols-4 w-[500px]">
                  {NAV_ROUTES.map((route) => {
                    const active = pathname === route.href;
                    return (
                      <Link
                        key={route.href}
                        href={route.href}
                        aria-current={active ? "page" : undefined}
                        className={`min-h-[44px] px-3 flex items-center justify-center text-[15px] transition-colors duration-[var(--duration-tab)] ease-[var(--ease-out)] ${
                          active
                            ? "text-text-primary font-bold"
                            : "text-text-muted font-medium hover:text-text-primary"
                        }`}
                      >
                        {route.label}
                      </Link>
                    );
                  })}
                </div>
                <div
                  aria-hidden="true"
                  className="nav-pill-track pointer-events-none absolute -bottom-[10px] left-0 w-1/4 px-3"
                  style={{ transform: `translateX(${activeIndex * 100}%)` }}
                >
                  <div className="h-[3px] w-full bg-teal rounded-full" />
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
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary inline-flex items-center justify-center"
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
                    className="absolute right-0 mt-2 w-48 rounded-2xl bg-bg-surface shadow-[var(--shadow-overlay)] p-2 z-50 verify-pop"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmOpen(true);
                      }}
                      className="w-full min-h-[44px] px-3.5 rounded-xl text-left text-sm font-semibold text-urgent-ink hover:bg-urgent-bg inline-flex items-center gap-2"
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
            <div className="w-full max-w-sm rounded-2xl bg-bg-surface shadow-[var(--shadow-overlay)] p-6 space-y-4 modal-enter">
              <div className="space-y-1.5">
                <h2 id="reset-confirm-title" className="text-lg font-bold text-text-primary">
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
                  className="min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                >
                  Keep plan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    handleReset();
                    router.push("/");
                  }}
                  className="min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-urgent-ink text-white hover:opacity-90"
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
