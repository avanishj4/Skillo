"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Github,
  Loader2,
  ShieldCheck,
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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
        setError(data.error || "Verification request failed.");
        setIsVerifying(false);
        return;
      }

      const log: VerificationLog = {
        id: `verify-${Date.now()}`,
        weekNumber: sprint.weekNumber,
        milestoneType,
        proofType,
        proofInput: currentInput.trim(),
        verdict: data.verdict,
        feedback: data.feedback,
        radarDelta: data.radarDelta || {},
        verifiedAt: new Date().toISOString(),
      };

      setLatestFeedback({
        verdict: data.verdict,
        feedback: data.feedback,
        radarDelta: data.radarDelta || {},
        precheckStatus: data.precheckStatus,
      });

      onResult(log);
    } catch {
      setError("Network error during verification. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verifier-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-accent font-semibold">
              Proof-of-Work Verifier
            </p>
            <h2
              id="verifier-title"
              className="text-lg font-semibold text-text-primary mt-0.5"
            >
              {milestoneTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            aria-label="Close verifier"
            className="w-9 h-9 rounded-md border border-border flex items-center justify-center text-text-secondary hover:bg-bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-bg-subtle border border-border">
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => {
                setProofType("github");
                setError(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                proofType === "github"
                  ? "bg-bg-surface text-text-primary border border-border"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              <Github className="w-3.5 h-3.5" aria-hidden="true" />
              GitHub Repo URL
            </button>
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => {
                setProofType("text");
                setError(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                proofType === "text"
                  ? "bg-bg-surface text-text-primary border border-border"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Code / Explanation
            </button>
          </div>

          {proofType === "github" ? (
            <div className="space-y-1.5">
              <label
                htmlFor="proof-github-url"
                className="block text-sm font-medium text-text-primary"
              >
                Public GitHub Repository URL
              </label>
              <input
                id="proof-github-url"
                type="url"
                value={githubInput}
                disabled={isVerifying}
                onChange={(e) => setGithubInput(e.target.value)}
                placeholder="https://github.com/username/project-repo"
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-border bg-bg-surface text-sm font-mono text-text-primary focus:outline-none focus:border-primary"
              />
              <p className="text-xs text-text-muted">
                Runs 5-step deterministic check (URL, visibility, rate-limit,
                empty/fork check) before AI criteria evaluation.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="proof-text-input"
                className="block text-sm font-medium text-text-primary"
              >
                Code Snippet or 2-Sentence Explanation
              </label>
              <textarea
                id="proof-text-input"
                rows={5}
                value={textInput}
                disabled={isVerifying}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Paste your key function/script or explain what you built and tested..."
                className="w-full p-3 rounded-md border border-border bg-bg-surface text-sm text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-error-border bg-error-bg px-3.5 py-2.5 text-sm text-error-ink"
            >
              {error}
            </div>
          )}

          {latestFeedback && (
            <div
              className={`rounded-lg border p-4 space-y-2 ${
                latestFeedback.verdict === "VERIFIED"
                  ? "bg-verified-bg border-verified-border text-verified-ink"
                  : "bg-warning-bg border-warning-border text-warning-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider">
                  {latestFeedback.verdict === "VERIFIED" ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  )}
                  {latestFeedback.verdict}
                </span>
                {latestFeedback.verdict === "VERIFIED" && (
                  <span className="text-xs font-mono font-semibold">
                    Week {sprint.weekNumber + 1} Unlocked
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed">
                {latestFeedback.feedback}
              </p>

              {(latestFeedback.precheckStatus === "NOT_FOUND" ||
                latestFeedback.precheckStatus === "RATE_LIMITED") &&
                proofType === "github" && (
                  <button
                    type="button"
                    onClick={() => setProofType("text")}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Switch to Code / Explanation mode →
                  </button>
                )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button
              type="button"
              disabled={isVerifying}
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-md text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle cursor-pointer"
            >
              {latestFeedback?.verdict === "VERIFIED" ? "Done" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isVerifying}
              className="min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Verifying proof…</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {latestFeedback?.verdict === "NEEDS_WORK"
                      ? "Try Again"
                      : "Run Verification"}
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
