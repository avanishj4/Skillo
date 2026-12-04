"use client";

import { ArrowRight, Check } from "lucide-react";

interface LandingViewProps {
  onLaunchWorkspace: () => void;
  onStartDiagnostic: () => void;
}

export function LandingView({
  onLaunchWorkspace,
  onStartDiagnostic,
}: LandingViewProps) {
  return (
    <section className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-24 lg:py-28 landing-enter">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left: Calm, decisive hero copy + single clear primary CTA */}
        <div className="lg:col-span-6 space-y-7 text-left">
          <div className="space-y-5">
            <h1 className="text-[length:var(--text-display)] font-bold tracking-[-0.03em] text-text-primary leading-[1.06]">
              Know what to build this week.
            </h1>
            <p className="text-[19px] text-text-secondary leading-[1.6] max-w-[44ch]">
              Built for first-year CS &amp; engineering students: turn your goal, weekly hours, and skill check into a day-by-day roadmap, verified projects, and matched opportunities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="btn-primary-hover min-h-[54px] px-8 py-3.5 rounded-2xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2.5"
            >
              <span>Build my weekly plan</span>
              <ArrowRight className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onLaunchWorkspace}
              className="min-h-[54px] px-5 py-3.5 rounded-2xl text-[17px] font-semibold text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary inline-flex items-center"
            >
              Try a sample plan
            </button>
          </div>

          <div className="pt-2 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-text-muted">
              How it works
            </p>
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm text-text-secondary">
              <li className="rounded-xl bg-bg-surface px-3.5 py-2.5">
                <span className="font-semibold text-text-primary">1. Goal &amp; hours:</span>{" "}
                Quick 4-step skill check.
              </li>
              <li className="rounded-xl bg-bg-surface px-3.5 py-2.5">
                <span className="font-semibold text-text-primary">2. Weekly plan:</span>{" "}
                Daily tasks fitted to your week.
              </li>
              <li className="rounded-xl bg-bg-surface px-3.5 py-2.5">
                <span className="font-semibold text-text-primary">3. Ship &amp; match:</span>{" "}
                Track streaks and opportunities.
              </li>
            </ol>
            <p className="text-xs text-text-muted">
              Your plan and progress are saved automatically on this device.
            </p>
          </div>
        </div>

        {/* Right: Calm, minimal architectural preview (3 slow 60fps looping elements) */}
        <div
          aria-hidden="true"
          className="lg:col-span-6 flex items-center justify-center"
        >
          <div className="w-full max-w-[460px] rounded-[28px] bg-bg-surface p-7 sm:p-9 space-y-8">
            {/* Element 1: Calm roadmap line that draws itself */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
                <span>Week 1</span>
                <span>Ship</span>
                <span>Week 2</span>
              </div>
              <div className="relative h-3 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-periwinkle-soft overflow-hidden">
                  <div className="h-full w-full rounded-full bg-teal landing-line-draw" />
                </div>
                <span className="absolute left-0 w-3 h-3 rounded-full bg-teal" />
                <span className="absolute left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-aqua" />
                <span className="absolute right-0 w-3 h-3 rounded-full bg-deep-green" />
              </div>
            </div>

            {/* Element 2: Small stack of task cards that gently fans and settles */}
            <div className="relative h-[168px] flex items-center justify-center">
              <div className="landing-fan-left absolute w-[220px] h-[142px] rounded-2xl bg-aqua p-4 flex flex-col justify-between text-text-primary">
                <span className="text-xs font-semibold">Opportunity</span>
                <span className="text-base font-bold leading-snug">
                  Campus AI Sprint
                </span>
              </div>

              <div className="landing-fan-right absolute w-[220px] h-[142px] rounded-2xl bg-periwinkle p-4 flex flex-col justify-between text-text-primary">
                <span className="text-xs font-semibold">This week</span>
                <span className="text-base font-bold leading-snug">
                  Notes Micro-Tool
                </span>
              </div>

              <div className="relative z-10 w-[236px] h-[148px] rounded-2xl bg-teal text-white p-5 flex flex-col justify-between">
                <span className="text-xs font-semibold opacity-90">Today</span>
                <span className="text-lg font-bold leading-snug">
                  NumPy Shapes &amp; Split
                </span>
              </div>
            </div>

            {/* Element 3: Single checklist row that gently ticks itself */}
            <div className="rounded-2xl bg-periwinkle-soft px-4 py-3.5 flex items-center gap-3">
              <span className="w-6 h-6 rounded-lg bg-deep-green text-white flex items-center justify-center shrink-0 landing-check-tick">
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
              <span className="text-sm font-semibold text-text-primary">
                Today&apos;s sprint step completed
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
