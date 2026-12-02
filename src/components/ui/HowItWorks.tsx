"use client";

import { ArrowRight, Radar, ShieldCheck, SlidersHorizontal } from "lucide-react";

const STEPS = [
  {
    step: "Step 1",
    title: "Calibrate in 60 seconds",
    description:
      "Answer 3 quick track questions and optionally link GitHub so your starting radar reflects real skills, not guesses.",
    location: "60-Sec Diagnostic",
    icon: Radar,
    iconStyle: "bg-primary-soft text-primary-soft-ink border-primary/20",
  },
  {
    step: "Step 2",
    title: "Execute & adapt live",
    description:
      "Get 1 skill sprint, 1 weekend build, and 1 matched hackathon. Hit an exam crunch? Re-plan in one click with visible diffs.",
    location: "Sprint & Re-Plan Tabs",
    icon: SlidersHorizontal,
    iconStyle: "bg-diff-swapped-bg text-diff-swapped-ink border-diff-swapped-border",
  },
  {
    step: "Step 3",
    title: "Verify proof & level up",
    description:
      "Submit a public GitHub repo or code summary. Passing verification updates your Skill Radar and unlocks Week 2.",
    location: "Progress Tab & Verifier",
    icon: ShieldCheck,
    iconStyle: "bg-verified-bg text-verified-ink border-verified-border",
  },
] as const;

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-heading" className="space-y-6">
      <div className="space-y-1.5 max-w-[60ch]">
        <h2
          id="how-it-works-heading"
          className="text-xl md:text-2xl font-bold tracking-[-0.015em] text-text-primary"
        >
          How CompassOS works
        </h2>
        <p className="text-sm md:text-[15px] text-text-secondary leading-[1.55]">
          Three focused stages replace scattered roadmaps with a single weekly
          loop.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="relative flex flex-col">
              <article className="flex-1 rounded-xl border border-border bg-bg-surface p-5 md:p-6 flex flex-col justify-between gap-4 hover:border-border-strong transition-colors">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${item.iconStyle}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-mono font-semibold text-text-muted">
                      {item.step}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="text-sm text-text-secondary leading-[1.55]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                  <span className="text-text-muted">Where it lives</span>
                  <span className="font-mono font-medium text-primary">
                    {item.location}
                  </span>
                </div>
              </article>

              {idx < STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden md:flex items-center justify-center absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full border border-border bg-bg-surface text-text-muted"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
