"use client";

import { useState, useEffect } from "react";
import { ArrowRight, Clock, Github, Loader2, Sparkles, Target } from "lucide-react";
import { PROBE_BANK } from "@/data/probe-bank";
import type {
  AcademicMode,
  DiagnoseRequest,
  SprintMode,
  StudentProfile,
  TargetRole,
  WeeklySprint,
} from "@/lib/types";

interface DiagnosticIntakeProps {
  onComplete: (result: {
    profile: StudentProfile;
    sprint: WeeklySprint;
    mode: SprintMode;
  }) => void;
  onLoadAaravDemo: () => void;
}

const ROLES: TargetRole[] = [
  "AI/ML Engineer",
  "Full-Stack AI Builder",
  "Data & Analytics",
];

const ACADEMIC_MODES: AcademicMode[] = [
  "Normal Week",
  "Mid-Sem Crunch",
  "Lab/Exam Week",
];

const PROGRESS_STEPS = [
  "Analyzing skill gaps…",
  "Checking GitHub baseline…",
  "Planning Week 1 sprint…",
];

export function DiagnosticIntake({
  onComplete,
  onLoadAaravDemo,
}: DiagnosticIntakeProps) {
  const [name, setName] = useState("");
  const [targetRole, setTargetRole] = useState<TargetRole>("AI/ML Engineer");
  const [weeklyHours, setWeeklyHours] = useState<number>(8);
  const [academicMode, setAcademicMode] = useState<AcademicMode>("Normal Week");
  const [githubUsername, setGithubUsername] = useState("");
  const [probeAnswers, setProbeAnswers] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const questions = PROBE_BANK[targetRole];

  useEffect(() => {
    if (!isSubmitting) {
      setStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % PROGRESS_STEPS.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [isSubmitting]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const payload: DiagnoseRequest = {
      name: name.trim() || "Student Builder",
      targetRole,
      weeklyHours,
      academicMode,
      probeAnswers,
      githubUsername: githubUsername.trim(),
    };

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate Week 1 sprint.");
        setIsSubmitting(false);
        return;
      }
      onComplete(data);
    } catch {
      setError("Network error while diagnosing. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 md:py-10 space-y-6">
      {/* First-Visit Judge / Student Fast-Path Banner */}
      <section className="rounded-xl border border-border bg-bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            1-Click Demo Persona
          </div>
          <h2 className="text-lg font-semibold text-text-primary">
            Short on time? Load Aarav&apos;s Week 1 Mission Control
          </h2>
          <p className="text-sm text-text-secondary">
            Jump straight into a calibrated B.Tech CSE 1st-year profile to test
            live constraint re-planning and GitHub proof verification.
          </p>
        </div>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onLoadAaravDemo}
          className="min-h-[44px] px-4 py-2.5 rounded-md text-sm font-semibold bg-accent text-white hover:bg-accent-hover transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
        >
          Load Aarav Demo
        </button>
      </section>

      {/* 60-Second Reality Diagnostic Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-bg-surface p-5 md:p-7 space-y-6"
      >
        <div className="border-b border-border pb-4">
          <p className="text-xs font-mono uppercase tracking-wider text-primary font-semibold">
            60-Second Reality Diagnostic
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-text-primary mt-1 tracking-tight">
            Calibrate your real starting point
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            No 4-year wall of text. Answer 3 quick probes and get one
            synchronized sprint for <strong>this week</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="student-name"
              className="block text-sm font-medium text-text-primary mb-1.5"
            >
              Your Name <span className="text-text-muted">(optional)</span>
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav, Priya, Rohan"
              disabled={isSubmitting}
              className="w-full min-h-[44px] px-3 py-2 rounded-md border border-border bg-bg-surface text-text-primary text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="github-username"
              className="block text-sm font-medium text-text-primary mb-1.5"
            >
              GitHub Username <span className="text-text-muted">(optional)</span>
            </label>
            <div className="relative">
              <Github
                className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="github-username"
                type="text"
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
                placeholder="e.g. octocat (leave blank if Day-0)"
                disabled={isSubmitting}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-md border border-border bg-bg-surface text-text-primary text-sm font-mono focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Target Career Role */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-text-primary">
            <span className="inline-flex items-center gap-1.5">
              <Target className="w-4 h-4 text-primary" aria-hidden="true" />
              Target Career Direction
            </span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ROLES.map((role) => {
              const active = targetRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setTargetRole(role);
                    setProbeAnswers({});
                  }}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-md text-sm font-medium border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-primary-soft border-primary text-primary-soft-ink"
                      : "bg-bg-surface border-border text-text-primary hover:bg-bg-subtle"
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        {/* Weekly Hours + Academic Mode */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="weekly-hours"
                className="text-sm font-medium text-text-primary inline-flex items-center gap-1.5"
              >
                <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
                Realistic Weekly Hours
              </label>
              <span className="text-sm font-mono font-semibold text-primary tabular-nums">
                {weeklyHours} hrs/wk
              </span>
            </div>
            <input
              id="weekly-hours"
              type="range"
              min={3}
              max={20}
              value={weeklyHours}
              disabled={isSubmitting}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-[var(--color-primary)] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-text-muted font-mono tabular-nums">
              <span>3 hrs (crunch)</span>
              <span>10 hrs</span>
              <span>20 hrs</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-text-primary">
              College Schedule This Week
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ACADEMIC_MODES.map((m) => {
                const active = academicMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setAcademicMode(m)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-primary-soft border-primary text-primary-soft-ink"
                        : "bg-bg-surface border-border text-text-secondary hover:bg-bg-subtle"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Static 3-Question Track Probe */}
        <div className="space-y-4 pt-2 border-t border-border">
          <div>
            <h3 className="text-base font-semibold text-text-primary">
              Quick 3-Question Calibration ({targetRole})
            </h3>
            <p className="text-xs text-text-muted">
              Used to pinpoint real skill gaps before generating Week 1.
            </p>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <fieldset
                key={q.id}
                className="rounded-lg border border-border bg-bg-subtle/60 p-4 space-y-2.5"
              >
                <legend className="text-sm font-medium text-text-primary px-1">
                  {idx + 1}. {q.question}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = probeAnswers[q.id] === optIdx;
                    return (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-2.5 p-2.5 rounded-md border text-sm cursor-pointer transition-colors ${
                          selected
                            ? "bg-bg-surface border-primary text-text-primary font-medium"
                            : "bg-bg-surface/70 border-border text-text-secondary hover:border-border-strong"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={selected}
                          disabled={isSubmitting}
                          onChange={() =>
                            setProbeAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className="mt-0.5 accent-[var(--color-primary)]"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-error-border bg-error-bg px-3.5 py-2.5 text-sm text-error-ink"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[44px] px-5 py-2.5 rounded-md text-sm font-semibold bg-primary text-white hover:bg-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{PROGRESS_STEPS[stepIdx]}</span>
              </>
            ) : (
              <>
                <span>Generate Week 1 Sprint</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
