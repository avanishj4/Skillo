"use client";

import { useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Pin,
  Sparkles,
  X,
} from "lucide-react";
import hackathonsCache from "@data/hackathons-cache.json";
import type { MatchedOpportunity, StudentProfile } from "@/lib/types";

interface HackathonScoutProps {
  profile: StudentProfile;
  activeOpportunityId: string;
  onClose?: () => void;
  onPinOpportunity: (opp: MatchedOpportunity) => void;
  inline?: boolean;
}

type ScoutFilter = "all" | "beginner" | "aiml";

export function HackathonScout({
  profile,
  activeOpportunityId,
  onClose,
  onPinOpportunity,
  inline = false,
}: HackathonScoutProps) {
  const [hackathons, setHackathons] = useState<MatchedOpportunity[]>(
    () => hackathonsCache as MatchedOpportunity[]
  );
  const [filter, setFilter] = useState<ScoutFilter>("all");
  const [isScoring, setIsScoring] = useState(false);
  const [scoreMode, setScoreMode] = useState<"cache" | "live" | "fallback">(
    "cache"
  );
  const [scoreError, setScoreError] = useState<string | null>(null);

  const filteredHackathons = hackathons.filter((h) => {
    if (filter === "beginner") return h.beginnerFriendly !== false;
    if (filter === "aiml") {
      return h.tags?.some((t) => /ai|ml|data/i.test(t)) ?? false;
    }
    return true;
  });

  async function handleRescore() {
    setIsScoring(true);
    setScoreError(null);
    try {
      const res = await fetch("/api/hackathons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.hackathons)) {
        setHackathons(data.hackathons);
        setScoreMode(data.mode || "cache");
      } else {
        setScoreError("Could not re-score right now; showing cached matches.");
        setScoreMode("fallback");
      }
    } catch {
      setScoreError("Network error while re-scoring; showing cached matches.");
      setScoreMode("fallback");
    } finally {
      setIsScoring(false);
    }
  }

  const content = (
    <div
      className={
        inline
          ? "rounded-xl border border-border bg-bg-surface flex flex-col overflow-hidden"
          : "w-full max-w-xl bg-bg-surface h-full border-l border-border shadow-[var(--shadow-overlay)] flex flex-col"
      }
    >
      <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3">
        <div>
          <h2
            id="scout-title"
            className="text-lg font-semibold text-text-primary leading-snug"
          >
            Beginner-Friendly India &amp; Global Matches
          </h2>
          <p className="text-xs font-mono text-text-muted mt-0.5 tabular-nums">
            Curated Hackathon Scout · {filteredHackathons.length} matches
          </p>
        </div>
        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hackathon scout"
            className="w-10 h-10 rounded-md border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="px-5 py-3 border-b border-border bg-bg-subtle/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All" },
              { id: "beginner", label: "Beginner" },
              { id: "aiml", label: "AI/ML" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-medium border ${
                filter === item.id
                  ? "bg-primary-soft border-primary text-primary-soft-ink font-semibold"
                  : "bg-bg-surface border-border text-text-secondary hover:bg-bg-subtle"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-text-muted">
            {scoreMode === "live"
              ? "AI re-scored"
              : scoreMode === "fallback"
                ? "Cache fallback"
                : "Curated cache"}
          </span>
          <button
            type="button"
            disabled={isScoring}
            onClick={() => void handleRescore()}
            className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {isScoring ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Scoring…
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                Re-score Fit
              </>
            )}
          </button>
        </div>
      </div>

      {scoreError && (
        <div
          role="status"
          className="mx-5 mt-3 rounded-md border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning-ink flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{scoreError}</span>
        </div>
      )}

      <div
        className={
          inline
            ? "p-5 grid grid-cols-1 md:grid-cols-2 gap-4"
            : "flex-1 overflow-y-auto p-5 space-y-3.5"
        }
      >
        {filteredHackathons.map((opp) => {
          const isPinned = opp.id === activeOpportunityId;
          return (
            <article
              key={opp.id}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                isPinned
                  ? "border-primary bg-primary-soft/35"
                  : "border-border bg-bg-surface"
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-mono ${
                      isPinned ? "text-primary-soft-ink/85" : "text-text-muted"
                    }`}
                  >
                    {opp.platform} · {opp.deadline}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-primary-soft text-primary-soft-ink tabular-nums">
                    {opp.readinessPct}% fit
                  </span>
                </div>

                <h3 className="text-base font-semibold text-text-primary">
                  {opp.title}
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    isPinned ? "text-primary-soft-ink" : "text-text-secondary"
                  }`}
                >
                  {opp.fitReason}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/70">
                <a
                  href={opp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary underline underline-offset-2"
                >
                  Details
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  disabled={isPinned}
                  onClick={() => onPinOpportunity(opp)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                    isPinned
                      ? "bg-primary-soft text-primary-soft-ink border border-primary"
                      : "bg-primary text-white hover:bg-primary-hover"
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                  {isPinned ? "Pinned This Week" : "Pin to This Week"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );

  if (inline) return content;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scout-title"
    >
      {content}
    </div>
  );
}
