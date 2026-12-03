"use client";

import { STREAM_FOCUS_TOPICS } from "@data/questions";
import type { StreamId } from "@/lib/types";

interface FocusTopicSelectorProps {
  stream: StreamId;
  value: string;
  onChange: (nextTopic: string) => void;
  label?: string;
  inputId?: string;
  hideHeader?: boolean;
}

export function FocusTopicSelector({
  stream,
  value,
  onChange,
  label = "What do you want to learn?",
  inputId = "focus-topic-custom",
  hideHeader = false,
}: FocusTopicSelectorProps) {
  const trimmed = value.trim();
  const isAuto = !trimmed || trimmed.toLowerCase() === "auto";
  const presets = STREAM_FOCUS_TOPICS[stream] ?? STREAM_FOCUS_TOPICS["not-sure"];
  const isPreset =
    !isAuto && presets.some((p) => p.toLowerCase() === trimmed.toLowerCase());
  const customInputValue = isAuto || isPreset ? "" : value;

  return (
    <div className="space-y-4">
      {!hideHeader && (
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-text-primary">{label}</p>
          <p className="text-sm text-text-muted">
            Pick a language or topic, or let Skillo choose for your stream.
          </p>
        </div>
      )}

      <div
        role="group"
        aria-label={label}
        className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
      >
        <button
          type="button"
          aria-pressed={isAuto}
          onClick={() => onChange("auto")}
          className={`min-h-[52px] px-4 py-2.5 rounded-2xl text-sm font-semibold text-center flex items-center justify-center transition-colors duration-[var(--duration-fast)] ${
            isAuto
              ? "bg-teal text-white"
              : "bg-periwinkle-soft text-text-primary hover:bg-periwinkle"
          }`}
        >
          Let Skillo choose
        </button>

        {presets.map((topic) => {
          const selected =
            !isAuto && trimmed.toLowerCase() === topic.toLowerCase();
          return (
            <button
              key={topic}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(topic)}
              className={`min-h-[52px] px-4 py-2.5 rounded-2xl text-sm font-semibold text-center flex items-center justify-center transition-colors duration-[var(--duration-fast)] ${
                selected
                  ? "bg-teal text-white"
                  : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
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
          placeholder="Or type another topic (e.g. Rust, Docker, FastAPI)"
          className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-slate-soft text-[17px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft"
        />
      </label>
    </div>
  );
}
