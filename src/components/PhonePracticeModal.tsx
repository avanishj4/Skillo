"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  X,
} from "lucide-react";
import { LEVEL_LABELS } from "@data/questions";
import { ModalPortal } from "@/components/ModalPortal";
import type { PhonePracticeResult } from "@/lib/phone-practice";

interface PhonePracticeModalProps {
  questions: PhonePracticeResult[];
  onCorrectAnswer: () => void;
  onPracticeAgain?: () => void;
  onClose: () => void;
}

export function PhonePracticeModal({
  questions,
  onCorrectAnswer,
  onPracticeAgain,
  onClose,
}: PhonePracticeModalProps) {
  const [index, setIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [creditedChecklist, setCreditedChecklist] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    return () => {
      previousFocusRef.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    setIndex(0);
    setSelectedIndex(null);
    setChecked(false);
    setCorrectCount(0);
    setFinished(false);
    setCreditedChecklist(false);
  }, [questions]);

  const current = questions[index];
  if (!current) return null;

  const { question, explanation } = current;
  const isCorrect = checked && selectedIndex === question.correctIndex;
  const isWrong = checked && selectedIndex !== null && selectedIndex !== question.correctIndex;

  function handleCheckAnswer() {
    if (selectedIndex === null || checked) return;
    setChecked(true);
    if (selectedIndex === question.correctIndex) {
      setCorrectCount((c) => c + 1);
      if (!creditedChecklist) {
        setCreditedChecklist(true);
        onCorrectAnswer();
      }
    }
  }

  function handleNext() {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelectedIndex(null);
    setChecked(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      onClose();
      return;
    }
    if (finished || checked) {
      if (e.key === "Enter" && checked && !finished) {
        e.preventDefault();
        handleNext();
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev === null ? 0 : (prev + 1) % question.options.length
      );
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev === null
          ? question.options.length - 1
          : (prev - 1 + question.options.length) % question.options.length
      );
    } else if (e.key === "Enter" && selectedIndex !== null) {
      e.preventDefault();
      handleCheckAnswer();
    }
  }

  const progressRatio = finished ? 1 : (index + (checked ? 1 : 0)) / questions.length;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-practice-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onKeyDown={handleKeyDown}
      >
        <div className="modal-enter w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[92vh] flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h2
                id="phone-practice-title"
                className="text-lg font-bold text-text-primary leading-snug"
              >
                5-minute practice
              </h2>
              {!finished && (
                <span className="px-2.5 py-0.5 rounded-lg text-sm font-semibold bg-primary-soft text-primary-soft-ink tabular-nums">
                  {index + 1} of {questions.length}
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-lg text-sm font-medium bg-bg-subtle text-text-secondary">
                {LEVEL_LABELS[question.level]}
              </span>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle shrink-0"
            >
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {/* Progress bar */}
          <div className="h-1.5 w-full bg-bg-subtle overflow-hidden">
            <div
              className="h-full w-full bg-gradient-progress origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-enter)]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>

          {finished ? (
            <div className="p-6 sm:p-8 space-y-6 text-center step-enter">
              <div className="w-14 h-14 rounded-2xl bg-verified-bg border border-verified-border text-verified-ink flex items-center justify-center mx-auto correct-pulse">
                <CheckCircle2 className="w-7 h-7" strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-text-primary">
                  {correctCount} of {questions.length} right
                </h3>
                <p className="text-[17px] text-text-secondary max-w-[38ch] mx-auto">
                  {correctCount >= 3
                    ? "Strong round. Your Learn checklist has been updated."
                    : "Good warm-up. Try another round anytime to lock it in."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {onPracticeAgain && (
                  <button
                    type="button"
                    onClick={onPracticeAgain}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl text-[16px] font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Practice 4 more</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-primary-hover min-h-[48px] px-6 py-2.5 rounded-xl text-[16px] font-semibold bg-primary text-white hover:bg-primary-hover"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div key={question.id} className="p-6 space-y-5 overflow-y-auto step-enter">
              <p className="text-xl font-bold text-text-primary leading-snug whitespace-pre-line">
                {question.question}
              </p>

              <div
                role="radiogroup"
                aria-labelledby="phone-practice-title"
                className="space-y-3"
              >
                {question.options.map((opt, idx) => {
                  const selected = selectedIndex === idx;
                  const isOptionCorrect = idx === question.correctIndex;
                  const showCorrectState = checked && isOptionCorrect;
                  const showWrongSelected = checked && selected && !isOptionCorrect;

                  let cardClasses =
                    "border-border bg-bg-surface text-text-primary hover:bg-bg-subtle/60";
                  if (!checked && selected) {
                    cardClasses =
                      "border-primary bg-primary-soft/60 text-text-primary font-semibold";
                  } else if (showCorrectState) {
                    cardClasses =
                      "border-verified-border bg-verified-bg text-verified-ink font-semibold correct-pulse";
                  } else if (showWrongSelected) {
                    cardClasses =
                      "border-error-border bg-error-bg text-error-ink font-semibold shake-error";
                  }

                  return (
                    <button
                      key={`${question.id}-${idx}`}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        if (!checked) setSelectedIndex(idx);
                      }}
                      className={`w-full min-h-[52px] p-4 rounded-xl border text-left text-[17px] leading-snug flex items-center justify-between gap-3 transition-colors duration-[var(--duration-fast)] ${
                        checked ? "cursor-default" : ""
                      } ${cardClasses}`}
                    >
                      <span className="min-w-0 break-words">{opt}</span>
                      {showCorrectState ? (
                        <CheckCircle2
                          className="w-5 h-5 text-verified-ink shrink-0 check-pop"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : showWrongSelected ? (
                        <AlertTriangle
                          className="w-5 h-5 text-error-ink shrink-0"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            selected ? "border-primary" : "border-border-strong"
                          }`}
                        >
                          {selected && (
                            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {checked && (
                <div
                  role="status"
                  className={`rounded-xl border p-4 space-y-1 text-[16px] modal-enter ${
                    isCorrect
                      ? "bg-verified-bg border-verified-border text-verified-ink"
                      : "bg-warning-bg border-warning-border text-warning-ink"
                  }`}
                >
                  <p className="font-semibold">
                    {isCorrect
                      ? "That is right."
                      : isWrong
                        ? "Not quite — here is why:"
                        : "Answer:"}
                  </p>
                  <p className="leading-relaxed">{explanation}</p>
                </div>
              )}

              {!checked ? (
                <button
                  type="button"
                  disabled={selectedIndex === null}
                  onClick={handleCheckAnswer}
                  className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-[17px] font-semibold bg-primary text-white hover:bg-primary-hover"
                >
                  Check answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-[17px] font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
                >
                  <span>
                    {index + 1 >= questions.length ? "See summary" : "Next question"}
                  </span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
