"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Github,
  Loader2,
  ShieldCheck,
  Sparkles,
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
  "Running deterministic pre-check…",
  "Evaluating against Week acceptance criteria…",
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
    precheckStatus?: string;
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
          ? "Enter a public GitHub repository URL."
          : "Paste a code snippet or 2-sentence explanation of what you built."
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
        setError(data.error || "Verification request failed. Please try again.");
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
        precheckStatus: data.precheckStatus,
      });
      onResult(log);
    } catch {
      setError("Network error while verifying proof. Check your connection and retry.");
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
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verifier-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3">
          <div>
            <h2
              id="verifier-title"
              className="text-lg font-semibold text-text-primary leading-snug"
            >
              {milestoneTitle}
            </h2>
            <p className="text-xs font-mono text-text-muted mt-0.5">
              Proof-of-Work Verifier · Week {sprint.weekNumber}
            </p>
          </div>
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            aria-label="Close verifier"
            className="w-10 h-10 rounded-md border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle disabled:opacity-50 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Mode Toggle + Sample Proof */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex rounded-md border border-border bg-bg-subtle p-1"
              role="tablist"
              aria-label="Proof submission mode"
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
                className={`min-h-[38px] px-3 rounded text-xs font-medium inline-flex items-center gap-1.5 ${
                  proofType === "github"
                    ? "bg-bg-surface text-text-primary border border-border font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <Github className="w-3.5 h-3.5" aria-hidden="true" />
                GitHub Repo URL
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
                className={`min-h-[38px] px-3 rounded text-xs font-medium inline-flex items-center gap-1.5 ${
                  proofType === "text"
                    ? "bg-bg-surface text-text-primary border border-border font-semibold"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                Code / Explanation
              </button>
            </div>

            <button
              type="button"
              disabled={isVerifying}
              onClick={handleInsertSampleProof}
              className="text-xs font-medium text-primary hover:text-primary-hover inline-flex items-center gap-1 underline underline-offset-2 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Insert sample proof
            </button>
          </div>

          {proofType === "github" ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-text-primary">
                Public GitHub Repository URL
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
                className={`w-full min-h-[44px] rounded-md border px-3 text-sm font-mono text-text-primary placeholder:text-text-muted ${
                  error
                    ? "border-error-ink bg-error-bg"
                    : "border-border bg-bg-surface focus:border-primary"
                }`}
              />
              <span className="block text-xs text-text-muted">
                Runs a 5-step deterministic check (URL, 404/private, rate limit,
                empty/fork-only) before AI review.
              </span>
            </label>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-text-primary">
                Code Snippet or 2-Sentence Explanation
              </span>
              <textarea
                rows={4}
                value={textInput}
                disabled={isVerifying}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste your key function or describe what you built and tested…"
                className={`w-full rounded-md border p-3 text-sm text-text-primary placeholder:text-text-muted ${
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
              className="rounded-md border border-error-border bg-error-bg px-3.5 py-2.5 text-xs text-error-ink flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                {error}
              </span>
              <button
                type="button"
                onClick={() => void runVerification()}
                disabled={isVerifying}
                className="px-2.5 py-1 rounded bg-error-ink text-white font-semibold shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {latestFeedback && (
            <div
              role="status"
              className={`rounded-lg border p-3.5 space-y-2 ${
                latestFeedback.verdict === "VERIFIED"
                  ? "bg-verified-bg border-verified-border text-verified-ink"
                  : "bg-warning-bg border-warning-border text-warning-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold">
                  {latestFeedback.verdict === "VERIFIED" ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  )}
                  {latestFeedback.verdict}
                </span>
                {latestFeedback.precheckStatus && (
                  <span
                    className={`text-[11px] font-mono ${
                      latestFeedback.verdict === "VERIFIED"
                        ? "text-verified-ink"
                        : "text-warning-ink"
                    }`}
                  >
                    {latestFeedback.precheckStatus}
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed">{latestFeedback.feedback}</p>

              {latestFeedback.verdict === "VERIFIED" && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(latestFeedback.radarDelta)
                    .filter(([, v]) => typeof v === "number" && v > 0)
                    .map(([axis, val]) => (
                      <span
                        key={axis}
                        className="px-2 py-0.5 rounded-sm bg-white/80 text-verified-ink text-[11px] font-mono font-semibold tabular-nums"
                      >
                        {axis} +{val}
                      </span>
                    ))}
                </div>
              )}

              {latestFeedback.verdict === "NEEDS_WORK" && proofType === "github" && (
                <button
                  type="button"
                  onClick={() => {
                    setProofType("text");
                    setLatestFeedback(null);
                  }}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2"
                >
                  Switch to Code / Explanation instead
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button
              type="button"
              disabled={isVerifying}
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-md text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle disabled:opacity-50"
            >
              {latestFeedback?.verdict === "VERIFIED" ? "Done" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isVerifying}
              className="min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold bg-accent text-white hover:bg-accent-hover disabled:opacity-50 inline-flex items-center gap-2"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{VERIFY_STEPS[stepIdx]}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {latestFeedback?.verdict === "NEEDS_WORK"
                      ? "Try Again"
                      : "Verify Proof"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
