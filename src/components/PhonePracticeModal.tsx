"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { LEVEL_LABELS, STREAM_META } from "@data/questions";
import { Indicator } from "@/components/ui/indicator";
import { AppModal } from "@/components/ui/modal";
import type { PhonePracticeResult } from "@/lib/phone-practice";
import type {
  QuizAttempt,
  QuizAttemptQuestion,
  SkillLevel,
  StreamId,
} from "@/lib/types";

interface PhonePracticeModalProps {
  questions: PhonePracticeResult[];
  stream?: StreamId;
  level?: SkillLevel;
  onCorrectAnswer: () => void;
  onQuizComplete?: (attempt: QuizAttempt) => void;
  onPracticeAgain?: () => void;
  onClose: () => void;
}

export function PhonePracticeModal({
  questions,
  stream = "not-sure",
  level = 1,
  onCorrectAnswer,
  onQuizComplete,
  onPracticeAgain,
  onClose,
}: PhonePracticeModalProps) {
  const [index, setIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [creditedChecklist, setCreditedChecklist] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const recordedRef = useRef<QuizAttemptQuestion[]>([]);
  const savedAttemptRef = useRef(false);

  useEffect(() => {
    setIndex(0);
    setSelectedIndex(null);
    setChecked(false);
    setCorrectCount(0);
    setFinished(false);
    setCreditedChecklist(false);
    startedAtRef.current = Date.now();
    recordedRef.current = [];
    savedAttemptRef.current = false;
  }, [questions]);

  const current = questions[index];
  if (!current) return null;

  const { question, explanation } = current;
  const isCorrect = checked && selectedIndex === question.correctIndex;
  const isWrong =
    checked && selectedIndex !== null && selectedIndex !== question.correctIndex;

  function handleCheckAnswer() {
    if (selectedIndex === null || checked) return;
    const answerCorrect = selectedIndex === question.correctIndex;
    setChecked(true);

    recordedRef.current = [
      ...recordedRef.current,
      {
        questionId: question.id,
        question: question.question,
        topic: question.topic,
        level: question.level,
        options: question.options,
        selectedIndex,
        correctIndex: question.correctIndex,
        explanation,
        correct: answerCorrect,
      },
    ];

    if (answerCorrect) {
      setCorrectCount((c) => c + 1);
      if (!creditedChecklist) {
        setCreditedChecklist(true);
        onCorrectAnswer();
      }
    }
  }

  function handleNext() {
    if (index + 1 >= questions.length) {
      if (!savedAttemptRef.current && onQuizComplete) {
        savedAttemptRef.current = true;
        const allQ = recordedRef.current;
        const missed = allQ.filter((q) => !q.correct);
        const attempt: QuizAttempt = {
          id: `quiz-${Date.now()}`,
          date: new Date().toISOString(),
          level,
          topicLabel: `${STREAM_META[stream]?.label ?? "General"} · ${LEVEL_LABELS[level]}`,
          score: allQ.filter((q) => q.correct).length,
          total: questions.length,
          durationMs: Math.max(1000, Date.now() - startedAtRef.current),
          missedQuestions: missed,
          questions: allQ,
        };
        onQuizComplete(attempt);
      }
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelectedIndex(null);
    setChecked(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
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

  const headerMeta = (
    <div className="flex flex-wrap items-center gap-2">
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
  );

  const footer = finished ? (
    <>
      {onPracticeAgain && (
        <button
          type="button"
          onClick={onPracticeAgain}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Practice 4 more</span>
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        className="btn-primary-hover flex-1 sm:flex-none min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
      >
        Done
      </button>
    </>
  ) : !checked ? (
    <button
      type="button"
      disabled={selectedIndex === null}
      onClick={handleCheckAnswer}
      className="btn-primary-hover w-full min-h-[48px] px-6 py-2.5 rounded-xl text-[16px] font-semibold bg-teal text-white hover:bg-deep-green"
    >
      Check answer
    </button>
  ) : (
    <button
      type="button"
      onClick={handleNext}
      className="btn-primary-hover w-full min-h-[48px] px-6 py-2.5 rounded-xl text-[16px] font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
    >
      <span>
        {index + 1 >= questions.length ? "See summary" : "Next question"}
      </span>
      <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );

  return (
    <AppModal
      title="5-minute practice"
      headerMeta={headerMeta}
      headerTone="periwinkle-soft"
      size="lg"
      onClose={onClose}
      footer={footer}
      bodyClassName="p-0 sm:p-0"
    >
      {/* Smooth scaleX progress bar */}
      <div className="h-2 w-full bg-periwinkle-soft overflow-hidden shrink-0">
        <div
          className="h-full w-full bg-teal origin-left transition-transform duration-[240ms] ease-[var(--ease-enter)]"
          style={{ transform: `scaleX(${progressRatio})` }}
        />
      </div>

      <div className="p-6 sm:p-7">
        {finished ? (
          <div className="py-4 space-y-5 text-center step-enter">
            <div className="w-14 h-14 rounded-2xl bg-deep-green-soft text-deep-green flex items-center justify-center mx-auto check-pop">
              <CheckCircle2 className="w-7 h-7" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-text-primary tabular-nums">
                {correctCount} of {questions.length} right
              </h3>
              <p className="text-[17px] text-text-secondary max-w-[38ch] mx-auto">
                {correctCount >= 3
                  ? "Strong round. Saved to your Quiz history and Learn progress."
                  : "Good warm-up. Saved to your Quiz history for review."}
              </p>
            </div>
          </div>
        ) : (
          <div key={question.id} className="space-y-5 step-enter">
            <p className="text-xl font-bold text-text-primary leading-snug whitespace-pre-line">
              {question.question}
            </p>

            <div
              role="radiogroup"
              aria-label="Answer choices"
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
                    "bg-deep-green-soft text-text-primary font-semibold";
                } else if (showWrongSelected) {
                  cardClasses =
                    "bg-urgent-bg text-urgent-ink font-semibold";
                } else if (checked) {
                  cardClasses = "bg-slate-soft text-text-muted";
                }

                return (
                  <button
                    key={`${question.id}-${idx}`}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-disabled={checked}
                    onClick={() => {
                      if (!checked) setSelectedIndex(idx);
                    }}
                    onKeyDown={handleKeyDown}
                    className={`w-full min-h-[52px] p-4 rounded-xl text-left text-[17px] leading-snug flex items-center justify-between gap-3 transition-[background-color,color,opacity] duration-[220ms] ease-[var(--ease-enter)] ${
                      checked ? "cursor-default pointer-events-none" : ""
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
                        className="w-5 h-5 text-urgent-ink shrink-0 check-pop"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors duration-[220ms] ease-[var(--ease-enter)] ${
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

            {/* Reserved height container so footer/Next button never jumps */}
            <div className="min-h-[104px] flex flex-col justify-center">
              {checked ? (
                <div
                  role="status"
                  className={`rounded-xl p-4 space-y-1 text-[16px] explanation-enter ${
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
              ) : (
                <p className="text-sm text-text-muted px-1">
                  Pick one answer, then select Check answer.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </AppModal>
  );
}
