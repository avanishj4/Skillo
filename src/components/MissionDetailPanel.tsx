"use client";

import { useEffect, useRef } from "react";
import {
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  Smartphone,
  Users,
  X,
} from "lucide-react";
import { DiffBadge } from "@/components/DiffBadge";
import {
  computeHackathonFit,
  formatDeadlineLabel,
  formatWhyForYou,
  isUrgentDeadline,
} from "@/lib/copy";
import type {
  PlanChecklistItem,
  StudentProfile,
  WeeklySprint,
} from "@/lib/types";

export type MissionKind = "learn" | "project" | "hackathon";

interface MissionDetailPanelProps {
  kind: MissionKind;
  sprint: WeeklySprint;
  profile: StudentProfile;
  isBusy: boolean;
  hasVerifiedMilestone: boolean;
  learnChecklistDone: boolean;
  projChecklistDone: boolean;
  onClose: () => void;
  onToggleChecklist?: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  onOpenPhonePractice: () => void;
  onOpenVerify: (kind: "skill" | "project") => void;
  onStartNextWeek: () => void;
  onOpenTeammatePitch: () => void;
  onBrowseHackathons: () => void;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

function getStatusText(verified: boolean, items: PlanChecklistItem[]): string {
  if (verified) return "Done";
  if (items.some((c) => c.done)) return "In progress";
  return "To do";
}

function DetailChecklist({
  items,
  onToggle,
}: {
  items: PlanChecklistItem[];
  onToggle: (id: string) => void;
}) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            onClick={() => onToggle(item.id)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-border bg-bg-subtle/40 hover:bg-bg-subtle text-left flex items-center gap-3"
          >
            <span
              aria-hidden="true"
              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                item.done
                  ? "bg-primary border-primary text-white"
                  : "border-border-strong bg-bg-surface"
              }`}
            >
              {item.done && <Check className="w-3.5 h-3.5 check-pop" strokeWidth={2.5} />}
            </span>
            <span
              className={`text-[15px] leading-snug flex-1 ${
                item.done ? "line-through text-text-muted" : "text-text-primary"
              }`}
            >
              {item.text}
            </span>
            {typeof item.estMinutes === "number" && (
              <span className="text-sm text-text-muted tabular-nums shrink-0">
                {item.estMinutes}m
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function MissionDetailPanel({
  kind,
  sprint,
  profile,
  isBusy,
  hasVerifiedMilestone,
  learnChecklistDone,
  projChecklistDone,
  onClose,
  onToggleChecklist,
  onOpenPhonePractice,
  onOpenVerify,
  onStartNextWeek,
  onOpenTeammatePitch,
  onBrowseHackathons,
  closeButtonRef,
}: MissionDetailPanelProps) {
  const learnChecklist = sprint.skillTask.checklist ?? [];
  const projChecklist = sprint.projectMilestone.checklist ?? [];
  const hackChecklist = sprint.matchedOpportunity.checklist ?? [];

  const skillVerified = sprint.skillTask.status === "verified";
  const projectVerified = sprint.projectMilestone.status === "verified";
  const hackDone = hackChecklist.length > 0 && hackChecklist.every((c) => c.done);

  const learnResources =
    sprint.skillTask.resources && sprint.skillTask.resources.length > 0
      ? sprint.skillTask.resources
      : [{ label: "Open free guide", url: sprint.skillTask.resourceUrl }];

  const hackathonFit = computeHackathonFit(sprint.matchedOpportunity, profile);
  const hackathonUrgent = isUrgentDeadline(sprint.matchedOpportunity.deadline);

  const theme =
    kind === "learn"
      ? {
          label: "Learn",
          title: sprint.skillTask.title,
          status: getStatusText(skillVerified, learnChecklist),
          headerBg: "bg-[var(--tint-learn-bg)] border-[var(--tint-learn-border)]",
          titleInk: "text-[var(--tint-learn-title)]",
          bodyInk: "text-[var(--tint-learn-body)]",
          chipStyle: "bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)]",
        }
      : kind === "project"
      ? {
          label: "Project",
          title: sprint.projectMilestone.title,
          status: getStatusText(projectVerified, projChecklist),
          headerBg: "bg-[var(--tint-project-bg)] border-[var(--tint-project-border)]",
          titleInk: "text-[var(--tint-project-title)]",
          bodyInk: "text-[var(--tint-project-body)]",
          chipStyle: "bg-[var(--tint-project-chip-bg)] text-[var(--tint-project-chip-ink)]",
        }
      : {
          label: "Hackathon",
          title: sprint.matchedOpportunity.title,
          status: getStatusText(hackDone, hackChecklist),
          headerBg: "bg-[var(--tint-hack-bg)] border-[var(--tint-hack-border)]",
          titleInk: "text-[var(--tint-hack-title)]",
          bodyInk: "text-[var(--tint-hack-body)]",
          chipStyle: "bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)]",
        };

  return (
    <div className="rounded-[18px] border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col max-h-[92vh] lg:max-h-none">
      {/* Tinted Header */}
      <div className={`px-5 sm:px-6 py-4 sm:py-5 border-b ${theme.headerBg} flex items-start justify-between gap-3 shrink-0`}>
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-sm font-semibold ${theme.bodyInk}`}>
              {theme.label}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-sm font-semibold ${theme.chipStyle}`}>
              {theme.status}
            </span>
          </div>
          <h2 className={`text-xl sm:text-2xl font-bold leading-snug ${theme.titleInk}`}>
            {theme.title}
          </h2>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-border bg-bg-surface flex items-center justify-center text-text-secondary hover:bg-bg-subtle shrink-0"
        >
          <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Separated White Sub-Boxes */}
      <div className="p-4 sm:p-5 space-y-4 bg-bg-canvas/70 overflow-y-auto">
        {kind === "learn" && (
          <>
            {/* Box 1: Why this for you */}
            <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-text-primary">
                  Why this for you
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-0.5 rounded-full text-sm font-medium bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)] tabular-nums">
                    ~{sprint.skillTask.estHours} hrs
                  </span>
                  <DiffBadge tag={sprint.skillTask.diffTag} />
                </div>
              </div>
              <p className="text-[17px] text-text-secondary leading-relaxed">
                {formatWhyForYou(sprint.skillTask.why, profile, "learn")}
              </p>
            </div>

            {/* Box 2: What you'll learn */}
            {sprint.skillTask.objectives && sprint.skillTask.objectives.length > 0 && (
              <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-text-primary">
                  What you&apos;ll learn
                </h3>
                <ul className="space-y-1.5 text-[17px] text-text-secondary list-disc pl-5 leading-relaxed">
                  {sprint.skillTask.objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Box 3: Checklist */}
            {learnChecklist.length > 0 && (
              <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">
                  Checklist
                </h3>
                <DetailChecklist
                  items={learnChecklist}
                  onToggle={(id) => onToggleChecklist?.("skill", id)}
                />
              </div>
            )}

            {/* Box 4: Free resources & Done when */}
            <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold text-text-primary">
                Free resources
              </h3>
              <div className="flex flex-wrap gap-2">
                {learnResources.map((res) => (
                  <a
                    key={res.url}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--tint-learn-border)] bg-[var(--tint-learn-bg)] text-sm font-semibold text-[var(--tint-learn-title)] hover:bg-[var(--tint-learn-chip-bg)] inline-flex items-center gap-1.5"
                  >
                    <span>{res.label}</span>
                    <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                ))}
              </div>
              {sprint.skillTask.doneWhen && (
                <p className="text-sm text-text-secondary pt-1 border-t border-border">
                  <span className="font-semibold text-text-primary">Done when: </span>
                  {sprint.skillTask.doneWhen}
                </p>
              )}
            </div>
          </>
        )}

        {kind === "project" && (
          <>
            {/* Box 1: Outcome */}
            <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-text-primary">
                  Outcome
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-0.5 rounded-full text-sm font-medium bg-[var(--tint-project-chip-bg)] text-[var(--tint-project-chip-ink)] tabular-nums">
                    ~{sprint.projectMilestone.estHours} hrs
                  </span>
                  <DiffBadge tag={sprint.projectMilestone.diffTag} />
                </div>
              </div>
              <p className="text-[17px] text-text-secondary leading-relaxed">
                {sprint.projectMilestone.deliverable}
              </p>
            </div>

            {/* Box 2: What the verifier checks (or steps) */}
            {sprint.projectMilestone.acceptanceCriteria &&
              sprint.projectMilestone.acceptanceCriteria.length > 0 && (
                <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-text-primary">
                    What the verifier checks
                  </h3>
                  <ul className="space-y-1.5 text-[15px] text-text-secondary list-disc pl-5 leading-relaxed">
                    {sprint.projectMilestone.acceptanceCriteria.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

            {/* Box 3: Checklist */}
            {(projChecklist.length > 0 || sprint.projectMilestone.steps.length > 0) && (
              <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">
                  {projChecklist.length > 0 ? "Checklist" : "Steps"}
                </h3>
                {projChecklist.length > 0 ? (
                  <DetailChecklist
                    items={projChecklist}
                    onToggle={(id) => onToggleChecklist?.("project", id)}
                  />
                ) : (
                  <ul className="space-y-1.5 text-[17px] text-text-secondary list-disc pl-5">
                    {sprint.projectMilestone.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Box 4: Stretch goal */}
            {sprint.projectMilestone.stretchGoal && (
              <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-text-primary">
                  Stretch goal
                </h3>
                <p className="text-[15px] text-text-secondary leading-relaxed">
                  {sprint.projectMilestone.stretchGoal}
                </p>
              </div>
            )}
          </>
        )}

        {kind === "hackathon" && (
          <>
            {/* Box 1: Why it fits you */}
            <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-text-primary">
                  Why it fits you
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-sm font-medium border ${
                      hackathonUrgent
                        ? "bg-[var(--tint-urgent-bg)] border-[var(--tint-urgent-border)] text-[var(--tint-urgent-ink)]"
                        : "bg-[var(--tint-hack-chip-bg)] border-[var(--tint-hack-border)] text-[var(--tint-hack-chip-ink)]"
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    {formatDeadlineLabel(sprint.matchedOpportunity.deadline)}
                  </span>
                  <span className="px-3 py-0.5 rounded-full text-sm font-semibold bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)]">
                    {hackathonFit.label}
                  </span>
                </div>
              </div>
              <p className="text-[17px] text-text-secondary leading-relaxed">
                {hackathonFit.reason}
              </p>
            </div>

            {/* Box 2: Who & What to prepare */}
            {(sprint.matchedOpportunity.whoFor || sprint.matchedOpportunity.whatToPrepare) && (
              <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-text-primary">
                  What to prepare
                </h3>
                {sprint.matchedOpportunity.whoFor && (
                  <p className="text-[15px] text-text-secondary leading-relaxed">
                    <span className="font-semibold text-text-primary">For: </span>
                    {sprint.matchedOpportunity.whoFor}
                  </p>
                )}
                {sprint.matchedOpportunity.whatToPrepare && (
                  <p className="text-[15px] text-text-secondary leading-relaxed">
                    <span className="font-semibold text-text-primary">Prep: </span>
                    {sprint.matchedOpportunity.whatToPrepare}
                  </p>
                )}
              </div>
            )}

            {/* Box 3: Prep tasks */}
            {hackChecklist.length > 0 && (
              <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">
                  Prep tasks
                </h3>
                <DetailChecklist
                  items={hackChecklist}
                  onToggle={(id) => onToggleChecklist?.("hackathon", id)}
                />
              </div>
            )}

            {/* Box 4: Platform & external link */}
            <div className="rounded-2xl border border-border bg-bg-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-text-secondary">
                {sprint.matchedOpportunity.platform}
              </span>
              <a
                href={sprint.matchedOpportunity.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--tint-hack-border)] bg-[var(--tint-hack-bg)] text-sm font-semibold text-[var(--tint-hack-title)] hover:bg-[var(--tint-hack-chip-bg)] inline-flex items-center gap-1.5"
              >
                <span>See details</span>
                <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </>
        )}
      </div>

      {/* Action Bar */}
      <div className="p-4 sm:p-5 border-t border-border bg-bg-surface space-y-2.5 shrink-0">
        {kind === "learn" && (
          <>
            <button
              type="button"
              onClick={onOpenPhonePractice}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--tint-learn-border)] bg-[var(--tint-learn-chip-bg)] text-sm font-semibold text-[var(--tint-learn-title)] hover:bg-[var(--tint-learn-hover)] inline-flex items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>5 mins on your phone?</span>
            </button>

            {hasVerifiedMilestone ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={onStartNextWeek}
                className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center gap-2"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-5 h-5 spinner-fast" strokeWidth={1.75} aria-hidden="true" />
                    <span>Making Week {sprint.weekNumber + 1}</span>
                  </>
                ) : (
                  <span>Start Week {sprint.weekNumber + 1}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onOpenVerify("skill")}
                className={`w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold inline-flex items-center justify-center ${
                  learnChecklistDone || learnChecklist.length === 0
                    ? "btn-primary-hover bg-primary text-white hover:bg-primary-hover"
                    : "border border-[var(--tint-learn-border)] bg-bg-surface text-[var(--tint-learn-title)] hover:bg-[var(--tint-learn-chip-bg)]"
                }`}
              >
                Submit what you learned
              </button>
            )}
          </>
        )}

        {kind === "project" && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onOpenVerify("project")}
            className={`w-full min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold inline-flex items-center justify-center ${
              projChecklistDone
                ? "btn-primary-hover bg-primary text-white hover:bg-primary-hover"
                : "border border-[var(--tint-project-border)] bg-bg-surface text-[var(--tint-project-title)] hover:bg-[var(--tint-project-chip-bg)]"
            }`}
          >
            {projectVerified ? "Update your repo" : "Submit your repo"}
          </button>
        )}

        {kind === "hackathon" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenTeammatePitch}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold border border-[var(--tint-hack-border)] bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-title)] hover:bg-[var(--tint-hack-hover)] inline-flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Find a teammate</span>
            </button>
            <button
              type="button"
              onClick={onBrowseHackathons}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold border border-[var(--tint-hack-border)] bg-bg-surface text-[var(--tint-hack-title)] hover:bg-[var(--tint-hack-chip-bg)] inline-flex items-center justify-center"
            >
              Browse hackathons
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function MissionDetailMobileSheet(
  props: Omit<MissionDetailPanelProps, "closeButtonRef">
) {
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

  return (
    <div
      className="fixed inset-0 z-40 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${props.kind} details`}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") props.onClose();
      }}
    >
      <div className="modal-enter w-full sm:max-w-lg">
        <MissionDetailPanel {...props} closeButtonRef={closeButtonRef} />
      </div>
    </div>
  );
}
