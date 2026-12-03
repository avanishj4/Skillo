"use client";

import { memo, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { LEVEL_LABELS } from "@data/questions";
import { Indicator } from "@/components/ui/indicator";
import { AppModal } from "@/components/ui/modal";
import { computeQuizTrend, getScoreBand } from "@/lib/quiz-history";
import type { QuizAttempt } from "@/lib/types";

interface QuizHistoryCardProps {
  attempts: QuizAttempt[];
  onStartQuiz: () => void;
}

function formatAttemptDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Recent";
  return dt.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
}

function formatDuration(ms: number): string {
  const secs = Math.max(1, Math.round(ms / 1000));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export const QuizHistoryCard = memo(function QuizHistoryCard({
  attempts,
  onStartQuiz,
}: QuizHistoryCardProps) {
  const [selectedAttempt, setSelectedAttempt] = useState<QuizAttempt | null>(
    null
  );

  const trend = useMemo(() => computeQuizTrend(attempts), [attempts]);

  return (
    <>
      <section className="rounded-3xl bg-bg-surface p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
            Quiz history
          </h2>
          <Indicator
            kind="progress"
            tone="periwinkle-soft"
            label={`${trend.totalAttempts} ${
              trend.totalAttempts === 1 ? "attempt" : "attempts"
            }`}
            size="sm"
          />
        </div>

        {attempts.length === 0 ? (
          <div className="rounded-2xl bg-periwinkle-soft p-6 space-y-4">
            <p className="text-[17px] text-text-secondary leading-relaxed">
              No quiz attempts yet. Take a quick 5-minute quiz to see your score trend and review missed questions.
            </p>
            <button
              type="button"
              onClick={onStartQuiz}
              className="btn-primary-hover min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
            >
              Take your first quiz
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Simple Trend Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-periwinkle-soft p-4 space-y-1">
                <p className="text-xs font-semibold text-text-muted">Best score</p>
                <p className="font-[family-name:var(--font-display-stack)] text-2xl font-bold text-text-primary tabular-nums">
                  {trend.bestScorePct}%
                </p>
              </div>
              <div className="rounded-2xl bg-teal-soft p-4 space-y-1">
                <p className="text-xs font-semibold text-text-muted">Average</p>
                <p className="font-[family-name:var(--font-display-stack)] text-2xl font-bold text-text-primary tabular-nums">
                  {trend.averageScorePct}%
                </p>
              </div>
              <div className="rounded-2xl bg-slate-soft p-4 space-y-1">
                <p className="text-xs font-semibold text-text-muted">Attempts</p>
                <p className="font-[family-name:var(--font-display-stack)] text-2xl font-bold text-text-primary tabular-nums">
                  {trend.totalAttempts}
                </p>
              </div>
            </div>

            {/* Attempt List */}
            <ul className="space-y-3">
              {attempts.map((attempt) => {
                const band = getScoreBand(attempt.score, attempt.total);
                return (
                  <li key={attempt.id} className="cv-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedAttempt(attempt)}
                      className="w-full rounded-2xl bg-slate-soft hover:bg-periwinkle-soft p-4 text-left flex items-center justify-between gap-4 transition-colors duration-[var(--duration-fast)]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-text-muted tabular-nums">
                            {formatAttemptDate(attempt.date)}
                          </span>
                          <Indicator
                            kind="status"
                            tone={band.tone}
                            label={band.label}
                            size="sm"
                          />
                        </div>
                        <p className="text-[16px] font-semibold text-text-primary truncate">
                          {attempt.topicLabel}
                        </p>
                        <p className="text-xs font-medium text-text-muted tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>{formatDuration(attempt.durationMs)}</span>
                          {attempt.missedQuestions.length > 0 && (
                            <span>
                              · {attempt.missedQuestions.length} missed
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="font-[family-name:var(--font-display-stack)] text-2xl sm:text-3xl font-bold text-text-primary tabular-nums leading-none">
                          {attempt.score}/{attempt.total}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <AnimatePresence>
        {selectedAttempt && (
          <AppModal
            title={`Quiz review · ${selectedAttempt.score}/${selectedAttempt.total}`}
            subtitle={`${selectedAttempt.topicLabel} · ${formatAttemptDate(selectedAttempt.date)}`}
            headerTone="periwinkle-soft"
            size="lg"
            headerMeta={
              <div className="flex flex-wrap items-center gap-2">
                <Indicator
                  kind="level"
                  label={LEVEL_LABELS[selectedAttempt.level]}
                  size="sm"
                />
                <Indicator
                  kind="status"
                  tone={
                    getScoreBand(selectedAttempt.score, selectedAttempt.total)
                      .tone
                  }
                  label={
                    getScoreBand(selectedAttempt.score, selectedAttempt.total)
                      .label
                  }
                  size="sm"
                />
              </div>
            }
            onClose={() => setSelectedAttempt(null)}
            footer={
              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
              >
                Close
              </button>
            }
          >
            {selectedAttempt.questions.length === 0 ? (
              <p className="text-[16px] text-text-secondary">
                No question details recorded for this attempt.
              </p>
            ) : (
              <ol className="space-y-4">
                {selectedAttempt.questions.map((q, idx) => {
                  const userAnswer =
                    q.options[q.selectedIndex] ?? "No answer";
                  const correctAnswer = q.options[q.correctIndex] ?? "";
                  return (
                    <li
                      key={`${selectedAttempt.id}-${q.questionId}-${idx}`}
                      className="rounded-2xl bg-slate-soft p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-[16px] font-bold text-text-primary leading-snug">
                          {idx + 1}. {q.question}
                        </p>
                        {q.correct ? (
                          <CheckCircle2
                            className="w-5 h-5 text-deep-green shrink-0 mt-0.5"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertTriangle
                            className="w-5 h-5 text-urgent-ink shrink-0 mt-0.5"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="space-y-1.5 text-sm">
                        <div
                          className={`rounded-xl px-3.5 py-2.5 font-medium ${
                            q.correct
                              ? "bg-deep-green-soft text-text-primary"
                              : "bg-urgent-bg text-urgent-ink"
                          }`}
                        >
                          <span className="font-bold">Your answer: </span>
                          <span>{userAnswer}</span>
                        </div>

                        {!q.correct && (
                          <div className="rounded-xl px-3.5 py-2.5 bg-deep-green-soft text-text-primary font-medium">
                            <span className="font-bold">Correct answer: </span>
                            <span>{correctAnswer}</span>
                          </div>
                        )}
                      </div>

                      {q.explanation && (
                        <p className="text-sm text-text-secondary leading-relaxed">
                          {q.explanation}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </AppModal>
        )}
      </AnimatePresence>
    </>
  );
});
