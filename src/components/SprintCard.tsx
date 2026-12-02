"use client";

import {
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { DiffBadge } from "@/components/DiffBadge";
import type {
  DiffTag,
  MatchedOpportunity,
  ProjectMilestone,
  SkillTask,
} from "@/lib/types";

function getCardAccentBorder(isVerified: boolean, diffTag?: DiffTag): string {
  if (isVerified) return "border-verified-border bg-verified-bg/15";
  switch (diffTag) {
    case "DROPPED":
      return "border-diff-dropped-border bg-diff-dropped-bg/15 opacity-75";
    case "SCOPED_DOWN":
      return "border-diff-scoped-border bg-diff-scoped-bg/15";
    case "SWAPPED":
      return "border-diff-swapped-border bg-diff-swapped-bg/15";
    case "UPDATED":
      return "border-diff-updated-border bg-diff-updated-bg/15";
    case "ADDED":
      return "border-diff-added-border bg-diff-added-bg/15";
    case "KEPT":
      return "border-diff-kept-border";
    default:
      return "border-border";
  }
}

interface SkillCardProps {
  task: SkillTask;
  isBusy: boolean;
  onVerify: () => void;
}

export function SkillSprintCard({ task, isBusy, onVerify }: SkillCardProps) {
  const isVerified = task.status === "verified";
  return (
    <article
      className={`rounded-xl border bg-bg-surface p-5 space-y-3.5 transition-colors ${getCardAccentBorder(
        isVerified,
        task.diffTag
      )}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Skill Sprint
          </span>
          <DiffBadge tag={task.diffTag} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-text-muted tabular-nums">
            ~{task.estHours} hrs
          </span>
          {isVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-verified-bg border border-verified-border text-verified-ink text-[11px] font-mono font-semibold">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              VERIFIED
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <h3
          className={`text-lg font-semibold text-text-primary leading-snug ${
            task.diffTag === "DROPPED" ? "line-through" : ""
          }`}
        >
          {task.title}
        </h3>
        <p className="text-[15px] text-text-secondary leading-[1.55] max-w-[75ch]">
          {task.why}
        </p>
      </div>

      {task.diffReason && (
        <div className="rounded-md bg-bg-subtle px-3.5 py-2.5 text-xs text-text-secondary border border-border">
          <span className="font-semibold text-text-primary">Agent Rationale: </span>
          {task.diffReason}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
        <a
          href={task.resourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover underline underline-offset-2"
        >
          Open learning resource
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>

        <button
          type="button"
          disabled={isBusy}
          onClick={onVerify}
          className={`min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 ${
            isVerified
              ? "border border-verified-border bg-verified-bg text-verified-ink hover:opacity-90"
              : "bg-accent text-white hover:bg-accent-hover"
          }`}
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          {isVerified ? "Re-verify Skill" : "Verify Milestone"}
        </button>
      </div>
    </article>
  );
}

interface ProjectCardProps {
  milestone: ProjectMilestone;
  isBusy: boolean;
  onVerify: () => void;
}

export function ProjectMilestoneCard({
  milestone,
  isBusy,
  onVerify,
}: ProjectCardProps) {
  const isVerified = milestone.status === "verified";
  return (
    <article
      className={`rounded-xl border bg-bg-surface p-5 space-y-3.5 transition-colors ${getCardAccentBorder(
        isVerified,
        milestone.diffTag
      )}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Code2 className="w-4 h-4" aria-hidden="true" />
            Project Milestone
          </span>
          <DiffBadge tag={milestone.diffTag} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-text-muted tabular-nums">
            ~{milestone.estHours} hrs
          </span>
          {isVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-verified-bg border border-verified-border text-verified-ink text-[11px] font-mono font-semibold">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              VERIFIED
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <h3
          className={`text-lg font-semibold text-text-primary leading-snug ${
            milestone.diffTag === "DROPPED" ? "line-through" : ""
          }`}
        >
          {milestone.title}
        </h3>
        <p className="text-[15px] text-text-secondary leading-[1.55] max-w-[75ch]">
          {milestone.deliverable}
        </p>
      </div>

      <ol className="space-y-2 rounded-lg border border-border bg-bg-subtle/60 p-3.5">
        {milestone.steps.map((step, idx) => (
          <li
            key={`${idx}-${step.slice(0, 18)}`}
            className="flex items-start gap-2.5 text-sm text-text-secondary leading-snug"
          >
            <span className="font-mono text-xs font-semibold text-primary mt-0.5 tabular-nums shrink-0">
              {idx + 1}.
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      {milestone.diffReason && (
        <div className="rounded-md bg-bg-subtle px-3.5 py-2.5 text-xs text-text-secondary border border-border">
          <span className="font-semibold text-text-primary">Agent Rationale: </span>
          {milestone.diffReason}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
        <button
          type="button"
          disabled={isBusy}
          onClick={onVerify}
          className={`min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 ${
            isVerified
              ? "border border-verified-border bg-verified-bg text-verified-ink hover:opacity-90"
              : "bg-accent text-white hover:bg-accent-hover"
          }`}
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          {isVerified ? "Re-verify Project" : "Verify Milestone"}
        </button>
      </div>
    </article>
  );
}

interface OpportunityCardProps {
  opportunity: MatchedOpportunity;
  isBusy: boolean;
  pinnedNeedsRealign: boolean;
  onOpenScout: () => void;
  onRealignProject: () => void;
}

export function OpportunityCard({
  opportunity,
  isBusy,
  pinnedNeedsRealign,
  onOpenScout,
  onRealignProject,
}: OpportunityCardProps) {
  return (
    <article
      className={`rounded-xl border bg-bg-surface p-5 space-y-3.5 transition-colors ${getCardAccentBorder(
        false,
        opportunity.diffTag
      )}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Trophy className="w-4 h-4" aria-hidden="true" />
            Matched Opportunity
          </span>
          <DiffBadge tag={opportunity.diffTag} />
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-primary-soft text-primary-soft-ink tabular-nums">
            {opportunity.readinessPct}% fit
          </span>
          <span className="text-xs font-mono text-text-muted">
            {opportunity.platform} · {opportunity.deadline}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <h3
          className={`text-lg font-semibold text-text-primary leading-snug ${
            opportunity.diffTag === "DROPPED" ? "line-through" : ""
          }`}
        >
          {opportunity.title}
        </h3>
        <p className="text-[15px] text-text-secondary leading-[1.55] max-w-[75ch]">
          {opportunity.fitReason}
        </p>
      </div>

      {opportunity.diffReason && (
        <div className="rounded-md bg-bg-subtle px-3.5 py-2.5 text-xs text-text-secondary border border-border">
          <span className="font-semibold text-text-primary">Agent Rationale: </span>
          {opportunity.diffReason}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
        <a
          href={opportunity.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover underline underline-offset-2"
        >
          View hackathon details
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>

        <div className="flex flex-wrap items-center gap-2">
          {pinnedNeedsRealign && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onRealignProject}
              className="min-h-[44px] px-3.5 py-2 rounded-md text-sm font-semibold bg-primary text-white hover:bg-primary-hover disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Re-align Project
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={onOpenScout}
            className="min-h-[44px] px-3.5 py-2 rounded-md text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle hover:border-border-strong disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Compass className="w-4 h-4 text-primary" aria-hidden="true" />
            Scout Hackathons
          </button>
        </div>
      </div>
    </article>
  );
}
