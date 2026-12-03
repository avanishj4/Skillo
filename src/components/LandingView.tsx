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
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28 landing-enter">
      <div className="max-w-[660px] space-y-6 text-left">
        <div className="space-y-4">
          <h1 className="text-[length:var(--text-display)] font-bold tracking-[-0.03em] text-text-primary leading-[1.08]">
            Know what to build this week.
          </h1>
          <p className="text-[18px] text-text-secondary leading-[1.6] max-w-[48ch]">
            One learning task, one project to ship, and one real opportunity matched to your hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="btn-primary-hover min-h-[48px] px-7 py-3 rounded-xl text-[17px] font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
          >
            <span>Start your plan</span>
            <ArrowRight className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onLaunchWorkspace}
            className="min-h-[48px] px-3 py-2 rounded-xl text-[17px] font-medium text-text-secondary hover:text-primary underline underline-offset-4 inline-flex items-center"
          >
            Try a sample plan
          </button>
        </div>
      </div>
    </div>
  );
}
