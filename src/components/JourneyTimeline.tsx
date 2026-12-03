"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Github,
  X,
} from "lucide-react";
import { LEVEL_LABELS, STREAM_META } from "@data/questions";
import { Indicator } from "@/components/ui/indicator";
import { buildProofCardSvg, downloadProofCardPng } from "@/lib/proof-card";
import type { StudentProfile, VerificationLog } from "@/lib/types";

interface JourneyTimelineProps {
  logs: VerificationLog[];
  profile?: StudentProfile;
  skillTitle?: string;
  projectTitle?: string;
  onGoToThisWeek?: () => void;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
}

function formatCardDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Verified";
  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ProofCardPreviewModal({
  svgString,
  filename,
  onClose,
}: {
  svgString: string;
  filename: string;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);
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

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadProofCardPng(svgString, filename);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-card-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="modal-enter w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-periwinkle-soft flex items-center justify-between gap-3">
          <h2
            id="proof-card-modal-title"
            className="text-lg font-bold text-text-primary leading-snug"
          >
            Proof card
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-secondary hover:bg-periwinkle shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="rounded-2xl bg-slate-soft p-3">
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`}
              alt="Skillo verified proof receipt"
              className="w-full h-auto rounded-xl block"
            />
          </div>

          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownload()}
            className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{downloading ? "Saving PNG..." : "Download PNG"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function JourneyTimeline({
  logs,
  profile,
  skillTitle,
  projectTitle,
  onGoToThisWeek,
}: JourneyTimelineProps) {
  const [previewCard, setPreviewCard] = useState<{
    svg: string;
    filename: string;
  } | null>(null);

  const sortedLogs = [...logs].sort(
    (a, b) =>
      new Date(b.verifiedAt).getTime() - new Date(a.verifiedAt).getTime()
  );

  function openProofPreview(log: VerificationLog) {
    const stream = profile?.stream ?? "not-sure";
    const level = profile?.level ?? 1;
    const itemTitle =
      log.milestoneType === "project"
        ? projectTitle || `Week ${log.weekNumber} Project`
        : skillTitle || `Week ${log.weekNumber} Learning`;
    const isRepoUrl =
      log.proofType === "github" &&
      /^https?:\/\//i.test(log.proofInput.trim());

    const svg = buildProofCardSvg({
      studentName: profile?.name || "Student",
      streamLabel: STREAM_META[stream].label,
      levelLabel: LEVEL_LABELS[level],
      weekNumber: log.weekNumber,
      itemTitle,
      feedback: log.feedback,
      radarDelta: log.radarDelta,
      repoUrl: isRepoUrl ? log.proofInput.trim() : undefined,
      verifiedDate: formatCardDate(log.verifiedAt),
    });

    setPreviewCard({
      svg,
      filename: `skillo-week-${log.weekNumber}-${log.milestoneType}-proof.png`,
    });
  }

  return (
    <section className="rounded-3xl bg-bg-surface p-6 sm:p-7 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
          What you shipped
        </h2>
        <Indicator
          kind="progress"
          tone="slate-soft"
          label={`${logs.length} ${logs.length === 1 ? "item" : "items"}`}
          size="sm"
        />
      </div>

      {logs.length === 0 ? (
        <div className="rounded-2xl bg-periwinkle-soft p-6 space-y-4">
          <p className="text-[17px] text-text-secondary leading-relaxed">
            Nothing shipped yet. Finish a task on{" "}
            <strong className="text-text-primary">This week</strong> and show
            your work.
          </p>
          {onGoToThisWeek && (
            <button
              type="button"
              onClick={onGoToThisWeek}
              className="btn-primary-hover min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-1.5"
            >
              <span>Go to This week</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <ol className="space-y-4">
          {sortedLogs.map((log, idx) => {
            const isVerified = log.verdict === "VERIFIED";
            const isRepoUrl =
              log.proofType === "github" &&
              /^https?:\/\//i.test(log.proofInput.trim());
            const staggerDelay = idx < 5 ? idx * 40 : 0;

            return (
              <li
                key={log.id}
                style={
                  { "--stagger-delay": `${staggerDelay}ms` } as React.CSSProperties
                }
                className="diff-stagger-item rounded-2xl bg-slate-soft p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Indicator
                      kind="status"
                      tone={isVerified ? "deep-green-soft" : "warning"}
                      label={isVerified ? "Verified" : "Try again"}
                      size="sm"
                      icon={
                        isVerified ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-deep-green" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                        )
                      }
                    />
                    <span className="text-sm font-semibold text-text-primary">
                      Week {log.weekNumber}
                    </span>
                  </div>

                  <span className="text-sm font-medium text-text-muted tabular-nums">
                    {formatShortDate(log.verifiedAt)}
                  </span>
                </div>

                <p className="text-[17px] text-text-secondary leading-relaxed">
                  {log.feedback}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {isRepoUrl ? (
                    <a
                      href={log.proofInput.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:text-deep-green underline underline-offset-4"
                    >
                      <Github className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>View GitHub repo</span>
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-text-muted">
                      <FileText className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Code / note submission</span>
                    </span>
                  )}

                  {isVerified && (
                    <button
                      type="button"
                      onClick={() => openProofPreview(log)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-periwinkle-soft inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4 text-teal shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>Save proof card</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {previewCard && (
        <ProofCardPreviewModal
          svgString={previewCard.svg}
          filename={previewCard.filename}
          onClose={() => setPreviewCard(null)}
        />
      )}
    </section>
  );
}
