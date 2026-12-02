"use client";

import {
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  ShieldCheck,
  Trophy,
  Compass,
  RefreshCw,
} from "lucide-react";
import { DiffBadge } from "@/components/DiffBadge";
import type {
  MatchedOpportunity,
  ProjectMilestone,
  SkillTask,
} from "@/lib/types";

interface SkillCardProps {
  task: SkillTask;
  isBusy: boolean;
  onVerify: () => void;
}

export function SkillSprintCard({ task, isBusy, onVerify }: SkillCardProps) {
  const isVerified = task.status === "verified";
  return (
    <article
      className={`rounded-xl border bg-bg-surface p-5 space-y-3 transition-colors ${
        isVerified
          ? "border-l-[3px] border-l-verified-ink border-border"
          : task.diffTag
            ? "border-l-[3px] border-l-primary border-border"
            : "border-border"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-primary">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Block 3 · Skill Sprint
          </span>
          <DiffBadge tag={task.diffTag} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-text-muted tabular-nums">
            ~{task.estHours} hrs
          </span>
          {isVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-verified-bg border border-verified-border text-verified-ink text-[11px] font-mono font-semibold">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              VERIFIED
            </span>
          )}
        </div>
      </div>

      <h3
        className={`text-lg font-semibold text-text-primary ${
          task.diffTag === "DROPPED" ? "line-through opacity-65" : ""
        }`}
      >
        {task.title}
      </h3>
      <p className="text-sm text-text-secondary leading-relaxed">{task.why}</p>

      {task.diffReason && (
        <p className="text-xs rounded-md bg-bg-subtle px-3 py-2 text-text-secondary border border-border">
          <strong className="font-mono text-[11px] uppercase tracking-wider text-text-primary">
            Agent Rationale:
          </strong>{" "}
          {task.diffReason}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <a
          href={task.resourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <span>Open Learning Resource</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>

        <button
          type="button"
          disabled={isBusy}
          onClick={onVerify}
          className="min-h-[40px] px-3.5 py-2 rounded-md text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle hover:border-border-strong transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-accent" aria-hidden="true" />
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
      className={`rounded-xl border bg-bg-surface p-5 space-y-3 transition-colors ${
        isVerified
          ? "border-l-[3px] border-l-verified-ink border-border"
          : milestone.diffTag
            ? "border-l-[3px] border-l-accent border-border"
            : "border-border"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-accent">
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            Block 4 · Project Milestone
          </span>
          <DiffBadge tag={milestone.diffTag} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-text-muted tabular-nums">
            ~{milestone.estHours} hrs
          </span>
          {isVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-verified-bg border border-verified-border text-verified-ink text-[11px] font-mono font-semibold">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              VERIFIED
            </span>
          )}
        </div>
      </div>

      <h3 className="text-lg font-semibold text-text-primary">
        {milestone.title}
      </h3>
      <p className="text-sm text-text-secondary">{milestone.deliverable}</p>

      <ol className="list-decimal list-inside space-y-1.5 text-sm text-text-secondary bg-bg-subtle/60 rounded-lg p-3.5 border border-border">
        {milestone.steps.map((step, idx) => (
          <li key={idx} className="leading-snug">
            {step}
          </li>
        ))}
      </ol>

      {milestone.diffReason && (
        <p className="text-xs rounded-md bg-bg-subtle px-3 py-2 text-text-secondary border border-border">
          <strong className="font-mono text-[11px] uppercase tracking-wider text-text-primary">
            Agent Rationale:
          </strong>{" "}
          {milestone.diffReason}
        </p>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          disabled={isBusy}
          onClick={onVerify}
          className="min-h-[44px] px-4 py-2 rounded-md text-sm font-semibold bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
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
  showRealignButton?: boolean;
  onOpenScout: () => void;
  onRealignProject?: () => void;
}

export function OpportunityCard({
  opportunity,
  isBusy,
  showRealignButton,
  onOpenScout,
  onRealignProject,
}: OpportunityCardProps) {
  return (
    <article className="rounded-xl border border-border bg-bg-surface p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-primary">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            Block 5 · Matched Opportunity
          </span>
          <DiffBadge tag={opportunity.diffTag} />
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-primary-soft text-primary-soft-ink text-xs font-mono font-semibold tabular-nums">
            {opportunity.readinessPct}% fit
          </span>
          <span className="text-xs font-mono text-text-muted">
            {opportunity.platform} · {opportunity.deadline}
          </span>
        </div>
      </div>

      <h3 className="text-lg font-semibold text-text-primary">
        {opportunity.title}
      </h3>
      <p className="text-sm text-text-secondary">{opportunity.fitReason}</p>

      {opportunity.diffReason && (
        <p className="text-xs rounded-md bg-bg-subtle px-3 py-2 text-text-secondary border border-border">
          <strong className="font-mono text-[11px] uppercase tracking-wider text-text-primary">
            Agent Rationale:
          </strong>{" "}
          {opportunity.diffReason}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <a
          href={opportunity.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <span>View on {opportunity.platform}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>

        <div className="flex flex-wrap items-center gap-2">
          {showRealignButton && onRealignProject && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onRealignProject}
              className="min-h-[40px] px-3.5 py-2 rounded-md text-sm font-medium bg-primary text-white hover:bg-primary-hover transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Re-align Project
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={onOpenScout}
            className="min-h-[40px] px-3.5 py-2 rounded-md text-sm font-medium border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle hover:border-border-strong transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-primary" aria-hidden="true" />
            Scout Hackathons
          </button>
        </div>
      </div>
    </article>
  );
}
