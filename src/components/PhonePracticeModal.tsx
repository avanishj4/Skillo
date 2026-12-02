"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { LEVEL_LABELS } from "@data/questions";
import type { ShuffledQuestion } from "@/lib/skill-check";

interface PhonePracticeModalProps {
  question: ShuffledQuestion;
  explanation: string;
  onCorrectAnswer: () => void;
  onClose: () => void;
}

export function PhonePracticeModal({
  question,
  explanation,
  onCorrectAnswer,
  onClose,
}: PhonePracticeModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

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

  const isCorrect = checked && selectedIndex === question.correctIndex;

  function handleCheckAnswer() {
    if (selectedIndex === null || checked) return;
    setChecked(true);
    if (selectedIndex === question.correctIndex) {
      onCorrectAnswer();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-practice-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="modal-enter w-full sm:max-w-lg rounded-t-[18px] sm:rounded-[18px] border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h2
              id="phone-practice-title"
              className="text-lg font-bold text-text-primary leading-snug"
            >
              5-minute phone practice
            </h2>
            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-semibold bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)]">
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

        <div className="p-6 space-y-5 overflow-y-auto">
          <p className="text-[17px] font-medium text-text-primary leading-relaxed whitespace-pre-line">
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
                  "border-primary-bright bg-primary-soft/50 text-text-primary font-semibold";
              } else if (showCorrectState) {
                cardClasses =
                  "border-[var(--color-verified-border)] bg-[var(--color-verified-bg)] text-[var(--color-verified-ink)] font-semibold";
              } else if (showWrongSelected) {
                cardClasses =
                  "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning-ink)] font-semibold";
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
                  className={`w-full min-h-[48px] p-4 rounded-2xl border text-left text-[15px] leading-snug flex items-center justify-between gap-3 ${
                    checked ? "cursor-default" : ""
                  } ${cardClasses}`}
                >
                  <span className="min-w-0 break-words">{opt}</span>
                  {showCorrectState ? (
                    <CheckCircle2
                      className="w-5 h-5 text-[var(--color-verified-ink)] shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : showWrongSelected ? (
                    <AlertTriangle
                      className="w-5 h-5 text-[var(--color-warning-ink)] shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? "border-primary-bright" : "border-border-strong"
                      }`}
                    >
                      {selected && (
                        <span className="w-3 h-3 rounded-full bg-primary-bright" />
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
              aria-live="polite"
              className={`rounded-xl border px-4 py-3.5 text-sm leading-relaxed ${
                isCorrect
                  ? "bg-[var(--color-verified-bg)] border-[var(--color-verified-border)] text-[var(--color-verified-ink)]"
                  : "bg-[var(--color-warning-bg)] border-[var(--color-warning-border)] text-[var(--color-warning-ink)]"
              }`}
            >
              <p className="font-semibold mb-1">
                {isCorrect ? "Correct." : "Not quite."}
              </p>
              <p>{explanation}</p>
            </div>
          )}

          <div className="pt-1">
            {!checked ? (
              <button
                type="button"
                disabled={selectedIndex === null}
                onClick={handleCheckAnswer}
                className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover"
              >
                Check answer
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
