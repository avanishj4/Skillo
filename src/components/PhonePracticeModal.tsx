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
import { Indicator } from "@/components/ui/indicator";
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
  const isWrong =
    checked && selectedIndex !== null && selectedIndex !== question.correctIndex;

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

  const progressRatio = finished
    ? 1
    : (index + (checked ? 1 : 0)) / questions.length;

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
        <div className="modal-enter w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[92vh] flex flex-col">
          <div className="px-6 py-4 bg-periwinkle-soft flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h2
                id="phone-practice-title"
                className="text-lg font-bold text-text-primary leading-snug"
              >
                5-minute practice
              </h2>
              {!finished && (
                <Indicator
                  kind="progress"
                  tone="periwinkle"
                  label={`${index + 1} of ${questions.length}`}
                  size="sm"
                />
              )}
              <Indicator
                kind="level"
                tone="slate-soft"
                label={LEVEL_LABELS[question.level]}
                size="sm"
              />
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-secondary hover:bg-periwinkle shrink-0"
            >
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="h-2 w-full bg-periwinkle-soft overflow-hidden">
            <div
              className="h-full w-full bg-teal origin-left transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>

          {finished ? (
            <div className="p-6 sm:p-8 space-y-6 text-center step-enter">
              <div className="w-14 h-14 rounded-2xl bg-deep-green-soft text-deep-green flex items-center justify-center mx-auto correct-pulse">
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
                    className="min-h-[48px] px-5 py-2.5 rounded-xl text-[16px] font-semibold bg-slate-soft text-text-primary hover:bg-periwinkle-soft inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Practice 4 more</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-primary-hover min-h-[48px] px-6 py-2.5 rounded-xl text-[16px] font-semibold bg-teal text-white hover:bg-deep-green"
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
                  const showWrongSelected =
                    checked && selected && !isOptionCorrect;

                  let cardClasses =
                    "bg-slate-soft text-text-primary hover:bg-periwinkle-soft";
                  if (!checked && selected) {
                    cardClasses =
                      "bg-periwinkle text-text-primary font-semibold";
                  } else if (showCorrectState) {
                    cardClasses =
                      "bg-deep-green-soft text-text-primary font-semibold correct-pulse";
                  } else if (showWrongSelected) {
                    cardClasses =
                      "bg-urgent-bg text-urgent-ink font-semibold shake-error";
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
                      className={`w-full min-h-[52px] p-4 rounded-xl text-left text-[17px] leading-snug flex items-center justify-between gap-3 transition-colors duration-[var(--duration-fast)] ${
                        checked ? "cursor-default" : ""
                      } ${cardClasses}`}
                    >
                      <span className="min-w-0 break-words">{opt}</span>
                      {showCorrectState ? (
                        <CheckCircle2
                          className="w-5 h-5 text-deep-green shrink-0 check-pop"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : showWrongSelected ? (
                        <AlertTriangle
                          className="w-5 h-5 text-urgent-ink shrink-0"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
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
                      )}
                    </button>
                  );
                })}
              </div>

              {checked && (
                <div
                  role="status"
                  className={`rounded-xl p-4 space-y-1 text-[16px] modal-enter ${
                    isCorrect
                      ? "bg-deep-green-soft text-text-primary"
                      : "bg-warning-bg text-warning-ink"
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
                  className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green"
                >
                  Check answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-[17px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
                >
                  <span>
                    {index + 1 >= questions.length
                      ? "See summary"
                      : "Next question"}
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
