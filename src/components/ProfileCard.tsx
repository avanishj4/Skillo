"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  AlertCircle,
  Check,
  HelpCircle,
  Loader2,
  Pencil,
  RefreshCw,
  X,
} from "lucide-react";
import { LEVEL_LABELS, STREAM_META } from "@data/questions";
import { FocusTopicSelector } from "@/components/FocusTopicSelector";
import { DurationSlider } from "@/components/ui/duration-slider";
import { Indicator } from "@/components/ui/indicator";
import { AppModal } from "@/components/ui/modal";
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
  SkillCheckResults,
  SkillLevel,
  StreamId,
  StudentProfile,
} from "@/lib/types";

interface ProfileCardProps {
  profile: StudentProfile;
  isRefreshingPlan: boolean;
  needsPlanUpdate: boolean;
  initialEditOpen?: boolean;
  onConsumeInitialEdit?: () => void;
  onSaveProfile: (
    patch: {
      name: string;
      stream: StreamId;
      focusTopic?: string;
      topics?: string[];
      includeProjects?: boolean;
      includeHackathons?: boolean;
      durationMonths?: CommitmentDuration;
      goal: string;
      hoursPerWeek: number;
      level: SkillLevel;
      skillCheckResults?: SkillCheckResults;
    },
    planRelevantChanged: boolean
  ) => void;
  onUpdatePlan: () => void;
  onDismissPlanBanner: () => void;
}

const STREAM_ORDER: StreamId[] = [
  "ai-data",
  "web-app",
  "cybersecurity",
  "core-engineering",
  "not-sure",
];

function inferStream(profile: StudentProfile): StreamId {
  if (profile.stream) return profile.stream;
  if (profile.targetRole === "Full-Stack AI Builder") return "web-app";
  return "ai-data";
}

