"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowUp,
  Camera,
  Keyboard,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { STREAM_META } from "@data/questions";
import { Badge } from "@/components/ui/badge";
import { AppModal } from "@/components/ui/modal";
import { useCompass } from "@/components/CompassProvider";
import type { StudentAiContext } from "@/app/api/ai-help/route";
import {
  MOTION_EASE_ENTER,
  MOTION_EASE_EXIT,
  prefersReducedMotion,
} from "@/lib/motion";
import { getTasksForDate, toLocalDateKey } from "@/lib/schedule";
import type { StudentProfile, WeeklySprint } from "@/lib/types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imagePreviewUrl?: string;
  error?: boolean;
}

interface PresetStructuredAnswer {
  question: string;
  shortAnswer: string;
  steps: string[];
  whatToDoNext: string;
}

interface AttachedPhoto {
  name: string;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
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
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);

  // Photo attachment state
  const [attachedPhoto, setAttachedPhoto] = useState<AttachedPhoto | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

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
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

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

  // Close + menu on click outside or Escape
  useEffect(() => {
    if (!plusMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setPlusMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPlusMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [plusMenuOpen]);

  // Stop active voice recognition on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    };
  }, []);

  function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setVoiceNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      setAttachedPhoto({
        name: file.name,
        previewUrl: result,
        base64,
        mimeType: file.type || "image/png",
      });
      setPlusMenuOpen(false);
      textareaRef.current?.focus();
    };
    reader.readAsDataURL(file);
  }

  function handleVoiceAction() {
    setPlusMenuOpen(false);
    setVoiceNotice(null);

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice(
        "Voice input is not supported in this browser. Type your question instead."
      );
      textareaRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      const baseInput = input.trim();

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript ?? "";
        }
        const combined = baseInput
          ? `${baseInput} ${transcript.trim()}`.trim()
          : transcript.trim();
        setInput(combined);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNotice("Could not capture audio. Check mic permissions or type below.");
      };

      recognition.onend = () => {
        setIsListening(false);
        textareaRef.current?.focus();
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice("Voice input could not start. Type your question instead.");
    }
  }

  function handleTypeAction() {
    setPlusMenuOpen(false);
    setVoiceNotice(null);
    textareaRef.current?.focus();
  }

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
    const rawText = (overridePrompt ?? input).trim();
    const photo = attachedPhoto;
    if ((!rawText && !photo) || isStreaming) return;

    const text = rawText || "Help me understand this image.";
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      imagePreviewUrl: photo?.previewUrl,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    isNearBottomRef.current = true;
    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    if (!overridePrompt) setInput("");
    setAttachedPhoto(null);
    setPlusMenuOpen(false);
    setVoiceNotice(null);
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
          imageBase64: photo?.base64,
          imageMimeType: photo?.mimeType,
        }),
      });

      if (!res.ok || !res.body) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: "Could not reach Ask Skillo right now. Please try again.",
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
    setAttachedPhoto(null);
    setPlusMenuOpen(false);
    setVoiceNotice(null);
    setPresetAnswer(null);
    setPresetError(null);
  }

  const reduced = prefersReducedMotion();

  const plusActions = [
    {
      id: "photo",
      label: "Photo",
      icon: Camera,
      bg: "bg-periwinkle-soft hover:bg-periwinkle text-text-primary",
      onClick: () => photoInputRef.current?.click(),
    },
    {
      id: "voice",
      label: isListening ? "Stop" : "Voice",
      icon: isListening ? MicOff : Mic,
      bg: isListening
        ? "bg-aqua text-text-primary"
        : "bg-teal-soft hover:bg-periwinkle text-text-primary",
      onClick: handleVoiceAction,
    },
    {
      id: "type",
      label: "Type",
      icon: Keyboard,
      bg: "bg-aqua-soft hover:bg-aqua text-text-primary",
      onClick: handleTypeAction,
    },
  ] as const;

  return (
    <>
      <div className="max-w-[820px] mx-auto w-full flex flex-col h-[calc(100dvh-12rem)] min-h-[460px] lg:h-[calc(100dvh-9rem)] rounded-3xl bg-bg-surface overflow-hidden">
        {/* Top Header */}
        <header className="px-6 py-4 bg-periwinkle-soft flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-text-primary leading-tight">
              Ask Skillo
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
                  Ask Skillo about today&apos;s tasks, your roadmap, or internship prep.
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
                      className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-[16px] leading-relaxed whitespace-pre-wrap break-words space-y-2 ${
                        isUser
                          ? "bg-teal text-white"
                          : msg.error
                            ? "bg-urgent-bg text-urgent-ink"
                            : "bg-periwinkle-soft text-text-primary"
                      }`}
                    >
                      {msg.imagePreviewUrl && (
                        <img
                          src={msg.imagePreviewUrl}
                          alt="Attached question screenshot"
                          className="max-h-40 rounded-xl object-cover"
                        />
                      )}
                      {msg.content ? (
                        <div>{msg.content}</div>
                      ) : (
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
        <div className="p-4 sm:p-5 bg-bg-surface shrink-0 space-y-2">
          {/* Status / Attachment / Listening chips above composer */}
          {(attachedPhoto || isListening || voiceNotice) && (
            <div className="flex flex-wrap items-center gap-2">
              {attachedPhoto && (
                <div className="rounded-2xl bg-periwinkle-soft pl-2 pr-1.5 py-1.5 inline-flex items-center gap-2.5">
                  <img
                    src={attachedPhoto.previewUrl}
                    alt={attachedPhoto.name}
                    className="w-9 h-9 rounded-xl object-cover shrink-0"
                  />
                  <span className="text-sm font-semibold text-text-primary max-w-[160px] truncate">
                    {attachedPhoto.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachedPhoto(null)}
                    aria-label="Remove attached photo"
                    className="min-w-[32px] min-h-[32px] rounded-full bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              )}

              {isListening && (
                <button
                  type="button"
                  onClick={handleVoiceAction}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-aqua text-text-primary text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Mic className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  <span>Listening… tap to stop</span>
                </button>
              )}

              {voiceNotice && !isListening && (
                <p className="text-sm font-medium text-text-secondary px-1">
                  {voiceNotice}
                </p>
              )}
            </div>
          )}

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoSelected}
            className="sr-only"
            aria-label="Choose a photo"
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChatMessage();
            }}
            className="rounded-3xl bg-slate-soft p-3 sm:p-3.5 space-y-2.5 focus-within:outline-2 focus-within:outline-teal focus-within:outline-offset-2"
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
              placeholder="Ask Skillo about your roadmap, today's tasks, or internship prep..."
              aria-label="Ask Skillo"
              className="w-full resize-none bg-transparent px-2 py-1 text-[16px] text-text-primary placeholder:text-text-muted focus:outline-none max-h-36"
            />

            <div className="flex items-center justify-between gap-2">
              {/* Sideways-expanding + menu (reference 3.mp4) */}
              <div
                ref={menuContainerRef}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => setPlusMenuOpen((prev) => !prev)}
                  aria-label={plusMenuOpen ? "Close input options" : "Open input options"}
                  aria-expanded={plusMenuOpen}
                  className="min-w-[44px] min-h-[44px] rounded-full bg-bg-surface text-text-primary hover:bg-periwinkle-soft inline-flex items-center justify-center shrink-0"
                >
                  <Plus
                    className="w-5 h-5"
                    strokeWidth={1.9}
                    aria-hidden="true"
                    style={{
                      transform: plusMenuOpen ? "rotate(45deg)" : "rotate(0deg)",
                      transition: reduced
                        ? "none"
                        : `transform 240ms cubic-bezier(${(plusMenuOpen
                            ? MOTION_EASE_ENTER
                            : MOTION_EASE_EXIT
                          ).join(",")})`,
                    }}
                  />
                </button>

                <AnimatePresence>
                  {plusMenuOpen && (
                    <div
                      role="group"
                      aria-label="Input options"
                      className="flex items-center gap-2"
                    >
                      {plusActions.map((act, idx) => {
                        const Icon = act.icon;
                        return (
                          <motion.div
                            key={act.id}
                            initial={
                              reduced
                                ? { opacity: 0 }
                                : { opacity: 0, x: -12, scale: 0.9 }
                            }
                            animate={{
                              opacity: 1,
                              x: 0,
                              scale: 1,
                              transition: {
                                duration: reduced ? 0.12 : 0.24,
                                delay: reduced ? 0 : idx * 0.04,
                                ease: MOTION_EASE_ENTER,
                              },
                            }}
                            exit={
                              reduced
                                ? { opacity: 0, transition: { duration: 0.1 } }
                                : {
                                    opacity: 0,
                                    x: -10,
                                    scale: 0.9,
                                    transition: {
                                      duration: 0.18,
                                      delay: (plusActions.length - 1 - idx) * 0.03,
                                      ease: MOTION_EASE_EXIT,
                                    },
                                  }
                            }
                            className="relative group"
                          >
                            <button
                              type="button"
                              onClick={act.onClick}
                              aria-label={act.label}
                              className={`w-11 h-11 rounded-full inline-flex items-center justify-center transition-colors duration-[var(--duration-fast)] ${act.bg}`}
                            >
                              <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                            </button>
                            <span
                              role="tooltip"
                              className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-text-primary text-white text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-[var(--duration-fast)]"
                            >
                              {act.label}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                disabled={isStreaming || (!input.trim() && !attachedPhoto)}
                aria-label="Send message"
                className="min-w-[44px] min-h-[44px] rounded-full bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center shrink-0"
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

      {/* Preset Chip Expandable Detail Window (shared AppModal) */}
      <AnimatePresence>
        {presetAnswer && (
          <AppModal
            title={presetAnswer.question}
            headerTone="periwinkle-soft"
            size="lg"
            headerMeta={
              <Badge tone="teal" size="sm">
                Ask Skillo guidance
              </Badge>
            }
            onClose={() => setPresetAnswer(null)}
            footer={
              <>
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
              </>
            }
          >
            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-text-muted">Short answer</h3>
              <p className="text-[17px] text-text-primary leading-relaxed font-medium">
                {presetAnswer.shortAnswer}
              </p>
            </section>

            {presetAnswer.steps.length > 0 && (
              <section className="rounded-2xl bg-slate-soft p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-text-primary">Steps</h3>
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
          </AppModal>
        )}
      </AnimatePresence>
    </>
  );
}
