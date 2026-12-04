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
import { DurationSlider } from "@/components/ui/duration-slider";
import { Indicator } from "@/components/ui/indicator";
import { WeeklyHoursSlider } from "@/components/ui/weekly-hours-slider";
import { formatCommitmentSummary } from "@/lib/roadmap";
import {
  createSkillCheckSession,
  IDK_OPTION_INDEX,
  submitSkillCheckAnswer,
  toSkillCheckResults,
  type SkillCheckSession,
} from "@/lib/skill-check";
import type {
  CommitmentDuration,
  DiagnoseRequest,
  Roadmap,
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
    roadmap?: Roadmap;
    mode: SprintMode;
    openRoadmapPopup?: boolean;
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
const DURATION_PRESETS: CommitmentDuration[] = [3, 6, 12];

const GOAL_SUGGESTIONS = [
  "Build my first real project",
  "Get ready for hackathons",
  "Land a summer internship",
];

const PROGRESS_STEPS = [
  "Checking your answers…",
  "Mapping months and weeks…",
  "Setting up your roadmap…",
];

type DetailStep =
  | "name"
  | "stream"
  | "goal"
  | "focus-topic"
  | "duration"
  | "hours";
type OnboardingStep = DetailStep | "skill-check" | "result";

const DETAIL_STEPS: Array<{ id: DetailStep; label: string }> = [
  { id: "name", label: "Name" },
  { id: "stream", label: "Stream" },
  { id: "goal", label: "Goal" },
  { id: "focus-topic", label: "Topics" },
  { id: "duration", label: "Duration" },
  { id: "hours", label: "Hours" },
];

const ONBOARDING_DRAFT_KEY = "skillo_onboarding_draft_v1";
const RESTORABLE_STEPS: ReadonlyArray<DetailStep> = [
  "name",
  "stream",
  "goal",
  "focus-topic",
  "duration",
  "hours",
];

export function DiagnosticIntake({
  onComplete,
  onBack,
}: DiagnosticIntakeProps) {
  const [step, setStep] = useState<OnboardingStep>("name");
  const [name, setName] = useState("");
  const [stream, setStream] = useState<StreamId>("ai-data");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [includeProjects, setIncludeProjects] = useState(true);
  const [includeHackathons, setIncludeHackathons] = useState(false);
  const [durationMonths, setDurationMonths] = useState<CommitmentDuration>(3);
  const [goal, setGoal] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(8);
  const [session, setSession] = useState<SkillCheckSession | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(false);

  // Restore in-progress onboarding draft across accidental page refreshes
  useEffect(() => {
    try {
      const raw = window.sessionStorage?.getItem(ONBOARDING_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<{
          step: OnboardingStep;
          name: string;
          stream: StreamId;
          selectedTopics: string[];
          includeProjects: boolean;
          includeHackathons: boolean;
          durationMonths: CommitmentDuration;
          goal: string;
          hoursPerWeek: number;
        }>;
        if (typeof parsed.name === "string") setName(parsed.name.slice(0, 120));
        if (parsed.stream && STREAM_ORDER.includes(parsed.stream)) {
          setStream(parsed.stream);
        }
        if (Array.isArray(parsed.selectedTopics)) {
          setSelectedTopics(
            parsed.selectedTopics
              .filter((t): t is string => typeof t === "string")
              .slice(0, 12)
          );
        }
        if (typeof parsed.includeProjects === "boolean") {
          setIncludeProjects(parsed.includeProjects);
        }
        if (typeof parsed.includeHackathons === "boolean") {
          setIncludeHackathons(parsed.includeHackathons);
        }
        if (
          parsed.durationMonths === 1 ||
          parsed.durationMonths === 3 ||
          parsed.durationMonths === 6 ||
          parsed.durationMonths === 9 ||
          parsed.durationMonths === 12
        ) {
          setDurationMonths(parsed.durationMonths);
        }
        if (typeof parsed.goal === "string") setGoal(parsed.goal.slice(0, 300));
        if (
          typeof parsed.hoursPerWeek === "number" &&
          parsed.hoursPerWeek >= 2 &&
          parsed.hoursPerWeek <= 24
        ) {
          setHoursPerWeek(parsed.hoursPerWeek);
        }
        if (parsed.step && RESTORABLE_STEPS.includes(parsed.step as DetailStep)) {
          setStep(parsed.step);
        } else if (parsed.step === "skill-check" || parsed.step === "result") {
          setStep("hours");
        }
      }
    } catch {
      // Ignore malformed draft
    } finally {
      setDraftHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!draftHydrated) return;
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage?.setItem(
          ONBOARDING_DRAFT_KEY,
          JSON.stringify({
            step,
            name,
            stream,
            selectedTopics,
            includeProjects,
            includeHackathons,
            durationMonths,
            goal,
            hoursPerWeek,
          })
        );
      } catch {
        // Ignore storage quota or restricted-mode errors
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [
    draftHydrated,
    durationMonths,
    goal,
    hoursPerWeek,
    includeHackathons,
    includeProjects,
    name,
    selectedTopics,
    step,
    stream,
  ]);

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
    if (!session || isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    const results = toSkillCheckResults(session);
    const focusSummary =
      selectedTopics.length > 0 ? selectedTopics.join(", ") : "auto";
    const payload: DiagnoseRequest = {
      name: name.trim() || "Student Builder",
      stream,
      focusTopic: focusSummary,
      topics: selectedTopics,
      includeProjects,
      includeHackathons,
      durationMonths,
      goal: goal.trim(),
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
        setError(data.error || "Couldn't build your roadmap. Try again.");
        return;
      }
      try {
        window.sessionStorage?.removeItem(ONBOARDING_DRAFT_KEY);
      } catch {
        // ignore
      }
      onComplete({
        profile: data.profile,
        sprint: data.sprint,
        roadmap: data.roadmap,
        mode: data.mode ?? "fallback",
        openRoadmapPopup: true,
      });
    } catch {
      setError("No internet. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const detailIndex = DETAIL_STEPS.findIndex((s) => s.id === step);

  function handleBack() {
    setError(null);
    if (step === "name") {
      onBack?.();
    } else if (detailIndex > 0) {
      setStep(DETAIL_STEPS[detailIndex - 1].id);
    } else if (step === "skill-check" || step === "result") {
      setStep("hours");
    }
  }

  function handleNextDetail() {
    if (detailIndex >= 0 && detailIndex < DETAIL_STEPS.length - 1) {
      setStep(DETAIL_STEPS[detailIndex + 1].id);
    } else {
      startSkillCheck();
    }
  }

  const progressPct = (() => {
    if (detailIndex >= 0) {
      return Math.round(((detailIndex + 1) / (DETAIL_STEPS.length + 2)) * 100);
    }
    if (step === "skill-check" && session) {
      return Math.min(92, 68 + session.answers.length * 5);
    }
    return 100;
  })();

  if (isSubmitting) {
    return (
      <div className="max-w-[640px] mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl bg-bg-surface p-8 sm:p-10 text-center space-y-4 verify-pop">
          <Loader2
            className="w-8 h-8 text-teal spinner-fast mx-auto"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <h1
            key={loadingStepIdx}
            className="text-xl font-bold text-text-primary step-enter"
          >
            {PROGRESS_STEPS[loadingStepIdx]}
          </h1>
          <p className="text-[17px] text-text-secondary">
            Putting your months and Week 1 together.
          </p>
        </div>
      </div>
    );
  }

  const currentQuestion = session?.currentQuestion;
  const levelChanged =
    session !== null && session.currentLevel !== session.previousLevel;
  const finalLevel: SkillLevel = session?.finalLevel ?? 1;

  function handleSkillCheckKeyDown(e: React.KeyboardEvent) {
    if (!currentQuestion) return;
    const order = [0, 1, 2, 3, IDK_OPTION_INDEX];
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      const idx = selectedOption === null ? -1 : order.indexOf(selectedOption);
      const next = order[(idx + 1) % order.length];
      setSelectedOption(next);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      const idx = selectedOption === null ? 0 : order.indexOf(selectedOption);
      const next = order[(idx - 1 + order.length) % order.length];
      setSelectedOption(next);
    } else if (e.key === "Enter" && selectedOption !== null) {
      e.preventDefault();
      handleNextQuestion();
    }
  }

  return (
    <div
      className={`max-w-[660px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 ${
        step === "hours" ? "pb-28 sm:pb-28" : ""
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === "name" && !onBack}
            className="min-h-[44px] px-3.5 -ml-2 rounded-xl text-sm font-semibold text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Back</span>
          </button>

          <span className="text-sm font-semibold text-text-muted tabular-nums">
            {step === "skill-check" && session
              ? `Question ${session.answers.length + 1} of up to 5`
              : step === "result"
                ? "Ready"
                : `Step ${detailIndex + 1} of ${DETAIL_STEPS.length}`}
          </span>
        </div>

        <div
          className="w-full h-2.5 rounded-full bg-periwinkle-soft overflow-hidden"
          role="progressbar"
          aria-label="Onboarding step progress"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full w-full bg-teal rounded-full origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)]"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      <div
        key={`${step}-${session?.answers.length ?? 0}`}
        className="rounded-3xl bg-bg-surface p-6 sm:p-8 space-y-6 step-enter"
      >
        {step === "name" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                What should we call you?
              </h1>
              <p className="text-[17px] text-text-secondary">
                We will personalise your weekly plan with this.
              </p>
            </div>

            <label className="block space-y-2">
              <span className="text-sm font-semibold text-text-primary">
                Your first name
              </span>
              <input
                type="text"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && name.trim()) {
                    setStep("stream");
                  }
                }}
                placeholder="e.g. Aarav"
                className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-slate-soft text-[17px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft"
              />
            </label>
          </>
        )}

        {step === "stream" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                What are you most into right now?
              </h1>
              <p className="text-[17px] text-text-secondary">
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
                    className={`w-full min-h-[64px] p-4 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors duration-[var(--duration-fast)] ${
                      selected
                        ? "bg-periwinkle text-text-primary"
                        : "bg-slate-soft hover:bg-periwinkle-soft text-text-primary"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="text-[17px] font-semibold">
                        {info.label}
                      </div>
                      <div className="text-sm text-text-secondary">
                        {info.hint}
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        selected ? "bg-teal" : "bg-bg-surface"
                      }`}
                    >
                      {selected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-white" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === "goal" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                What is your main goal this semester?
              </h1>
              <p className="text-[17px] text-text-secondary">
                Pick one below or write your own.
              </p>
            </div>

            <div className="space-y-3">
              <label htmlFor="student-goal" className="sr-only">
                Your semester goal
              </label>
              <input
                id="student-goal"
                type="text"
                maxLength={300}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleNextDetail();
                  }
                }}
                placeholder="e.g. Build my first real project"
                className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-slate-soft text-[17px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {GOAL_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setGoal(s)}
                    className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
                      goal === s
                        ? "bg-teal text-white"
                        : "bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === "focus-topic" && (
          <>
            <div className="space-y-2">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.12] tracking-[-0.02em]">
                What do you want to learn?
              </h1>
              <p className="text-[17px] text-text-secondary">
                Pick one or more topics, plus optional project and hackathon tracks.
              </p>
            </div>

            <FocusTopicSelector
              stream={stream}
              selectedTopics={selectedTopics}
              onTopicsChange={setSelectedTopics}
              includeProjects={includeProjects}
              onIncludeProjectsChange={setIncludeProjects}
              includeHackathons={includeHackathons}
              onIncludeHackathonsChange={setIncludeHackathons}
              label="Topics to learn"
              inputId="onboarding-focus-topic"
              hideHeader
            />
          </>
        )}

        {step === "duration" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                How long do you want to commit?
              </h1>
              <p className="text-[17px] text-text-secondary">
                Pick a timeframe. Projects and hackathons fit inside it.
              </p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {DURATION_PRESETS.map((months) => {
                  const selected = durationMonths === months;
                  return (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setDurationMonths(months)}
                      className={`min-h-[56px] px-4 py-3 rounded-2xl text-[17px] font-bold tabular-nums transition-colors duration-[var(--duration-fast)] ${
                        selected
                          ? "bg-teal text-white"
                          : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                      }`}
                    >
                      {months} months
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-slate-soft p-5 space-y-3">
                <DurationSlider
                  value={durationMonths}
                  onChange={setDurationMonths}
                  label="Or fine-tune commitment"
                  describedById="duration-total-caption"
                />
                <p
                  id="duration-total-caption"
                  className="text-sm font-semibold text-text-primary tabular-nums pt-1"
                >
                  {formatCommitmentSummary(durationMonths, hoursPerWeek)}
                </p>
              </div>
            </div>
          </>
        )}

        {step === "hours" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                How many hours can you give this week?
              </h1>
              <p className="text-[17px] text-text-secondary">
                We will size your tasks so they fit around classes.
              </p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {HOUR_OPTIONS.map((hrs) => {
                  const selected = hoursPerWeek === hrs;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setHoursPerWeek(hrs)}
                      className={`min-h-[56px] px-4 py-3 rounded-2xl text-[17px] font-bold tabular-nums transition-colors duration-[var(--duration-fast)] ${
                        selected
                          ? "bg-teal text-white"
                          : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                      }`}
                    >
                      {hrs === 16 ? "16+ hrs" : `${hrs} hrs`}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-slate-soft p-5 space-y-3">
                <WeeklyHoursSlider
                  value={hoursPerWeek}
                  onChange={setHoursPerWeek}
                  label="Or fine-tune weekly hours"
                  describedById="hours-total-caption"
                />
                <p
                  id="hours-total-caption"
                  className="text-sm font-semibold text-text-primary tabular-nums pt-1"
                >
                  {formatCommitmentSummary(durationMonths, hoursPerWeek)}
                </p>
              </div>
            </div>
          </>
        )}

        {detailIndex >= 0 && step !== "hours" && (
          <div className="pt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === "name" && !onBack}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Previous</span>
            </button>

            <div
              className="flex items-center gap-1"
              role="navigation"
              aria-label="Onboarding steps"
            >
              {DETAIL_STEPS.map((item, idx) => {
                const active = idx === detailIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStep(item.id)}
                    aria-label={`Go to ${item.label}`}
                    aria-current={active ? "step" : undefined}
                    className="min-w-[28px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-periwinkle-soft"
                  >
                    <span
                      className={`h-2.5 rounded-full transition-colors duration-[var(--duration-base)] ${
                        active
                          ? "w-6 bg-teal"
                          : idx < detailIndex
                            ? "w-2.5 bg-aqua"
                            : "w-2.5 bg-slate-soft"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNextDetail}
              className="btn-primary-hover min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-1.5"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}

        {step === "skill-check" && currentQuestion && session && (
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  key={`lvl-${session.currentLevel}-${session.answers.length}`}
                  className={levelChanged ? "verify-pop inline-block" : "inline-block"}
                >
                  <Indicator
                    kind="level"
                    label={LEVEL_LABELS[session.currentLevel]}
                  />
                </span>
              </div>

              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em] whitespace-pre-line">
                {currentQuestion.question}
              </h1>
            </div>

            <div
              className="space-y-3"
              role="radiogroup"
              aria-label="Answer choices"
            >
              {currentQuestion.options.map((opt, idx) => {
                const selected = selectedOption === idx;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedOption(idx)}
                    onKeyDown={handleSkillCheckKeyDown}
                    className={`w-full min-h-[56px] p-4 rounded-2xl text-left text-base flex items-center justify-between gap-3 transition-colors duration-[var(--duration-fast)] ${
                      selected
                        ? "bg-periwinkle text-text-primary font-semibold"
                        : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        selected ? "bg-teal" : "bg-bg-surface"
                      }`}
                    >
                      {selected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-white" />
                      )}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                role="radio"
                aria-checked={selectedOption === IDK_OPTION_INDEX}
                onClick={() => setSelectedOption(IDK_OPTION_INDEX)}
                onKeyDown={handleSkillCheckKeyDown}
                className={`w-full min-h-[52px] p-4 rounded-2xl text-left text-base flex items-center justify-between gap-3 ${
                  selectedOption === IDK_OPTION_INDEX
                    ? "bg-aqua-soft text-text-primary font-semibold"
                    : "bg-periwinkle-soft text-text-secondary hover:bg-periwinkle"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>I don&apos;t know</span>
                </span>
                {selectedOption === IDK_OPTION_INDEX && (
                  <span className="w-6 h-6 rounded-full bg-teal text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" aria-hidden="true" />
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={selectedOption === null}
              onClick={handleNextQuestion}
              className="btn-primary-hover w-full min-h-[52px] px-6 py-3 rounded-2xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}

        {step === "result" && session && (
          <>
            <div className="space-y-3 text-center py-2 verify-pop">
              <div className="flex justify-center">
                <Indicator kind="level" label={LEVEL_LABELS[finalLevel]} />
              </div>

              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-snug">
                You&apos;re starting at Level {finalLevel} in{" "}
                {STREAM_META[stream].shortLabel}
              </h1>

              <p className="text-[17px] text-text-secondary max-w-[44ch] mx-auto">
                {formatCommitmentSummary(durationMonths, hoursPerWeek)}.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-urgent-bg p-4 flex items-start gap-3 text-sm text-urgent-ink"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void submitOnboarding()}
              aria-describedby="build-roadmap-caption"
              className="btn-primary-hover w-full min-h-[52px] px-6 py-3 rounded-2xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
            >
              <span>Build your roadmap</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <p
              id="build-roadmap-caption"
              className="text-xs font-medium text-text-muted text-center"
            >
              Creates your month-by-month map and Day 1 tasks.
            </p>
          </>
        )}
      </div>

      {step === "hours" && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-bg-surface shadow-[0_-4px_18px_-6px_rgba(13,38,34,0.08)] px-4 sm:px-6 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <div className="max-w-[660px] mx-auto flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[48px] px-5 py-2.5 rounded-xl text-[16px] font-semibold bg-slate-soft text-text-primary hover:bg-periwinkle-soft inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleNextDetail}
              className="btn-primary-hover min-h-[48px] px-7 py-2.5 rounded-xl text-[16px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-2"
            >
              <span>Finish</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
