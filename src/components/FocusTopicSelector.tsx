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
  const isPreset =
    !isAuto && presets.some((p) => p.toLowerCase() === trimmed.toLowerCase());
  const customInputValue = isAuto || isPreset ? "" : value;

  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-text-primary">{label}</p>
        <p className="text-sm text-text-muted">
          Pick a language or topic, or let Skillo choose for your stream.
        </p>
      </div>

      <button
        type="button"
        aria-pressed={isAuto}
        onClick={() => onChange("auto")}
        className={`w-full min-h-[56px] p-4 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors duration-[var(--duration-fast)] ${
          isAuto
            ? "bg-periwinkle text-text-primary"
            : "bg-slate-soft hover:bg-periwinkle-soft text-text-primary"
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
          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
            isAuto ? "bg-teal" : "bg-bg-surface"
          }`}
        >
          {isAuto && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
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
              className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
                selected
                  ? "bg-teal text-white"
                  : "bg-slate-soft text-text-secondary hover:bg-periwinkle-soft hover:text-text-primary"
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
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-soft text-[17px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft focus:outline-none"
        />
      </label>
    </div>
  );
}
