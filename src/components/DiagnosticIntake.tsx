"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  Loader2,
} from "lucide-react";
import { LEVEL_LABELS, STREAM_META } from "@data/questions";
import { FocusTopicSelector } from "@/components/FocusTopicSelector";
import {
  createSkillCheckSession,
  IDK_OPTION_INDEX,
  submitSkillCheckAnswer,
  toSkillCheckResults,
  type SkillCheckSession,
} from "@/lib/skill-check";
import type {
  DiagnoseRequest,
  SkillLevel,
  SprintMode,
  StreamId,
  StudentProfile,
  WeeklySprint,
} from "@/lib/types";

interface DiagnosticIntakeProps {
  onComplete: (result: {
    profile: StudentProfile;
    sprint: WeeklySprint;
    mode: SprintMode;
  }) => void;
  onLoadSampleScenario: () => void;
  onBack?: () => void;
}

const STREAM_ORDER: StreamId[] = [
  "ai-data",
  "web-app",
  "cybersecurity",
  "core-engineering",
  "not-sure",
];

const HOUR_OPTIONS = [4, 8, 12, 16];

const GOAL_SUGGESTIONS = [
  "Build my first real project",
  "Get ready for hackathons",
  "Land a summer internship",
];

const PROGRESS_STEPS = [
  "Checking your answers…",
  "Matching your level…",
  "Picking this week’s mission…",
];

type OnboardingStep = "name" | "stream" | "goal-hours" | "skill-check" | "result";

