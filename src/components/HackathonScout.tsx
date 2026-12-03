"use client";

import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import hackathonsCache from "@data/hackathons-cache.json";
import { TeammatePitchModal } from "@/components/TeammatePitchModal";
import {
  buildTeammatePitch,
  computeHackathonFit,
  formatDeadlineLabel,
  getDeadlineDays,
  isUrgentDeadline,
} from "@/lib/copy";
import type {
  MatchedOpportunity,
  StudentProfile,
  VerificationLog,
} from "@/lib/types";

interface HackathonScoutProps {
  profile: StudentProfile;
  logs?: VerificationLog[];
  activeOpportunityId: string;
  onClose?: () => void;
  onPinOpportunity: (opp: MatchedOpportunity) => void;
  inline?: boolean;
}

type ScoutFilter = "all" | "beginner" | "aiml";
type ScoutSort = "best-match" | "closing-soon";

export function HackathonScout({
  profile,
  logs = [],
  activeOpportunityId,
  onClose,
  onPinOpportunity,
  inline = false,
}: HackathonScoutProps) {
  const [hackathons, setHackathons] = useState<MatchedOpportunity[]>(
    () => hackathonsCache as MatchedOpportunity[]
  );
  const [filter, setFilter] = useState<ScoutFilter>("all");
  const [sortBy, setSortBy] = useState<ScoutSort>("best-match");
  const [isScoring, setIsScoring] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [pitchOpp, setPitchOpp] = useState<MatchedOpportunity | null>(null);

  const filteredHackathons = hackathons
    .filter((h) => {
      if (filter === "beginner") return h.beginnerFriendly !== false;
      if (filter === "aiml") {
        return h.tags?.some((t) => /ai|ml|data/i.test(t)) ?? false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "closing-soon") {
        const daysDiff = getDeadlineDays(a.deadline) - getDeadlineDays(b.deadline);
        if (daysDiff !== 0) return daysDiff;
      }
      const fitA = computeHackathonFit(a, profile).label === "Strong fit" ? 1 : 0;
      const fitB = computeHackathonFit(b, profile).label === "Strong fit" ? 1 : 0;
      if (fitB !== fitA) return fitB - fitA;
      return b.readinessPct - a.readinessPct;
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
      } else {
        setScoreError("Could not refresh list. Showing saved events.");
      }
    } catch {
      setScoreError("No internet connection. Showing saved events.");
    } finally {
      setIsScoring(false);
    }
  }

  const content = (
    <div
      className={
        inline
          ? "space-y-4 sm:space-y-5"
          : "w-full max-w-[760px] bg-bg-surface h-full border-l border-border shadow-[var(--shadow-overlay)] flex flex-col"
      }
    >
      <div className="rounded-2xl border border-border bg-bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h1
              id="scout-title"
              className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]"
            >
              Opportunities
            </h1>
            <p className="text-[17px] text-text-secondary">
              Sorted by fit for your stream and level.
            </p>
          </div>
          {!inline && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close opportunities"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle shrink-0"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "beginner", label: "Beginner" },
                { id: "aiml", label: "AI & Data" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
                  filter === item.id
                    ? "bg-text-primary text-white"
                    : "bg-bg-subtle text-text-secondary hover:bg-border/60"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "best-match", label: "Best match" },
                { id: "closing-soon", label: "Closing soon" },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={sortBy === s.id}
                onClick={() => setSortBy(s.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors duration-[var(--duration-fast)] ${
                  sortBy === s.id
                    ? "border-primary bg-primary-soft text-primary-soft-ink font-semibold"
                    : "border-border bg-bg-surface text-text-secondary hover:bg-bg-subtle"
                }`}
              >
                {s.label}
              </button>
            ))}

            <button
              type="button"
              disabled={isScoring}
              onClick={() => void handleRescore()}
              aria-label="Refresh opportunities"
              className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center justify-center gap-1.5"
            >
              {isScoring ? (
                <Loader2 className="w-4 h-4 spinner-fast" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <RefreshCw className="w-4 h-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {scoreError && (
          <div
            role="status"
            className="rounded-xl border border-warning-border bg-warning-bg px-4 py-3 text-sm text-warning-ink flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{scoreError}</span>
          </div>
        )}
      </div>

      {filteredHackathons.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-border bg-bg-surface p-6 text-center space-y-3">
          <p className="text-[17px] text-text-secondary">
            No hackathons match this filter.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle"
          >
            Show all hackathons
          </button>
        </div>
      ) : (
        <div
          className={
            inline
              ? "grid grid-cols-1 lg:grid-cols-2 gap-6"
              : "flex-1 overflow-y-auto p-5 space-y-4"
          }
        >
          {filteredHackathons.map((opp) => {
            const isPinned = opp.id === activeOpportunityId;
            const fit = computeHackathonFit(opp, profile);
            const urgent = isUrgentDeadline(opp.deadline);

            return (
              <article
                key={opp.id}
                className={`content-auto card-hover rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors duration-[var(--duration-fast)] ${
                  isPinned
                    ? "bg-[var(--tint-hack-pinned-bg)] border-[var(--tint-hack-pinned-border)]"
                    : "bg-[var(--tint-hack-bg)] border-[var(--tint-hack-border)]"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[var(--tint-hack-body)]">
                        {opp.platform}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-sm font-medium border ${
                          urgent
                            ? "bg-[var(--tint-urgent-bg)] border-[var(--tint-urgent-border)] text-[var(--tint-urgent-ink)]"
                            : "bg-[var(--tint-hack-chip-bg)] border-[var(--tint-hack-border)] text-[var(--tint-hack-chip-ink)]"
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {formatDeadlineLabel(opp.deadline)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isPinned && (
                        <span className="px-2.5 py-0.5 rounded-full text-sm font-semibold bg-bg-surface border border-[var(--tint-hack-pinned-border)] text-[var(--tint-hack-title)]">
                          Pinned
                        </span>
                      )}
                      <span className="px-3 py-0.5 rounded-full text-sm font-semibold bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)]">
                        {fit.label}
                      </span>
                    </div>
                  </div>

                  <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--tint-hack-title)] leading-snug">
                    {opp.title}
                  </h2>
                  <p className="text-[17px] text-[var(--tint-hack-body)] leading-relaxed">
                    {fit.reason}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--tint-hack-border)]">
                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--tint-hack-title)] hover:underline underline-offset-4"
                  >
                    <span>Details</span>
                    <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </a>

                  <div className="flex flex-wrap items-center gap-2">
                    {isPinned && (
                      <button
                        type="button"
                        onClick={() => setPitchOpp(opp)}
                        className="min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold border border-[var(--tint-hack-pinned-border)] bg-bg-surface text-[var(--tint-hack-title)] hover:bg-[var(--tint-hack-chip-bg)] inline-flex items-center gap-2"
                      >
                        <Users className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span>Find a teammate</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isPinned}
                    onClick={() => onPinOpportunity(opp)}
                    aria-label={
                      isPinned ? "Pinned to this week" : `Pin ${opp.title} to this week`
                    }
                    className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-2 ${
                      isPinned
                        ? "bg-bg-surface text-[var(--tint-hack-title)] border border-[var(--tint-hack-pinned-border)]"
                        : "btn-primary-hover bg-primary text-white hover:bg-primary-hover"
                    }`}
                  >
                    {isPinned ? (
                      <>
                        <Check className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Pinned</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Add to this week</span>
                      </>
                    )}
                  </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {pitchOpp && (
        <TeammatePitchModal
          hackathonTitle={pitchOpp.title}
          initialPitch={buildTeammatePitch(profile, pitchOpp, logs)}
          onClose={() => setPitchOpp(null)}
        />
      )}
    </div>
  );

  if (inline) return content;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scout-title"
    >
      {content}
      {pitchOpp && (
        <TeammatePitchModal
          hackathonTitle={pitchOpp.title}
          initialPitch={buildTeammatePitch(profile, pitchOpp, logs)}
          onClose={() => setPitchOpp(null)}
        />
      )}
    </div>
  );
}
