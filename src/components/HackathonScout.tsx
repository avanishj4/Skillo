"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Pin, Sparkles, X } from "lucide-react";
import hackathonsCache from "@data/hackathons-cache.json";
import type { MatchedOpportunity, StudentProfile } from "@/lib/types";

interface HackathonScoutProps {
  profile: StudentProfile;
  activeOpportunityId: string;
  onClose: () => void;
  onPinOpportunity: (opp: MatchedOpportunity) => void;
}

export function HackathonScout({
  profile,
  activeOpportunityId,
  onClose,
  onPinOpportunity,
}: HackathonScoutProps) {
  const [hackathons, setHackathons] = useState<MatchedOpportunity[]>(
    () => hackathonsCache as MatchedOpportunity[]
  );
  const [isScoring, setIsScoring] = useState(false);
  const [scoreMode, setScoreMode] = useState<"cache" | "live" | "fallback">(
    "cache"
  );

  async function handleRescore() {
    setIsScoring(true);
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
      }
    } catch {
      setScoreMode("fallback");
    } finally {
      setIsScoring(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scout-title"
    >
      <div className="w-full max-w-xl bg-bg-surface h-full border-l border-border shadow-[var(--shadow-overlay)] flex flex-col">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-primary font-semibold">
              Curated Hackathon Scout ({hackathons.length})
            </p>
            <h2
              id="scout-title"
              className="text-lg font-semibold text-text-primary mt-0.5"
            >
              Beginner-Friendly India &amp; Global Matches
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hackathon scout"
            className="w-9 h-9 rounded-md border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-border bg-bg-subtle/60 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono text-text-muted">
            Source: static cache · Scoring:{" "}
            <strong className="text-text-primary uppercase">{scoreMode}</strong>
          </span>
          <button
            type="button"
            disabled={isScoring}
            onClick={handleRescore}
            className="min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isScoring ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Re-scoring…
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                Re-score Readiness with AI
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {hackathons.map((opp) => {
            const isPinned = opp.id === activeOpportunityId;
            return (
              <article
                key={opp.id}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  isPinned
                    ? "border-primary bg-primary-soft/25"
                    : "border-border bg-bg-surface"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-text-muted">
                    {opp.platform} · {opp.deadline}
                    {opp.teamSize ? ` · Team ${opp.teamSize}` : ""}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-primary-soft text-primary-soft-ink text-xs font-mono font-semibold tabular-nums">
                    {opp.readinessPct}% fit
                  </span>
                </div>

                <h3 className="text-base font-semibold text-text-primary">
                  {opp.title}
                </h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {opp.fitReason}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>Event Link</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    disabled={isPinned}
                    onClick={() => onPinOpportunity(opp)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      isPinned
                        ? "bg-verified-bg text-verified-ink border border-verified-border cursor-default"
                        : "bg-primary text-white hover:bg-primary-hover"
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                    {isPinned ? "Pinned to This Week" : "Pin to This Week"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
