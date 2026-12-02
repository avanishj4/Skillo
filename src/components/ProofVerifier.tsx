"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Github,
  Loader2,
  X,
} from "lucide-react";
import type {
  SkillRadar,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

interface ProofVerifierProps {
  profile: StudentProfile;
  sprint: WeeklySprint;
  milestoneType: "skill" | "project";
  onClose: () => void;
  onResult: (log: VerificationLog) => void;
}

const VERIFY_STEPS = [
  "Checking your link…",
  "Reviewing your work…",
];

export function ProofVerifier({
  profile,
  sprint,
  milestoneType,
  onClose,
  onResult,
}: ProofVerifierProps) {
  const [proofType, setProofType] = useState<"github" | "text">("github");
  const [githubInput, setGithubInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [latestFeedback, setLatestFeedback] = useState<{
    verdict: "VERIFIED" | "NEEDS_WORK";
    feedback: string;
    radarDelta: Partial<SkillRadar>;
  } | null>(null);

  const currentInput = proofType === "github" ? githubInput : textInput;
  const milestoneTitle =
    milestoneType === "skill"
      ? sprint.skillTask.title
      : sprint.projectMilestone.title;

  useEffect(() => {
    if (!isVerifying) {
      setStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % VERIFY_STEPS.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [isVerifying]);

  function handleInsertSampleProof() {
    setError(null);
    setLatestFeedback(null);
    if (proofType === "github") {
      setGithubInput("https://github.com/vercel/next.js");
    } else {
      setTextInput(
        milestoneType === "skill"
          ? "Practiced NumPy reshaping and train_test_split(random_state=42) on a sample dataset, verifying shapes (800, 5) and (200, 5) before fitting StandardScaler only on X_train."
          : "Built a Python CLI script that chunks lecture notes into 200-word segments, computes attendance percentage per subject, and flags any course dropping below the 75% threshold."
      );
    }
  }

  async function runVerification() {
    setError(null);
    if (!currentInput.trim()) {
      setError(
        proofType === "github"
          ? "Paste a public GitHub link first."
          : "Write 2 lines or paste your code first."
      );
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          sprint,
          milestoneType,
          proofType,
          proofInput: currentInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Couldn't check that right now. Try again.");
        return;
      }

      const log: VerificationLog = {
        id: `ver-${Date.now()}`,
        weekNumber: sprint.weekNumber,
        milestoneType,
        proofType,
        proofInput: currentInput.trim(),
        verdict: data.verdict,
        feedback: data.feedback,
        radarDelta: data.radarDelta ?? {},
        verifiedAt: new Date().toISOString(),
      };

      setLatestFeedback({
        verdict: data.verdict,
        feedback: data.feedback,
        radarDelta: data.radarDelta ?? {},
      });
      onResult(log);
    } catch {
      setError("No internet. Check your connection and try again.");
    } finally {
      setIsVerifying(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runVerification();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verifier-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isVerifying) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !isVerifying) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden max-h-[92vh] flex flex-col verify-pop">
        <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-primary">Show your work</p>
            <h2
              id="verifier-title"
              className="text-lg font-bold text-text-primary leading-snug"
            >
              {milestoneTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex rounded-xl border border-border bg-bg-subtle p-1"
              role="tablist"
              aria-label="How to show your work"
            >
              <button
                type="button"
                role="tab"
                aria-selected={proofType === "github"}
                disabled={isVerifying}
                onClick={() => {
                  setProofType("github");
                  setError(null);
                  setLatestFeedback(null);
                }}
                className={`min-h-[44px] px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 ${
                  proofType === "github"
                    ? "bg-bg-surface text-text-primary border border-border font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <Github className="w-4 h-4" aria-hidden="true" />
                <span>GitHub link</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={proofType === "text"}
                disabled={isVerifying}
                onClick={() => {
                  setProofType("text");
                  setError(null);
                  setLatestFeedback(null);
                }}
                className={`min-h-[44px] px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 ${
                  proofType === "text"
                    ? "bg-bg-surface text-text-primary border border-border font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Code or note</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isVerifying}
              onClick={handleInsertSampleProof}
              className="min-h-[44px] px-2 text-sm font-medium text-primary hover:text-primary-hover underline underline-offset-4"
            >
              Try an example
            </button>
          </div>

          {proofType === "github" ? (
            <label className="block space-y-2">
              <span className="text-sm font-medium text-text-primary">
                Paste your public GitHub link
              </span>
              <input
                type="url"
                value={githubInput}
                disabled={isVerifying}
                onChange={(e) => {
                  setGithubInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://github.com/username/repo-name"
                className={`w-full min-h-[48px] rounded-xl border px-4 text-base text-text-primary placeholder:text-text-muted ${
                  error
                    ? "border-error-ink bg-error-bg"
                    : "border-border bg-bg-surface focus:border-primary"
                }`}
              />
            </label>
          ) : (
            <label className="block space-y-2">
              <span className="text-sm font-medium text-text-primary">
                Paste code or write 2 lines on what you built
              </span>
              <textarea
                rows={4}
                value={textInput}
                disabled={isVerifying}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Write 2–3 sentences or paste your code snippet..."
                className={`w-full rounded-xl border p-4 text-base text-text-primary placeholder:text-text-muted ${
                  error
                    ? "border-error-ink bg-error-bg"
                    : "border-border bg-bg-surface focus:border-primary"
                }`}
              />
            </label>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-error-border bg-error-bg p-4 flex items-start gap-2.5 text-sm text-error-ink"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}

          {latestFeedback && (
            <div
              role="status"
              className={`rounded-xl border p-4 space-y-2 verify-pop ${
                latestFeedback.verdict === "VERIFIED"
                  ? "border-verified-border bg-verified-bg text-verified-ink"
                  : "border-warning-border bg-warning-bg text-warning-ink"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-base">
                {latestFeedback.verdict === "VERIFIED" ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Work verified. This counts toward your progress.</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Needs one small fix</span>
                  </>
                )}
              </div>
              <p className="text-sm leading-relaxed">{latestFeedback.feedback}</p>
            </div>
          )}

          {latestFeedback?.verdict === "VERIFIED" ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover"
            >
              Done
            </button>
          ) : (
            <button
              type="submit"
              disabled={isVerifying}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-5 h-5 spinner-fast" aria-hidden="true" />
                  <span>{VERIFY_STEPS[stepIdx]}</span>
                </>
              ) : (
                <span>
                  {latestFeedback?.verdict === "NEEDS_WORK"
                    ? "Try again"
                    : "Check my work"}
                </span>
              )}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
