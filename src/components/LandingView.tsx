"use client";

import { ArrowRight } from "lucide-react";

interface LandingViewProps {
  onLaunchWorkspace: () => void;
  onStartDiagnostic: () => void;
}

export function LandingView({
  onLaunchWorkspace,
  onStartDiagnostic,
}: LandingViewProps) {
  return (
    <div className="max-w-[760px] mx-auto px-4 py-12 sm:py-16 flex flex-col items-center text-center landing-enter">
      <div className="w-full rounded-[18px] border border-border bg-bg-surface p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <h1 className="text-[length:var(--text-h1)] font-bold tracking-[-0.02em] text-text-primary leading-[1.2]">
            Know what to build this week.
          </h1>
          <p className="text-[17px] text-text-secondary leading-[1.6] max-w-[44ch] mx-auto">
            Your weekly career mission, proven by what you ship.
          </p>
        </div>

        <div className="space-y-2.5 pt-2 max-w-sm mx-auto">
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
          >
            <span>Start</span>
            <ArrowRight className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onLaunchWorkspace}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-text-muted hover:text-primary hover:bg-bg-subtle/70 inline-flex items-center justify-center"
          >
            Try demo student
          </button>
        </div>
      </div>
    </div>
  );
}
