"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";

interface TeammatePitchModalProps {
  hackathonTitle: string;
  initialPitch: string;
  onClose: () => void;
}

export function TeammatePitchModal({
  hackathonTitle,
  initialPitch,
  onClose,
}: TeammatePitchModalProps) {
  const [pitch, setPitch] = useState(initialPitch);
  const [copied, setCopied] = useState(false);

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
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pitch);
      }
      setCopied(true);
    } catch {
      setCopied(true);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teammate-pitch-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="modal-enter w-full sm:max-w-lg rounded-t-[18px] sm:rounded-[18px] border border-[var(--tint-hack-border)] bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[var(--tint-hack-border)] bg-[var(--tint-hack-bg)] flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h2
              id="teammate-pitch-title"
              className="text-lg font-bold text-[var(--tint-hack-title)] leading-snug"
            >
              Find a teammate
            </h2>
            <p className="text-sm font-medium text-[var(--tint-hack-body)] truncate">
              {hackathonTitle}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--tint-hack-border)] bg-bg-surface flex items-center justify-center text-[var(--tint-hack-title)] hover:bg-[var(--tint-hack-chip-bg)] shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-text-primary">
              Edit your 3-line message
            </span>
            <textarea
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              rows={4}
              className="w-full min-h-[128px] p-4 rounded-xl border border-[var(--tint-hack-border)] bg-[var(--tint-hack-bg)]/50 text-[17px] text-text-primary leading-relaxed focus:outline-none focus:border-primary"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className={`min-h-[48px] px-4 py-3 rounded-xl text-base font-semibold border transition-colors duration-[120ms] inline-flex items-center justify-center gap-2 ${
                copied
                  ? "border-[var(--color-verified-border)] bg-[var(--color-verified-bg)] text-[var(--color-verified-ink)]"
                  : "border-[var(--tint-hack-border)] bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-title)] hover:bg-[var(--tint-hack-hover)]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Copy message</span>
                </>
              )}
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(pitch)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-hover min-h-[48px] px-4 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Share on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