export function DiagnosticIntake({
  onComplete,
  onBack,
}: DiagnosticIntakeProps) {
  const [step, setStep] = useState<OnboardingStep>("name");
  const [name, setName] = useState("");
  const [stream, setStream] = useState<StreamId>("ai-data");
  const [focusTopic, setFocusTopic] = useState<string>("auto");
  const [goal, setGoal] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(8);
  const [session, setSession] = useState<SkillCheckSession | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSubmitting) {
      setLoadingStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % PROGRESS_STEPS.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [isSubmitting]);

  function startSkillCheck() {
    const fresh = createSkillCheckSession(stream);
    setSession(fresh);
    setSelectedOption(null);
    setStep("skill-check");
  }

  function handleNextQuestion() {
    if (!session || selectedOption === null) return;
    const next = submitSkillCheckAnswer(session, selectedOption);
    setSession(next);
    setSelectedOption(null);
    if (next.finished) {
      setStep("result");
    }
  }

  async function submitOnboarding() {
    if (!session) return;
    setError(null);
    setIsSubmitting(true);

    const results = toSkillCheckResults(session);
    const payload: DiagnoseRequest = {
      name: name.trim() || "Student Builder",
      stream,
      focusTopic: focusTopic.trim() || "auto",
      goal: goal.trim() || `Grow in ${STREAM_META[stream].label}`,
      hoursPerWeek,
      level: results.levelReached,
      skillCheckResults: results,
      academicMode: "Normal Week",
      githubUsername: "",
    };

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.profile || !data.sprint) {
        setError(data.error || "Couldn't build your week. Try again.");
        return;
      }
      onComplete({
        profile: data.profile,
        sprint: data.sprint,
        mode: data.mode ?? "fallback",
      });
    } catch {
      setError("No internet. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleBack() {
    setError(null);
    if (step === "name") {
      onBack?.();
    } else if (step === "stream") {
      setStep("name");
    } else if (step === "goal-hours") {
      setStep("stream");
    } else if (step === "skill-check" || step === "result") {
      setStep("goal-hours");
    }
  }

  const progressPct = (() => {
    if (step === "name") return 15;
    if (step === "stream") return 30;
    if (step === "goal-hours") return 45;
    if (step === "skill-check" && session) {
      return Math.min(90, 50 + session.answers.length * 10);
    }
    return 100;
  })();

  if (isSubmitting) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-12">
        <div className="rounded-2xl border border-border bg-bg-surface p-8 text-center space-y-4 verify-pop">
          <Loader2
            className="w-8 h-8 text-primary spinner-fast mx-auto"
            aria-hidden="true"
          />
          <h1
            key={loadingStepIdx}
            className="text-xl font-bold text-text-primary step-enter"
          >
            {PROGRESS_STEPS[loadingStepIdx]}
          </h1>
          <p className="text-base text-text-secondary">
            Getting your week ready.
          </p>
        </div>
      </div>
    );
  }

  const currentQuestion = session?.currentQuestion;
  const levelChanged =
    session !== null && session.currentLevel !== session.previousLevel;
  const finalLevel: SkillLevel = session?.finalLevel ?? 1;

  return (
    <div className="max-w-[760px] mx-auto px-4 py-6 sm:py-8 space-y-5">
      {/* Top Progress Bar + Back Button */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === "name" && !onBack}
            className="min-h-[44px] px-3 -ml-3 rounded-xl text-sm font-medium text-text-secondary hover:bg-bg-subtle hover:text-text-primary inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Back</span>
          </button>

          <span className="text-sm font-medium text-text-muted tabular-nums">
            {step === "skill-check" && session
              ? `Question ${session.answers.length + 1} of up to 5`
              : step === "result"
                ? "Ready"
                : step === "name"
                  ? "Step 1 of 4"
                  : step === "stream"
                    ? "Step 2 of 4"
                    : "Step 3 of 4"}
          </span>
        </div>

        <div
          className="w-full h-2 rounded-full bg-bg-subtle overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full w-full bg-gradient-progress rounded-full origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-enter)]"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      {/* Step Card */}
      <div
        key={`${step}-${session?.answers.length ?? 0}`}
        className="rounded-[18px] border border-border bg-bg-surface p-5 sm:p-6 space-y-5 step-enter"
      >
        {step === "name" && (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-text-primary leading-snug">
                What should we call you?
              </h1>
              <p className="text-base text-text-secondary">
                We will personalise your weekly plan with this.
              </p>
            </div>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-text-primary">
                Your first name
              </span>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && name.trim()) {
                    setStep("stream");
                  }
                }}
                placeholder="e.g. Aarav"
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-border bg-bg-surface text-base text-text-primary placeholder:text-text-muted"
              />
            </label>

            <button
              type="button"
              onClick={() => setStep("stream")}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}

        {step === "stream" && (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-text-primary leading-snug">
                What are you most into right now?
              </h1>
              <p className="text-base text-text-secondary">
                Pick one area. You can change it anytime.
              </p>
            </div>

            <div className="space-y-3">
              {STREAM_ORDER.map((id) => {
                const info = STREAM_META[id];
                const selected = stream === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStream(id)}
                    className={`w-full min-h-[64px] p-4 rounded-2xl border text-left flex items-center justify-between gap-3 ${
                      selected
                        ? "border-primary-bright bg-primary-soft/50 text-text-primary"
                        : "border-border bg-bg-surface hover:bg-bg-subtle/60 text-text-primary"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="text-base font-semibold">
                        {info.label}
                      </div>
                      <div className="text-sm text-text-secondary">
                        {info.hint}
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? "border-primary-bright"
                          : "border-border-strong"
                      }`}
                    >
                      {selected && (
                        <span className="w-3 h-3 rounded-full bg-primary-bright" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStep("goal-hours")}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}

        {step === "goal-hours" && (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-text-primary leading-snug">
                Your goal &amp; weekly hours
              </h1>
              <p className="text-base text-text-secondary">
                We will size this week so it fits around college.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="student-goal"
                  className="block text-sm font-medium text-text-primary"
                >
                  What do you want to achieve this semester?
                </label>
                <input
                  id="student-goal"
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g. Build my first real project"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-border bg-bg-surface text-base text-text-primary placeholder:text-text-muted"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {GOAL_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setGoal(s)}
                      className="min-h-[44px] px-3 py-1.5 rounded-full text-sm font-medium border border-border bg-bg-subtle/60 text-text-secondary hover:bg-primary-soft hover:text-primary-soft-ink"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-sm font-medium text-text-primary">
                  Hours you can give this week
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {HOUR_OPTIONS.map((hrs) => {
                    const selected = hoursPerWeek === hrs;
                    return (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => setHoursPerWeek(hrs)}
                        className={`min-h-[52px] px-4 py-3 rounded-2xl border text-base font-semibold tabular-nums ${
                          selected
                            ? "border-primary bg-primary-soft text-primary-soft-ink"
                            : "border-border bg-bg-surface text-text-primary hover:bg-bg-subtle/60"
                        }`}
                      >
                        {hrs === 16 ? "16+ hrs" : `${hrs} hrs`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <FocusTopicSelector
                  stream={stream}
                  value={focusTopic}
                  onChange={setFocusTopic}
                  inputId="onboarding-focus-topic"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={startSkillCheck}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Start quick skill check</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}

        {step === "skill-check" && currentQuestion && session && (
          <>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  key={`lvl-${session.currentLevel}-${session.answers.length}`}
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border bg-primary-soft border-primary/25 text-primary-soft-ink ${
                    levelChanged ? "verify-pop" : ""
                  }`}
                >
                  {LEVEL_LABELS[session.currentLevel]}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-text-primary leading-snug whitespace-pre-line">
                {currentQuestion.question}
              </h1>
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((opt, idx) => {
                const selected = selectedOption === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full min-h-[56px] p-4 rounded-2xl border text-left text-base flex items-center justify-between gap-3 ${
                      selected
                        ? "border-primary-bright bg-primary-soft/50 text-text-primary font-semibold"
                        : "border-border bg-bg-surface text-text-primary hover:bg-bg-subtle/60"
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? "border-primary-bright"
                          : "border-border-strong"
                      }`}
                    >
                      {selected && (
                        <span className="w-3 h-3 rounded-full bg-primary-bright" />
                      )}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setSelectedOption(IDK_OPTION_INDEX)}
                className={`w-full min-h-[52px] p-4 rounded-2xl border text-left text-base flex items-center justify-between gap-3 ${
                  selectedOption === IDK_OPTION_INDEX
                    ? "border-primary bg-primary-soft text-text-primary font-semibold"
                    : "border-dashed border-border bg-bg-subtle/40 text-text-secondary hover:bg-bg-subtle"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>I don&apos;t know</span>
                </span>
                {selectedOption === IDK_OPTION_INDEX && (
                  <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" aria-hidden="true" />
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={selectedOption === null}
              onClick={handleNextQuestion}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}

        {step === "result" && session && (
          <>
            <div className="space-y-3 text-center py-2 verify-pop">
              <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-primary-soft border border-primary/25 text-primary-soft-ink text-sm font-semibold">
                <span>{LEVEL_LABELS[finalLevel]}</span>
              </div>

              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-snug">
                You&apos;re starting at Level {finalLevel} in{" "}
                {STREAM_META[stream].shortLabel}
              </h1>

              <p className="text-[17px] text-text-secondary max-w-[44ch] mx-auto">
                Your Week 1 plan is sized for your level and {hoursPerWeek}{" "}
                hrs/week.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-error-border bg-error-bg p-4 flex items-start gap-3 text-sm text-error-ink"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => void submitOnboarding()}
              className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Build my week</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
