"use client";

import { AlertTriangle, CheckCircle2, Github, FileText } from "lucide-react";
import type { VerificationLog } from "@/lib/types";

interface JourneyTimelineProps {
  logs: VerificationLog[];
}

export function JourneyTimeline({ logs }: JourneyTimelineProps) {
  return (
    <section className="rounded-xl border border-border bg-bg-surface p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-text-primary">
          Verified Journey Timeline
        </h2>
        <span className="text-xs font-mono text-text-muted tabular-nums">
          {logs.length} {logs.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-bg-subtle/50 p-4 text-xs text-text-muted leading-relaxed">
          No verified proof yet. Click{" "}
          <strong className="text-text-secondary">Verify Milestone</strong> on
          your Skill or Project card to submit a GitHub repo or code snippet.
        </div>
      ) : (
        <ol className="space-y-3">
          {logs.map((log) => {
            const isVerified = log.verdict === "VERIFIED";
            const deltaEntries = Object.entries(log.radarDelta).filter(
              ([, v]) => typeof v === "number" && v > 0
            );
            return (
              <li
                key={log.id}
                className="rounded-lg border border-border bg-bg-subtle/40 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border text-[11px] font-mono font-semibold ${
                      isVerified
                        ? "bg-verified-bg border-verified-border text-verified-ink"
                        : "bg-warning-bg border-warning-border text-warning-ink"
                    }`}
                  >
                    {isVerified ? (
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    )}
                    {log.verdict}
                  </span>
                  <span className="text-[11px] font-mono text-text-muted inline-flex items-center gap-1">
                    {log.proofType === "github" ? (
                      <Github className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <FileText className="w-3 h-3" aria-hidden="true" />
                    )}
                    W{log.weekNumber} · {log.milestoneType}
                  </span>
                </div>

                <p className="text-xs text-text-secondary leading-relaxed">
                  {log.feedback}
                </p>

                {deltaEntries.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {deltaEntries.map(([axis, val]) => (
                      <span
                        key={axis}
                        className="px-2 py-0.5 rounded-sm bg-accent-soft text-accent-soft-ink text-[11px] font-mono font-semibold tabular-nums"
                      >
                        {axis} +{val}
                      </span>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
