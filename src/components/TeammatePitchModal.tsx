"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { AppModal } from "@/components/ui/modal";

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
    <AppModal
      title="Find a teammate"
      subtitle={hackathonTitle}
      headerTone="aqua-soft"
      size="md"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors duration-[var(--duration-fast)] inline-flex items-center justify-center gap-2 ${
              copied
                ? "bg-deep-green-soft text-text-primary"
                : "bg-bg-surface text-text-primary hover:bg-periwinkle"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 shrink-0 text-deep-green" strokeWidth={2} aria-hidden="true" />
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
            className="btn-primary-hover flex-1 sm:flex-none min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Share on WhatsApp</span>
          </a>
        </>
      }
    >
      <label className="block space-y-2">
        <span className="text-sm font-semibold text-text-primary">
          Edit your 3-line message
        </span>
        <textarea
          value={pitch}
          onChange={(e) => setPitch(e.target.value)}
          rows={4}
          className="w-full min-h-[128px] p-4 rounded-xl bg-slate-soft text-[17px] text-text-primary leading-relaxed focus:bg-periwinkle-soft"
        />
      </label>
    </AppModal>
  );
}
