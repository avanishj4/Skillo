"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Github,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";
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
  onLoadSampleScenario: () => void;
}

const ROLES: Array<{ value: TargetRole; hint: string }> = [
  { value: "AI/ML Engineer", hint: "NumPy, ML pipelines, model eval" },
  { value: "Full-Stack AI Builder", hint: "Next.js, APIs, LLM workflows" },
  { value: "Data & Analytics", hint: "SQL, Pandas, exploratory metrics" },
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
  onLoadSampleScenario,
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
  const answeredCount = questions.filter(
    (q) => typeof probeAnswers[q.id] === "number"
  ).length;

  useEffect(() => {
    if (!isSubmitting) {
      setStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % PROGRESS_STEPS.length);
    }, 1700);
    return () => clearInterval(timer);
  }, [isSubmitting]);

  async function submitDiagnostic() {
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
      if (!res.ok || !data.profile || !data.sprint) {
        setError(
          data.error || "Could not generate your Week 1 sprint. Please try again."
        );
        return;
      }
      onComplete({
        profile: data.profile,
        sprint: data.sprint,
        mode: data.mode ?? "fallback",
      });
    } catch {
      setError("Network error while running diagnostic. Check your connection and retry.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitDiagnostic();
  }

  return (
    <div className="max-w-[920px] mx-auto px-4 md:px-6 lg:px-8 py-8 md:py-10 space-y-6">
      {/* Focused Header */}
      <section className="rounded-xl border border-border bg-bg-surface p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl md:text-2xl font-bold tracking-[-0.015em] text-text-primary">
            60-Second Reality Diagnostic
          </h1>
          <p className="text-sm text-text-secondary max-w-[54ch]">
            Calibrate your real starting point with a quick track probe and
            optional GitHub check to build your Week 1 sprint.
          </p>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onLoadSampleScenario}
          className="min-h-[40px] shrink-0 px-4 py-2 rounded-lg text-sm font-semibold border border-border bg-bg-subtle text-text-primary hover:bg-primary-soft hover:border-primary hover:text-primary-soft-ink disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
          Try Aarav Demo
        </button>
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-bg-surface p-5 md:p-7 space-y-7"
      >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                Your Track &amp; Weekly Capacity
              </h2>
              <p className="text-xs text-text-muted">
                No self-reported skill sliders — calibrated by your answers
                below.
              </p>
            </div>
            <span className="text-xs font-mono text-text-muted tabular-nums">
              {answeredCount}/{questions.length} probe answered
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-error-border bg-error-bg px-4 py-3 text-sm text-error-ink flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void submitDiagnostic()}
                  disabled={isSubmitting}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-error-ink text-white hover:opacity-90"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="px-2 py-1.5 text-xs font-mono underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Identity & GitHub */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-text-primary">
                First Name (optional)
              </span>
              <input
                type="text"
                value={name}
                disabled={isSubmitting}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Aarav"
                className="w-full min-h-[44px] rounded-md border border-border bg-bg-surface px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-primary"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-text-primary inline-flex items-center gap-1.5">
                <Github className="w-4 h-4 text-text-muted" aria-hidden="true" />
                GitHub Username (optional)
              </span>
              <input
                type="text"
                value={githubUsername}
                disabled={isSubmitting}
                onChange={(e) => setGithubUsername(e.target.value)}
                placeholder="Leave blank if Day-0"
                className="w-full min-h-[44px] rounded-md border border-border bg-bg-surface px-3 text-sm font-mono text-text-primary placeholder:text-text-muted focus:border-primary"
              />
            </label>
          </div>

          {/* Target Career Track */}
          <div className="space-y-2.5">
            <span className="text-sm font-medium text-text-primary inline-flex items-center gap-1.5">
              <Target className="w-4 h-4 text-primary" aria-hidden="true" />
              Target Career Direction
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ROLES.map((role) => {
                const selected = targetRole === role.value;
                return (
                  <button
                    key={role.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setTargetRole(role.value);
                      setProbeAnswers({});
                    }}
                    className={`min-h-[64px] rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      selected
                        ? "bg-primary-soft border-primary text-primary-soft-ink"
                        : "bg-bg-surface border-border text-text-primary hover:bg-bg-subtle hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{role.value}</span>
                      {selected && (
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p
                      className={`text-xs mt-1 ${
                        selected ? "text-primary-soft-ink/85" : "text-text-muted"
                      }`}
                    >
                      {role.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weekly Hours & Academic Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2 rounded-lg border border-border bg-bg-subtle/60 p-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="weekly-hours-slider"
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
                id="weekly-hours-slider"
                type="range"
                min={3}
                max={20}
                value={weeklyHours}
                disabled={isSubmitting}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-xs font-mono text-text-muted tabular-nums">
                <span>3 hrs (crunch)</span>
                <span>10 hrs</span>
                <span>20 hrs</span>
              </div>
            </div>

            <div className="space-y-2.5 flex flex-col justify-center">
              <span className="text-sm font-medium text-text-primary block">
                Current College Week
              </span>
              <div className="grid grid-cols-3 gap-2">
                {ACADEMIC_MODES.map((mode) => {
                  const selected = academicMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setAcademicMode(mode)}
                      className={`min-h-[44px] rounded-md border px-2.5 py-2 text-xs font-medium text-center leading-tight ${
                        selected
                          ? "bg-primary-soft border-primary text-primary-soft-ink font-semibold"
                          : "bg-bg-surface border-border text-text-secondary hover:bg-bg-subtle hover:border-border-strong"
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3-Question Track Probe */}
          <div className="space-y-4 pt-2 border-t border-border">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-text-primary">
                Quick Calibration Probe — {targetRole}
              </h3>
              <span className="text-xs text-text-muted">
                Pinpoints your highest-leverage Week 1 gap
              </span>
            </div>

            <div className="space-y-4">
              {questions.map((q, qIdx) => (
                <fieldset
                  key={q.id}
                  disabled={isSubmitting}
                  className="rounded-lg border border-border bg-bg-subtle/50 p-4"
                >
                  <legend className="text-sm font-medium text-text-primary leading-snug mb-3 float-left w-full">
                    <span className="font-mono text-xs text-primary mr-2 tabular-nums">
                      Q{qIdx + 1}
                    </span>
                    {q.question}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 clear-both">
                    {q.options.map((opt, optIdx) => {
                      const chosen = probeAnswers[q.id] === optIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setProbeAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`min-h-[44px] rounded-md border px-3 py-2 text-left text-xs leading-snug ${
                            chosen
                              ? "bg-primary text-white border-primary font-medium"
                              : "bg-bg-surface border-border text-text-secondary hover:bg-bg-subtle hover:border-border-strong"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[48px] px-6 py-3 rounded-lg text-sm font-semibold bg-primary text-white hover:bg-primary-hover disabled:opacity-50 inline-flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{PROGRESS_STEPS[stepIdx]}</span>
                </>
              ) : (
                <span>Calibrate &amp; Build Week 1 Sprint</span>
              )}
            </button>

            <span className="text-xs text-text-muted">
              Saved locally in your browser. No sign-up required.
            </span>
          </div>
        </form>
    </div>
  );
}
