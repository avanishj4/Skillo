"use client";

import { STREAM_FOCUS_TOPICS } from "@data/questions";
import type { StreamId } from "@/lib/types";

interface FocusTopicSelectorProps {
  stream: StreamId;
  value: string;
  onChange: (nextTopic: string) => void;
  label?: string;
  inputId?: string;
}

export function FocusTopicSelector({
  stream,
  value,
  onChange,
  label = "What do you want to learn?",
  inputId = "focus-topic-custom",
}: FocusTopicSelectorProps) {
  const trimmed = value.trim();
  const isAuto = !trimmed || trimmed.toLowerCase() === "auto";
  const presets = STREAM_FOCUS_TOPICS[stream] ?? STREAM_FOCUS_TOPICS["not-sure"];
  const isPreset = !isAuto && presets.some((p) => p.toLowerCase() === trimmed.toLowerCase());
  const customInputValue = isAuto || isPreset ? "" : value;

  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <p className="text-sm font-medium text-text-primary">{label}</p>
        <p className="text-sm text-text-muted">
          Pick a language or topic, or let Skillo choose for your stream.
        </p>
      </div>

      <button
        type="button"
        aria-pressed={isAuto}
        onClick={() => onChange("auto")}
        className={`w-full min-h-[56px] p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-transform duration-[var(--duration-fast)] active:scale-[0.99] ${
          isAuto
            ? "border-primary-bright bg-primary-soft/50 text-text-primary"
            : "border-border bg-bg-surface hover:bg-bg-subtle/60 text-text-primary"
        }`}
      >
        <div className="space-y-0.5">
          <div className="text-[17px] font-semibold leading-snug">
            Let AI choose for me
          </div>
          <div className="text-sm text-text-secondary">
            Best starting topic from your stream and skill check
          </div>
        </div>
        <span
          aria-hidden="true"
          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
            isAuto ? "border-primary-bright" : "border-border-strong"
          }`}
        >
          {isAuto && (
            <span className="w-3 h-3 rounded-full bg-primary-bright" />
          )}
        </span>
      </button>

      <div className="flex flex-wrap gap-2">
        {presets.map((topic) => {
          const selected =
            !isAuto && trimmed.toLowerCase() === topic.toLowerCase();
          return (
            <button
              key={topic}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(topic)}
              className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm font-medium border transition-transform duration-[var(--duration-fast)] active:scale-[0.97] ${
                selected
                  ? "border-primary bg-primary-soft text-primary-soft-ink font-semibold"
                  : "border-border bg-bg-subtle/60 text-text-secondary hover:bg-primary-soft/60 hover:text-primary-soft-ink"
              }`}
            >
              {topic}
            </button>
          );
        })}
      </div>

      <label htmlFor={inputId} className="block">
        <span className="sr-only">Other topic</span>
        <input
          id={inputId}
          type="text"
          value={customInputValue}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next.trim() ? next : "auto");
          }}
          placeholder="Other topic (e.g. Rust, Docker, FastAPI)"
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-border bg-bg-surface text-[17px] text-text-primary placeholder:text-text-muted"
        />
      </label>
    </div>
  );
}
