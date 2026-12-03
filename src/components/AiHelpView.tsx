"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  AlertCircle,
  ArrowUp,
  Loader2,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { STREAM_META } from "@data/questions";
import { ModalPortal } from "@/components/ModalPortal";
import { Badge } from "@/components/ui/badge";
import { useCompass } from "@/components/CompassProvider";
import type { StudentAiContext } from "@/app/api/ai-help/route";
import { getTasksForDate, toLocalDateKey } from "@/lib/schedule";
import type { StudentProfile, WeeklySprint } from "@/lib/types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
}

interface PresetStructuredAnswer {
  question: string;
  shortAnswer: string;
  steps: string[];
  whatToDoNext: string;
}

const PRESET_QUESTIONS = [
  "What should I focus on today?",
  "Explain this week's roadmap",
  "Am I on track for my level?",
  "Help me prep for my internship",
] as const;

function getGreetingPrefix(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
}

export function AiHelpView({
  profile,
  sprint,
}: {
  profile: StudentProfile;
  sprint: WeeklySprint;
}) {
  const { progressSummary, streakStats, savedOpportunities } = useCompass();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

  // Preset chip Detail Window state
  const [presetLoadingQuestion, setPresetLoadingQuestion] = useState<
    string | null
  >(null);
  const [presetAnswer, setPresetAnswer] =
    useState<PresetStructuredAnswer | null>(null);
  const [presetError, setPresetError] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const detailCloseRef = useRef<HTMLButtonElement | null>(null);

  const firstName = profile.name.trim().split(" ")[0] || "there";
  const greeting = `${getGreetingPrefix()}, ${firstName}!`;

  const studentContext: StudentAiContext = useMemo(() => {
    const todayTasks = getTasksForDate(sprint, toLocalDateKey()).map((e) => ({
      text: e.item.text,
      done: e.item.done,
      section: e.sectionLabel,
    }));
    const streamLabel =
      STREAM_META[profile.stream ?? "not-sure"]?.label ?? profile.targetRole;

    return {
      name: profile.name,
      stream: streamLabel,
      level: profile.level ?? 1,
      goal: profile.goal || profile.targetRole,
      hoursPerWeek: profile.hoursPerWeek ?? profile.weeklyHours,
      weekNumber: sprint.weekNumber,
      focusTheme: sprint.focusTheme,
      learnTask: sprint.skillTask.title,
      projectTitle: sprint.projectMilestone.title,
      projectDeliverable: sprint.projectMilestone.deliverable,
      todayTasks,
      progress: {
        overallPct: progressSummary.overall.pct,
        learningPct: progressSummary.learning.pct,
        projectsPct: progressSummary.projects.pct,
        internshipsPct: progressSummary.internships.pct,
        hackathonsPct: progressSummary.hackathons.pct,
      },
      currentStreak: streakStats.currentStreak,
      matchedOpportunity: {
        title: sprint.matchedOpportunity.title,
        platform: sprint.matchedOpportunity.platform,
        deadline: sprint.matchedOpportunity.deadline,
      },
      savedOpportunitiesCount: savedOpportunities.length,
    };
  }, [
    profile,
    progressSummary,
    savedOpportunities.length,
    sprint,
    streakStats.currentStreak,
  ]);

  function handleScroll() {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 80;
  }

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!presetAnswer && !presetLoadingQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPresetAnswer(null);
        setPresetLoadingQuestion(null);
        setPresetError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [presetAnswer, presetLoadingQuestion]);

  useEffect(() => {
    if (presetAnswer) {
      detailCloseRef.current?.focus();
    }
  }, [presetAnswer]);

  async function handlePresetClick(question: string) {
    setPresetError(null);
    setPresetLoadingQuestion(question);
    setPresetAnswer(null);

    try {
      const res = await fetch("/api/ai-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "preset",
          prompt: question,
          context: studentContext,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.answer) {
        setPresetError("Could not load an answer right now. Try again.");
        setPresetLoadingQuestion(null);
        return;
      }
      setPresetAnswer({
        question,
        shortAnswer: data.answer.shortAnswer,
        steps: Array.isArray(data.answer.steps) ? data.answer.steps : [],
        whatToDoNext: data.answer.whatToDoNext || "",
      });
      setPresetLoadingQuestion(null);
    } catch {
      setPresetError("Network error. Check your connection and try again.");
      setPresetLoadingQuestion(null);
    }
  }

  async function sendChatMessage(overridePrompt?: string) {
    const text = (overridePrompt ?? input).trim();
    if (!text || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    isNearBottomRef.current = true;
    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    if (!overridePrompt) setInput("");
    setQuickMenuOpen(false);
    setIsStreaming(true);

    try {
      const res = await fetch("/api/ai-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: studentContext,
        }),
      });

      if (!res.ok || !res.body) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: "Could not reach AI Help right now. Please try again.",
                  error: true,
                }
              : m
          )
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: accumulated } : m
          )
        );
      }

      accumulated += decoder.decode();
      if (!accumulated.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: "No response received. Try asking again.",
                  error: true,
                }
              : m
          )
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: "Connection dropped. Try sending your question again.",
                error: true,
              }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  }

  function handleReset() {
    if (isStreaming) return;
    setMessages([]);
    setInput("");
    setQuickMenuOpen(false);
    setPresetAnswer(null);
    setPresetError(null);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-[820px] mx-auto w-full flex flex-col h-[calc(100dvh-12rem)] min-h-[460px] lg:h-[calc(100dvh-9rem)] rounded-3xl bg-bg-surface overflow-hidden">
        {/* Top Header */}
        <header className="px-6 py-4 bg-periwinkle-soft flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-text-primary leading-tight">
              AI Help
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary">
              Week {sprint.weekNumber} study &amp; career guide
            </p>
          </div>
          <button
            type="button"
            disabled={isStreaming}
            onClick={handleReset}
            aria-label="Reset chat"
            title="New conversation"
            className="min-w-[44px] min-h-[44px] rounded-full bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center justify-center shrink-0"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        {/* Scrollable Thread / Centered Empty State */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-5 space-y-5"
        >
          {messages.length === 0 ? (
            <div className="min-h-full flex flex-col items-center justify-center text-center gap-5 py-4">
              <div className="space-y-2 max-w-[44ch]">
                <h2 className="text-2xl sm:text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                  {greeting}
                </h2>
                <p className="text-[16px] sm:text-[17px] text-text-secondary leading-relaxed">
                  What are we working on today? Pick a quick question or write your own.
                </p>
              </div>

              {/* Soft rounded flat preset chips (zero outlines) */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-[560px]">
                {PRESET_QUESTIONS.map((q) => {
                  const loadingThis = presetLoadingQuestion === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      disabled={Boolean(presetLoadingQuestion)}
                      onClick={() => void handlePresetClick(q)}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-periwinkle-soft hover:bg-periwinkle text-[15px] font-semibold text-text-primary inline-flex items-center gap-2 transition-colors duration-[var(--duration-fast)]"
                    >
                      {loadingThis && (
                        <Loader2 className="w-4 h-4 spinner-fast text-teal shrink-0" aria-hidden="true" />
                      )}
                      <span>{q}</span>
                    </button>
                  );
                })}
              </div>

              {presetError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-urgent-bg px-4 py-3 text-sm font-medium text-urgent-ink inline-flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{presetError}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-[16px] leading-relaxed whitespace-pre-wrap break-words ${
                        isUser
                          ? "bg-teal text-white"
                          : msg.error
                            ? "bg-urgent-bg text-urgent-ink"
                            : "bg-periwinkle-soft text-text-primary"
                      }`}
                    >
                      {msg.content || (
                        <span className="inline-flex items-center gap-2 text-text-muted">
                          <Loader2 className="w-4 h-4 spinner-fast text-teal" aria-hidden="true" />
                          <span>Thinking…</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pinned Composer */}
        <div className="p-4 sm:p-5 bg-bg-surface shrink-0 relative">
          {quickMenuOpen && (
            <div className="mb-3 rounded-2xl bg-periwinkle-soft p-2.5 flex flex-wrap gap-2 verify-pop">
              {[
                {
                  label: "Focus for today",
                  text: `Help me complete my remaining tasks for today in Week ${sprint.weekNumber}.`,
                },
                {
                  label: "Project feedback",
                  text: `How should I structure "${sprint.projectMilestone.title}" so it passes verification?`,
                },
                {
                  label: "Internship prep",
                  text: `What should I build next to prepare for ${profile.stream ?? "software"} internships at Level ${profile.level ?? 1}?`,
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setInput(item.text);
                    setQuickMenuOpen(false);
                    textareaRef.current?.focus();
                  }}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-bg-surface text-sm font-semibold text-text-primary hover:bg-periwinkle"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChatMessage();
            }}
            className="rounded-3xl bg-slate-soft p-3 sm:p-3.5 space-y-2.5"
          >
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendChatMessage();
                }
              }}
              placeholder="Ask about your roadmap, today's tasks, or internship prep..."
              aria-label="Ask AI Help"
              className="w-full resize-none bg-transparent px-2 py-1 text-[16px] text-text-primary placeholder:text-text-muted focus:outline-none max-h-36"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((prev) => !prev)}
                aria-label="Insert plan context"
                aria-expanded={quickMenuOpen}
                className="min-w-[44px] min-h-[44px] rounded-full bg-bg-surface text-text-primary hover:bg-periwinkle-soft inline-flex items-center justify-center"
              >
                <Plus className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="submit"
                disabled={isStreaming || !input.trim()}
                aria-label="Send message"
                className="min-w-[44px] min-h-[44px] rounded-full bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center"
              >
                {isStreaming ? (
                  <Loader2 className="w-5 h-5 spinner-fast" aria-hidden="true" />
                ) : (
                  <ArrowUp className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Preset Chip Expandable Detail Window */}
      <AnimatePresence>
        {presetAnswer && (
          <ModalPortal>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-preset-title"
              onClick={(e) => {
                if (e.target === e.currentTarget) setPresetAnswer(null);
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.14 }}
                className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col max-h-[88vh]"
              >
                <div className="px-6 py-5 bg-periwinkle-soft flex items-start justify-between gap-4 shrink-0">
                  <div className="space-y-2">
                    <Badge tone="teal" size="sm">
                      Skillo guidance
                    </Badge>
                    <h2
                      id="ai-preset-title"
                      className="text-xl font-bold text-text-primary leading-snug"
                    >
                      {presetAnswer.question}
                    </h2>
                  </div>
                  <button
                    ref={detailCloseRef}
                    type="button"
                    onClick={() => setPresetAnswer(null)}
                    aria-label="Close"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-primary hover:bg-periwinkle shrink-0"
                  >
                    <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto flex-1">
                  <section className="space-y-1.5">
                    <h3 className="text-sm font-bold text-text-muted">
                      Short answer
                    </h3>
                    <p className="text-[17px] text-text-primary leading-relaxed font-medium">
                      {presetAnswer.shortAnswer}
                    </p>
                  </section>

                  {presetAnswer.steps.length > 0 && (
                    <section className="rounded-2xl bg-slate-soft p-5 space-y-2.5">
                      <h3 className="text-sm font-bold text-text-primary">
                        Steps
                      </h3>
                      <ul className="space-y-2 text-[16px] text-text-secondary leading-relaxed">
                        {presetAnswer.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {presetAnswer.whatToDoNext && (
                    <section className="rounded-2xl bg-aqua-soft p-5 space-y-1.5">
                      <h3 className="text-sm font-bold text-text-primary">
                        What to do next
                      </h3>
                      <p className="text-[16px] text-text-primary leading-relaxed">
                        {presetAnswer.whatToDoNext}
                      </p>
                    </section>
                  )}
                </div>

                <div className="px-6 py-4 bg-periwinkle-soft flex flex-wrap items-center justify-end gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const q = presetAnswer.question;
                      setPresetAnswer(null);
                      void sendChatMessage(q);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
                  >
                    Ask follow-up in chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresetAnswer(null)}
                    className="btn-primary-hover min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
                  >
                    Got it
                  </button>
                </div>
              </motion.div>
            </motion.div>
          </ModalPortal>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
