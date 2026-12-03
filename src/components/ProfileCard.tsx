"use client";

import { useEffect, useRef, useState } from "react";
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
import { ModalPortal } from "@/components/ModalPortal";
import {
  createSkillCheckSession,
  IDK_OPTION_INDEX,
  submitSkillCheckAnswer,
  toSkillCheckResults,
  type SkillCheckSession,
} from "@/lib/skill-check";
import type {
  SkillCheckResults,
  SkillLevel,
  StreamId,
  StudentProfile,
} from "@/lib/types";

interface ProfileCardProps {
  profile: StudentProfile;
  isRefreshingPlan: boolean;
  needsPlanUpdate: boolean;
  onSaveProfile: (
    patch: {
      name: string;
      stream: StreamId;
      focusTopic?: string;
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
  onSaveProfile,
  onUpdatePlan,
  onDismissPlanBanner,
}: ProfileCardProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const currentStream = inferStream(profile);
  const currentFocusTopic = profile.focusTopic?.trim() || "auto";
  const currentLevel: SkillLevel = profile.level ?? 1;
  const currentHours = profile.hoursPerWeek ?? profile.weeklyHours;
  const currentGoal = profile.goal || profile.targetRole;

  const [draftName, setDraftName] = useState(profile.name);
  const [draftStream, setDraftStream] = useState<StreamId>(currentStream);
  const [draftFocusTopic, setDraftFocusTopic] = useState<string>(currentFocusTopic);
  const [draftHours, setDraftHours] = useState<number>(currentHours);
  const [draftGoal, setDraftGoal] = useState(currentGoal);
  const [draftLevel, setDraftLevel] = useState<SkillLevel>(currentLevel);
  const [draftResults, setDraftResults] = useState<SkillCheckResults | undefined>(
    profile.skillCheckResults
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  // Inline retake skill check state
  const [retakingCheck, setRetakingCheck] = useState(false);
  const [checkSession, setCheckSession] = useState<SkillCheckSession | null>(
    null
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const editButtonRef = useRef<HTMLButtonElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editOpen) {
      setDraftName(profile.name);
      setDraftStream(inferStream(profile));
      setDraftFocusTopic(profile.focusTopic?.trim() || "auto");
      setDraftHours(profile.hoursPerWeek ?? profile.weeklyHours);
      setDraftGoal(profile.goal || profile.targetRole);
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
    setTimeout(() => {
      editButtonRef.current?.focus();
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

    const trimmedGoal = draftGoal.trim() || `Grow in ${STREAM_META[draftStream].label}`;
    const nextFocusTopic = draftFocusTopic.trim() || "auto";
    const planRelevantChanged =
      draftStream !== currentStream ||
      nextFocusTopic.toLowerCase() !== currentFocusTopic.toLowerCase() ||
      trimmedGoal !== currentGoal ||
      draftHours !== currentHours ||
      draftLevel !== currentLevel;

    onSaveProfile(
      {
        name: trimmedName,
        stream: draftStream,
        focusTopic: nextFocusTopic,
        goal: trimmedGoal,
        hoursPerWeek: draftHours,
        level: draftLevel,
        skillCheckResults: draftResults,
      },
      planRelevantChanged
    );

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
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
      <section className="rounded-[18px] border border-border bg-bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              aria-hidden="true"
              className="w-12 h-12 rounded-full bg-primary-bright text-white font-bold text-lg flex items-center justify-center shrink-0"
            >
              {initial}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-text-primary truncate">
                  {profile.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-sm font-semibold bg-primary-soft text-primary-soft-ink">
                  {LEVEL_LABELS[currentLevel]}
                </span>
              </div>
              <p className="text-sm text-text-muted tabular-nums">
                {STREAM_META[currentStream].label} · {currentHours} hrs/week
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {savedNotice && (
              <span
                role="status"
                className="text-sm font-medium text-verified-ink verify-pop"
              >
                Saved
              </span>
            )}
            <button
              ref={editButtonRef}
              type="button"
              onClick={() => setEditOpen(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center gap-1.5"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Edit</span>
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[17px] text-text-secondary">
            <span className="font-semibold text-text-primary">Goal: </span>
            {currentGoal}
          </p>
          <p className="text-[17px] text-text-secondary">
            <span className="font-semibold text-text-primary">Focus: </span>
            {currentFocusTopic.toLowerCase() === "auto"
              ? "Let AI choose for me"
              : currentFocusTopic}
          </p>
        </div>

        {needsPlanUpdate && (
          <div
            role="status"
            className="rounded-xl border border-primary/30 bg-primary-soft p-4 flex flex-wrap items-center justify-between gap-3 verify-pop"
          >
            <p className="text-sm font-medium text-primary-soft-ink">
              Your profile changed. Update my plan?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isRefreshingPlan}
                onClick={onUpdatePlan}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center gap-2"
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
                className="min-w-[44px] min-h-[44px] rounded-xl text-text-muted hover:bg-bg-surface/60 inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {editOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeModal();
            }}
          >
            <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[90vh] flex flex-col modal-enter">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
              <h2
                id="edit-profile-title"
                className="text-lg font-bold text-text-primary"
              >
                {retakingCheck ? "Retake skill check" : "Edit profile"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {retakingCheck && checkSession?.currentQuestion ? (
              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border bg-primary-soft border-primary/25 text-primary-soft-ink">
                    {LEVEL_LABELS[checkSession.currentLevel]}
                  </span>
                  <span className="text-sm font-medium text-text-muted tabular-nums">
                    Question {checkSession.answers.length + 1} of up to 5
                  </span>
                </div>

                <p className="text-lg font-bold text-text-primary leading-snug whitespace-pre-line">
                  {checkSession.currentQuestion.question}
                </p>

                <div className="space-y-2.5">
                  {checkSession.currentQuestion.options.map((opt, idx) => {
                    const selected = selectedOption === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedOption(idx)}
                        className={`w-full min-h-[52px] p-3.5 rounded-2xl border text-left text-base flex items-center justify-between gap-3 ${
                          selected
                            ? "border-primary-bright bg-primary-soft/50 text-text-primary font-semibold"
                            : "border-border bg-bg-surface text-text-primary hover:bg-bg-subtle/60"
                        }`}
                      >
                        <span>{opt}</span>
                        <span
                          aria-hidden="true"
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            selected
                              ? "border-primary-bright"
                              : "border-border-strong"
                          }`}
                        >
                          {selected && (
                            <span className="w-2.5 h-2.5 rounded-full bg-primary-bright" />
                          )}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setSelectedOption(IDK_OPTION_INDEX)}
                    className={`w-full min-h-[48px] p-3.5 rounded-2xl border text-left text-base flex items-center justify-between gap-3 ${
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
                      <Check className="w-4 h-4 text-primary" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setRetakingCheck(false)}
                    className="min-h-[44px] px-4 rounded-xl text-sm font-medium border border-border text-text-secondary hover:bg-bg-subtle"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedOption === null}
                    onClick={handleNextRetakeQuestion}
                    className="flex-1 min-h-[48px] px-5 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover"
                  >
                    Continue
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSave}
                className="p-6 space-y-5 overflow-y-auto"
              >
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-text-primary">
                    Name
                  </span>
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-border bg-bg-surface text-base text-text-primary"
                  />
                </label>

                <div className="space-y-2">
                  <span className="block text-sm font-medium text-text-primary">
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
                          className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between gap-2 ${
                            selected
                              ? "border-primary-bright bg-primary-soft/50 text-text-primary font-semibold"
                              : "border-border bg-bg-surface text-text-secondary hover:bg-bg-subtle/60"
                          }`}
                        >
                          <span>{STREAM_META[id].label}</span>
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              selected
                                ? "border-primary-bright"
                                : "border-border-strong"
                            }`}
                          >
                            {selected && (
                              <span className="w-2 h-2 rounded-full bg-primary-bright" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1 border-t border-border">
                  <FocusTopicSelector
                    stream={draftStream}
                    value={draftFocusTopic}
                    onChange={setDraftFocusTopic}
                    inputId="profile-focus-topic"
                  />
                </div>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-text-primary">
                      Weekly hours
                    </span>
                    <span className="text-sm font-semibold text-primary tabular-nums">
                      {draftHours} hrs/week
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={40}
                    value={draftHours}
                    onChange={(e) => setDraftHours(Number(e.target.value))}
                    className="w-full accent-[var(--color-primary)] min-h-[44px]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-text-primary">
                    Goal
                  </span>
                  <input
                    type="text"
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(e.target.value)}
                    placeholder="e.g. Build my first real project"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-border bg-bg-surface text-base text-text-primary"
                  />
                </label>

                <div className="rounded-xl border border-border bg-bg-subtle/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      Current level: {LEVEL_LABELS[draftLevel]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartRetake}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-primary hover:bg-primary-soft"
                  >
                    Retake skill check
                  </button>
                </div>

                {validationError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-error-border bg-error-bg p-3.5 flex items-center gap-2 text-sm text-error-ink"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <p>{validationError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover"
                >
                  Save changes
                </button>
              </form>
            )}
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
