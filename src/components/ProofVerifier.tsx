"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Github,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AppModal } from "@/components/ui/modal";
import { handleTabListKeyDown } from "@/lib/utils";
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
  onAddProjectToPortfolio?: (prefill: {
    title: string;
    summary: string;
    sourceWeekNumber?: number;
  }) => void;
}

const VERIFY_STEPS = ["Checking your link…", "Reviewing your work…"];

export function ProofVerifier({
  profile,
  sprint,
  milestoneType,
  onClose,
  onResult,
  onAddProjectToPortfolio,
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
    if (isVerifying) return;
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

  const footer =
    latestFeedback?.verdict === "VERIFIED" ? (
      <>
        {milestoneType === "project" && onAddProjectToPortfolio && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddProjectToPortfolio({
                title: sprint.projectMilestone.title,
                summary: sprint.projectMilestone.deliverable,
                sourceWeekNumber: sprint.weekNumber,
              });
            }}
            className="min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-periwinkle-soft text-text-primary hover:bg-periwinkle"
          >
            Add to portfolio
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex-1 min-h-[48px] px-6 py-2.5 rounded-xl text-base font-semibold bg-deep-green text-white hover:opacity-95"
        >
          Done
        </button>
      </>
    ) : (
      <button
        type="submit"
        form="proof-verifier-form"
        disabled={isVerifying}
        className="btn-primary-hover w-full min-h-[48px] px-6 py-2.5 rounded-xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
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
    );

  return (
    <AppModal
      title={milestoneTitle}
      headerTone="periwinkle-soft"
      size="md"
      closeDisabled={isVerifying}
      onClose={onClose}
      headerMeta={
        <Badge tone="teal-soft" size="sm">
          Show your work
        </Badge>
      }
      footer={footer}
    >
      <form
        id="proof-verifier-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex rounded-xl bg-slate-soft p-1"
            role="tablist"
            aria-label="How to show your work"
          >
            <button
              type="button"
              role="tab"
              aria-selected={proofType === "github"}
              tabIndex={proofType === "github" ? 0 : -1}
              disabled={isVerifying}
              onClick={() => {
                setProofType("github");
                setError(null);
                setLatestFeedback(null);
              }}
              onKeyDown={(e) =>
                handleTabListKeyDown(
                  e,
                  ["github", "text"] as const,
                  proofType,
                  (next) => {
                    setProofType(next);
                    setError(null);
                    setLatestFeedback(null);
                  }
                )
              }
              className={`min-h-[44px] px-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 ${
                proofType === "github"
                  ? "bg-bg-surface text-text-primary"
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
              tabIndex={proofType === "text" ? 0 : -1}
              disabled={isVerifying}
              onClick={() => {
                setProofType("text");
                setError(null);
                setLatestFeedback(null);
              }}
              onKeyDown={(e) =>
                handleTabListKeyDown(
                  e,
                  ["github", "text"] as const,
                  proofType,
                  (next) => {
                    setProofType(next);
                    setError(null);
                    setLatestFeedback(null);
                  }
                )
              }
              className={`min-h-[44px] px-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 ${
                proofType === "text"
                  ? "bg-bg-surface text-text-primary"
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
            className="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-teal hover:bg-teal-soft"
          >
            Try an example
          </button>
        </div>

        {proofType === "github" ? (
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-text-primary">
              Paste your public GitHub link
            </span>
            <input
              type="url"
              maxLength={300}
              value={githubInput}
              disabled={isVerifying}
              onChange={(e) => {
                setGithubInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://github.com/username/repo-name"
              className={`w-full min-h-[48px] rounded-xl px-4 text-base text-text-primary placeholder:text-text-muted ${
                error
                  ? "bg-urgent-bg text-urgent-ink"
                  : "bg-slate-soft focus:bg-periwinkle-soft"
              }`}
            />
          </label>
        ) : (
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-text-primary">
              Paste code or write 2 lines on what you built
            </span>
            <textarea
              rows={4}
              maxLength={4000}
              value={textInput}
              disabled={isVerifying}
              onChange={(e) => {
                setTextInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write 2–3 sentences or paste your code snippet..."
              className={`w-full rounded-xl p-4 text-base text-text-primary placeholder:text-text-muted ${
                error
                  ? "bg-urgent-bg text-urgent-ink"
                  : "bg-slate-soft focus:bg-periwinkle-soft"
              }`}
            />
          </label>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-urgent-bg p-4 flex items-start gap-2.5 text-sm font-medium text-urgent-ink"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {latestFeedback && (
          <div
            role="status"
            className={`rounded-xl p-4 space-y-2 verify-pop ${
              latestFeedback.verdict === "VERIFIED"
                ? "bg-deep-green-soft text-text-primary"
                : "bg-warning-bg text-warning-ink"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-base">
              {latestFeedback.verdict === "VERIFIED" ? (
                <>
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-deep-green" strokeWidth={2} aria-hidden="true" />
                  <span>Work verified. This counts toward your progress.</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Needs one small fix</span>
                </>
              )}
            </div>
            <p className="text-sm leading-relaxed">{latestFeedback.feedback}</p>
          </div>
        )}
      </form>
    </AppModal>
  );
}
