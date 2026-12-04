"use client";

import { useId, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { STREAM_FOCUS_TOPICS } from "@data/questions";
import type { StreamId } from "@/lib/types";

interface FocusTopicSelectorProps {
  stream: StreamId;
  /** Legacy single-select value (fallback when selectedTopics is omitted). */
  value?: string;
  onChange?: (nextTopic: string) => void;
  /** Multi-select topics list for v4 onboarding and roadmap editing. */
  selectedTopics?: string[];
  onTopicsChange?: (nextTopics: string[]) => void;
  includeProjects?: boolean;
  onIncludeProjectsChange?: (next: boolean) => void;
  includeHackathons?: boolean;
  onIncludeHackathonsChange?: (next: boolean) => void;
  label?: string;
  inputId?: string;
  hideHeader?: boolean;
}

/**
 * Topic and track picker supporting multi-select chips, custom topic add/remove,
 * and optional Projects / Hackathons tracks included inside the total time budget.
 */
export function FocusTopicSelector({
  stream,
  value = "",
  onChange,
  selectedTopics,
  onTopicsChange,
  includeProjects = true,
  onIncludeProjectsChange,
  includeHackathons = false,
  onIncludeHackathonsChange,
  label = "Topics to learn",
  inputId = "focus-topic-custom",
  hideHeader = false,
}: FocusTopicSelectorProps) {
  const [customDraft, setCustomDraft] = useState("");
  const tracksHelpId = useId();
  const customHelpId = useId();
  const isMultiMode = typeof onTopicsChange === "function";

  const presets = STREAM_FOCUS_TOPICS[stream] ?? STREAM_FOCUS_TOPICS["not-sure"];

  const activeTopics = isMultiMode
    ? selectedTopics ?? []
    : value && value.toLowerCase() !== "auto"
      ? [value.trim()]
      : [];

  function toggleTopic(topic: string) {
    if (!isMultiMode) {
      onChange?.(topic);
      return;
    }
    const exists = activeTopics.some(
      (t) => t.toLowerCase() === topic.toLowerCase()
    );
    const next = exists
      ? activeTopics.filter((t) => t.toLowerCase() !== topic.toLowerCase())
      : [...activeTopics, topic];
    onTopicsChange?.(next);
  }

  function removeTopic(topic: string) {
    if (!isMultiMode) {
      onChange?.("auto");
      return;
    }
    onTopicsChange?.(
      activeTopics.filter((t) => t.toLowerCase() !== topic.toLowerCase())
    );
  }

  function addCustomTopic() {
    const trimmed = customDraft.trim().slice(0, 60);
    if (!trimmed) return;
    if (!isMultiMode) {
      onChange?.(trimmed);
      setCustomDraft("");
      return;
    }
    if (activeTopics.length >= 12) {
      return;
    }
    const exists = activeTopics.some(
      (t) => t.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      onTopicsChange?.([...activeTopics, trimmed]);
    }
    setCustomDraft("");
  }

  return (
    <div className="space-y-5">
      {!hideHeader && (
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-text-primary">{label}</p>
          <p className="text-sm text-text-muted">
            Pick one or more topics, or add your own.
          </p>
        </div>
      )}

      {isMultiMode && activeTopics.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-text-muted">
            Selected ({activeTopics.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {activeTopics.map((topic) => (
              <span
                key={topic}
                className="inline-flex items-center gap-1.5 pl-3.5 pr-1.5 py-1.5 rounded-full bg-teal text-white text-sm font-semibold"
              >
                <span>{topic}</span>
                <button
                  type="button"
                  onClick={() => removeTopic(topic)}
                  aria-label={`Remove ${topic}`}
                  className="min-w-[44px] min-h-[44px] -my-1.5 -mr-1.5 rounded-full hover:bg-deep-green inline-flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div
        role="group"
        aria-label={label}
        className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
      >
        {!isMultiMode && (
          <button
            type="button"
            aria-pressed={activeTopics.length === 0}
            onClick={() => onChange?.("auto")}
            className={`min-h-[52px] px-4 py-2.5 rounded-2xl text-sm font-semibold text-center flex items-center justify-center transition-colors duration-[var(--duration-fast)] ${
              activeTopics.length === 0
                ? "bg-teal text-white"
                : "bg-periwinkle-soft text-text-primary hover:bg-periwinkle"
            }`}
          >
            Let Skillo choose
          </button>
        )}

        {presets.map((topic) => {
          const selected = activeTopics.some(
            (t) => t.toLowerCase() === topic.toLowerCase()
          );
          return (
            <button
              key={topic}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleTopic(topic)}
              className={`min-h-[52px] px-4 py-2.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-[var(--duration-fast)] ${
                selected
                  ? "bg-periwinkle text-text-primary"
                  : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
              }`}
            >
              {selected && (
                <Check
                  className="w-4 h-4 text-teal shrink-0"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              )}
              <span>{topic}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={inputId} className="sr-only">
          Add a custom topic
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            type="text"
            maxLength={60}
            value={customDraft}
            aria-describedby={customHelpId}
            onChange={(e) => setCustomDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomTopic();
              }
            }}
            placeholder="Add a custom topic (e.g. Rust, Docker)"
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-soft text-[16px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft"
          />
          <button
            type="button"
            disabled={!customDraft.trim()}
            onClick={addCustomTopic}
            className="min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-periwinkle-soft text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        <p id={customHelpId} className="text-xs font-medium text-text-muted">
          Type any language or skill and press Add.
        </p>
      </div>

      {(onIncludeProjectsChange || onIncludeHackathonsChange) && (
        <div className="rounded-2xl bg-slate-soft p-4 space-y-2.5">
          <p className="text-xs font-semibold text-text-muted">
            Optional tracks
          </p>
          <div
            role="group"
            aria-label="Optional roadmap tracks"
            aria-describedby={tracksHelpId}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            {onIncludeProjectsChange && (
              <button
                type="button"
                aria-pressed={includeProjects}
                onClick={() => onIncludeProjectsChange(!includeProjects)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors duration-[var(--duration-fast)] ${
                  includeProjects
                    ? "bg-teal text-white"
                    : "bg-bg-surface text-text-primary hover:bg-periwinkle-soft"
                }`}
              >
                <span>Projects</span>
                <span className="text-xs font-medium opacity-85">
                  {includeProjects ? "Included" : "Off"}
                </span>
              </button>
            )}

            {onIncludeHackathonsChange && (
              <button
                type="button"
                aria-pressed={includeHackathons}
                onClick={() => onIncludeHackathonsChange(!includeHackathons)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors duration-[var(--duration-fast)] ${
                  includeHackathons
                    ? "bg-teal text-white"
                    : "bg-bg-surface text-text-primary hover:bg-periwinkle-soft"
                }`}
              >
                <span>Hackathons</span>
                <span className="text-xs font-medium opacity-85">
                  {includeHackathons ? "Included" : "Off"}
                </span>
              </button>
            )}
          </div>
          <p id={tracksHelpId} className="text-xs font-medium text-text-muted">
            Projects and hackathons fit inside your weekly hours, never on top.
          </p>
        </div>
      )}
    </div>
  );
}