export function ProfileCard({
  profile,
  isRefreshingPlan,
  needsPlanUpdate,
  initialEditOpen = false,
  onConsumeInitialEdit,
  onSaveProfile,
  onUpdatePlan,
  onDismissPlanBanner,
}: ProfileCardProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const savedNoticeTimerRef = useRef<number | null>(null);
  const focusReturnTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedNoticeTimerRef.current !== null) {
        window.clearTimeout(savedNoticeTimerRef.current);
      }
      if (focusReturnTimerRef.current !== null) {
        window.clearTimeout(focusReturnTimerRef.current);
      }
    };
  }, []);

  const currentStream = inferStream(profile);
  const currentFocusTopic =
    profile.topics && profile.topics.length > 0
      ? profile.topics.join(", ")
      : profile.focusTopic?.trim() || "auto";
  const currentTopics =
    profile.topics && profile.topics.length > 0
      ? profile.topics
      : currentFocusTopic.toLowerCase() === "auto"
        ? []
        : currentFocusTopic
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
  const currentIncludeProjects = profile.includeProjects ?? true;
  const currentIncludeHackathons = profile.includeHackathons ?? false;
  const currentDuration: CommitmentDuration = profile.durationMonths ?? 3;
  const currentLevel: SkillLevel = profile.level ?? 1;
  const currentHours = profile.hoursPerWeek ?? profile.weeklyHours;
  const currentGoal = profile.goal?.trim() ?? "";

  const [draftName, setDraftName] = useState(profile.name);
  const [draftStream, setDraftStream] = useState<StreamId>(currentStream);
  const [draftTopics, setDraftTopics] = useState<string[]>(currentTopics);
  const [draftIncludeProjects, setDraftIncludeProjects] = useState<boolean>(
    currentIncludeProjects
  );
  const [draftIncludeHackathons, setDraftIncludeHackathons] = useState<boolean>(
    currentIncludeHackathons
  );
  const [draftDuration, setDraftDuration] =
    useState<CommitmentDuration>(currentDuration);
  const [draftHours, setDraftHours] = useState<number>(currentHours);
  const [draftGoal, setDraftGoal] = useState(currentGoal);
  const [draftLevel, setDraftLevel] = useState<SkillLevel>(currentLevel);
  const [draftResults, setDraftResults] = useState<SkillCheckResults | undefined>(
    profile.skillCheckResults
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const [retakingCheck, setRetakingCheck] = useState(false);
  const [checkSession, setCheckSession] = useState<SkillCheckSession | null>(
    null
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const editButtonRef = useRef<HTMLButtonElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const errorId = useId();

  useEffect(() => {
    if (initialEditOpen) {
      setEditOpen(true);
      onConsumeInitialEdit?.();
    }
  }, [initialEditOpen, onConsumeInitialEdit]);

  useEffect(() => {
    if (editOpen) {
      setDraftName(profile.name);
      setDraftStream(inferStream(profile));
      const topicsFromProfile =
        profile.topics && profile.topics.length > 0
          ? profile.topics
          : profile.focusTopic && profile.focusTopic.toLowerCase() !== "auto"
            ? profile.focusTopic
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
            : [];
      setDraftTopics(topicsFromProfile);
      setDraftIncludeProjects(profile.includeProjects ?? true);
      setDraftIncludeHackathons(profile.includeHackathons ?? false);
      setDraftDuration(profile.durationMonths ?? 3);
      setDraftHours(profile.hoursPerWeek ?? profile.weeklyHours);
      setDraftGoal(profile.goal?.trim() ?? "");
      setDraftLevel(profile.level ?? 1);
      setDraftResults(profile.skillCheckResults);
      setValidationError(null);
      setRetakingCheck(false);
      setCheckSession(null);
      setSelectedOption(null);

      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [editOpen, profile]);

  function closeModal() {
    setEditOpen(false);
    setRetakingCheck(false);
    if (focusReturnTimerRef.current !== null) {
      window.clearTimeout(focusReturnTimerRef.current);
    }
    focusReturnTimerRef.current = window.setTimeout(() => {
      editButtonRef.current?.focus();
      focusReturnTimerRef.current = null;
    }, 0);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = draftName.trim();
    if (!trimmedName) {
      setValidationError("Please enter your name.");
      nameInputRef.current?.focus();
      return;
    }
    if (
      !Number.isFinite(draftHours) ||
      draftHours < 1 ||
      draftHours > 40
    ) {
      setValidationError("Weekly hours must be between 1 and 40.");
      return;
    }

    const trimmedGoal = draftGoal.trim();
    const nextFocusTopic =
      draftTopics.length > 0 ? draftTopics.join(", ") : "auto";
    const topicsChanged =
      draftTopics.join("|").toLowerCase() !==
      currentTopics.join("|").toLowerCase();
    const planRelevantChanged =
      draftStream !== currentStream ||
      topicsChanged ||
      draftIncludeProjects !== currentIncludeProjects ||
      draftIncludeHackathons !== currentIncludeHackathons ||
      draftDuration !== currentDuration ||
      trimmedGoal !== currentGoal ||
      draftHours !== currentHours ||
      draftLevel !== currentLevel;

    onSaveProfile(
      {
        name: trimmedName,
        stream: draftStream,
        focusTopic: nextFocusTopic,
        topics: draftTopics,
        includeProjects: draftIncludeProjects,
        includeHackathons: draftIncludeHackathons,
        durationMonths: draftDuration,
        goal: trimmedGoal,
        hoursPerWeek: draftHours,
        level: draftLevel,
        skillCheckResults: draftResults,
      },
      planRelevantChanged
    );

    setSavedNotice(true);
    if (savedNoticeTimerRef.current !== null) {
      window.clearTimeout(savedNoticeTimerRef.current);
    }
    savedNoticeTimerRef.current = window.setTimeout(() => {
      setSavedNotice(false);
      savedNoticeTimerRef.current = null;
    }, 2500);
    closeModal();
  }

  function handleStartRetake() {
    const fresh = createSkillCheckSession(draftStream);
    setCheckSession(fresh);
    setSelectedOption(null);
    setRetakingCheck(true);
  }

  function handleNextRetakeQuestion() {
    if (!checkSession || selectedOption === null) return;
    const next = submitSkillCheckAnswer(checkSession, selectedOption);
    setCheckSession(next);
    setSelectedOption(null);
    if (next.finished) {
      const results = toSkillCheckResults(next);
      setDraftLevel(results.levelReached);
      setDraftResults(results);
      setRetakingCheck(false);
    }
  }

  const initial = (profile.name.trim()[0] || "S").toUpperCase();

  return (
    <>
      <section className="rounded-3xl bg-bg-surface p-6 sm:p-7 space-y-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                aria-hidden="true"
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-teal text-white font-bold text-base sm:text-lg flex items-center justify-center shrink-0"
              >
                {initial}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <h2 className="text-lg sm:text-xl font-bold text-text-primary truncate">
                  {profile.name}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-text-muted tabular-nums">
                  {STREAM_META[currentStream].label} · {currentDuration}m ·{" "}
                  {currentHours} hrs/week
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {savedNotice && (
                <Indicator
                  kind="status"
                  tone="deep-green-soft"
                  label="Saved"
                  size="sm"
                />
              )}
              <button
                ref={editButtonRef}
                type="button"
                onClick={() => setEditOpen(true)}
                className="min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-sm font-semibold bg-slate-soft text-text-primary hover:bg-periwinkle-soft inline-flex items-center gap-1.5"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Indicator kind="level" label={LEVEL_LABELS[currentLevel]} size="sm" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-2xl bg-periwinkle-soft p-4 space-y-1">
            <p className="text-xs font-semibold text-text-muted">Goal</p>
            <p className="text-[16px] font-semibold text-text-primary leading-snug">
              {currentGoal || "No goal set yet"}
            </p>
          </div>
          <div className="rounded-2xl bg-teal-soft p-4 space-y-1">
            <p className="text-xs font-semibold text-text-muted">Focus topic</p>
            <p className="text-[16px] font-semibold text-text-primary leading-snug">
              {currentFocusTopic.toLowerCase() === "auto"
                ? "Let AI choose for me"
                : currentFocusTopic}
            </p>
          </div>
        </div>

        {needsPlanUpdate && (
          <div
            role="status"
            className="rounded-2xl bg-periwinkle p-4 flex flex-wrap items-center justify-between gap-3 verify-pop"
          >
            <p className="text-sm font-semibold text-text-primary">
              Your profile changed. Update your weekly plan?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isRefreshingPlan}
                onClick={onUpdatePlan}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-2"
              >
                {isRefreshingPlan ? (
                  <>
                    <Loader2 className="w-4 h-4 spinner-fast" aria-hidden="true" />
                    <span>Updating…</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Update my plan</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={isRefreshingPlan}
                onClick={onDismissPlanBanner}
                aria-label="Dismiss"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface text-text-primary hover:bg-periwinkle-soft inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      <AnimatePresence>
        {editOpen && (
          <AppModal
            title={retakingCheck ? "Retake skill check" : "Edit profile"}
            headerTone="periwinkle-soft"
            size="md"
            onClose={closeModal}
            footer={
              retakingCheck && checkSession?.currentQuestion ? (
                <>
                  <button
                    type="button"
                    onClick={() => setRetakingCheck(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-secondary hover:bg-periwinkle"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedOption === null}
                    onClick={handleNextRetakeQuestion}
                    className="btn-primary-hover flex-1 min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
                  >
                    Continue
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="edit-profile-form"
                    className="btn-primary-hover flex-1 sm:flex-none min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
                  >
                    Save changes
                  </button>
                </>
              )
            }
          >
            {retakingCheck && checkSession?.currentQuestion ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <Indicator
                    kind="level"
                    label={LEVEL_LABELS[checkSession.currentLevel]}
                    size="sm"
                  />
                  <span className="text-sm font-medium text-text-muted tabular-nums">
                    Question {checkSession.answers.length + 1} of up to 5
                  </span>
                </div>

                <p className="text-lg font-bold text-text-primary leading-snug whitespace-pre-line">
                  {checkSession.currentQuestion.question}
                </p>

                <div role="radiogroup" aria-label="Answer choices" className="space-y-2.5">
                  {checkSession.currentQuestion.options.map((opt, idx) => {
                    const selected = selectedOption === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSelectedOption(idx)}
                        className={`w-full min-h-[52px] p-3.5 rounded-2xl text-left text-base flex items-center justify-between gap-3 ${
                          selected
                            ? "bg-periwinkle text-text-primary font-semibold"
                            : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                        }`}
                      >
                        <span>{opt}</span>
                        <span
                          aria-hidden="true"
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            selected ? "bg-teal" : "bg-bg-surface"
                          }`}
                        >
                          {selected && (
                            <span className="w-2 h-2 rounded-full bg-white" />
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
                    className={`w-full min-h-[48px] p-3.5 rounded-2xl text-left text-base flex items-center justify-between gap-3 ${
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
                      <Check className="w-4 h-4 text-teal" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <form
                id="edit-profile-form"
                onSubmit={handleSave}
                className="space-y-5"
              >
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold text-text-primary">
                    Name
                  </span>
                  <input
                    ref={nameInputRef}
                    type="text"
                    maxLength={120}
                    value={draftName}
                    aria-invalid={Boolean(validationError)}
                    aria-describedby={validationError ? errorId : undefined}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                  />
                </label>

                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-text-primary">
                    Stream
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {STREAM_ORDER.map((id) => {
                      const selected = draftStream === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setDraftStream(id)}
                          className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left text-sm flex items-center justify-between gap-2 ${
                            selected
                              ? "bg-periwinkle text-text-primary font-semibold"
                              : "bg-slate-soft text-text-secondary hover:bg-periwinkle-soft"
                          }`}
                        >
                          <span>{STREAM_META[id].label}</span>
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                              selected ? "bg-teal" : "bg-bg-surface"
                            }`}
                          >
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-white" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1">
                  <FocusTopicSelector
                    stream={draftStream}
                    selectedTopics={draftTopics}
                    onTopicsChange={setDraftTopics}
                    includeProjects={draftIncludeProjects}
                    onIncludeProjectsChange={setDraftIncludeProjects}
                    includeHackathons={draftIncludeHackathons}
                    onIncludeHackathonsChange={setDraftIncludeHackathons}
                    inputId="profile-focus-topic"
                  />
                </div>

                <div className="rounded-2xl bg-slate-soft p-4 space-y-3">
                  <DurationSlider
                    value={draftDuration}
                    onChange={setDraftDuration}
                    label="Commitment duration"
                    describedById="profile-commitment-caption"
                  />
                  <p
                    id="profile-commitment-caption"
                    className="text-xs font-semibold text-text-primary tabular-nums"
                  >
                    {formatCommitmentSummary(draftDuration, draftHours)}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-soft p-4">
                  <WeeklyHoursSlider
                    value={draftHours}
                    onChange={setDraftHours}
                    label="Weekly hours"
                    describedById="profile-commitment-caption"
                  />
                </div>

                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold text-text-primary">
                    Goal
                  </span>
                  <input
                    type="text"
                    maxLength={300}
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(e.target.value)}
                    placeholder="e.g. Build my first real project"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-slate-soft text-base text-text-primary focus:bg-periwinkle-soft"
                  />
                </label>

                <div className="rounded-2xl bg-periwinkle-soft p-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-text-primary">
                    Current level: {LEVEL_LABELS[draftLevel]}
                  </p>
                  <button
                    type="button"
                    onClick={handleStartRetake}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-teal hover:bg-aqua-soft"
                  >
                    Retake skill check
                  </button>
                </div>

                {validationError && (
                  <div
                    id={errorId}
                    role="alert"
                    className="rounded-xl bg-urgent-bg p-3.5 flex items-center gap-2 text-sm font-medium text-urgent-ink"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <p>{validationError}</p>
                  </div>
                )}
              </form>
            )}
          </AppModal>
        )}
      </AnimatePresence>
    </>
  );
}
