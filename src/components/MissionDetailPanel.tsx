"use client";

import { useEffect, useRef, useState } from "react";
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
import { ModalPortal } from "@/components/ModalPortal";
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
type DetailSubTab = "overview" | "guide" | "checklist" | "resources";

const DETAIL_TABS: Array<{ id: DetailSubTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "guide", label: "Step-by-step" },
  { id: "checklist", label: "Checklist" },
  { id: "resources", label: "Resources" },
];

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
  if (items.length === 0) {
    return (
      <p className="text-[17px] text-text-secondary">
        No checklist items for this task yet.
      </p>
    );
  }
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            onClick={() => onToggle(item.id)}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-border bg-bg-subtle/40 hover:bg-bg-subtle text-left flex items-center gap-3 transition-colors duration-[var(--duration-fast)]"
          >
            <span
              aria-hidden="true"
              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-[var(--duration-fast)] ${
                item.done
                  ? "bg-primary border-primary text-white"
                  : "border-border-strong bg-bg-surface"
              }`}
            >
              {item.done && <Check className="w-3.5 h-3.5 check-pop" strokeWidth={2.5} />}
            </span>
            <span
              className={`text-[16px] leading-snug flex-1 ${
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

function buildPlainLanguageGuide(
  kind: MissionKind,
  sprint: WeeklySprint
): Array<{ stepTitle: string; detail: string }> {
  if (kind === "learn") {
    return [
      {
        stepTitle: "1. Read the core idea first (20 minutes)",
        detail: `Open the starter guide in the Resources tab for "${sprint.skillTask.title}". Do not try to memorize everything — just write down 3 short notes in your own words.`,
      },
      {
        stepTitle: "2. Run 2 tiny examples on your laptop",
        detail:
          "Open your editor or terminal and type out two small examples by hand. Typing it yourself (instead of copy-pasting) helps you spot syntax errors early.",
      },
      {
        stepTitle: "3. Test yourself with Quick Practice",
        detail:
          "Use the 5-minute Quick Practice button on the main screen to answer 4 short questions. If you miss one, read the explanation and try again.",
      },
      {
        stepTitle: "4. Share what you learned",
        detail:
          sprint.skillTask.doneWhen ||
          "Write a 2-sentence summary of what clicked and submit it via Show your work.",
      },
    ];
  }

  if (kind === "project") {
    const rawSteps = sprint.projectMilestone.steps ?? [];
    if (rawSteps.length > 0) {
      return rawSteps.map((step, idx) => ({
        stepTitle: `Step ${idx + 1}`,
        detail: step,
      }));
    }
    return [
      {
        stepTitle: "1. Create a public GitHub repo",
        detail:
          "Start a clean repository with a 4-line README explaining what your mini-project does and how to run it.",
      },
      {
        stepTitle: "2. Build one working feature first",
        detail: `Focus on the core deliverable: ${sprint.projectMilestone.deliverable}`,
      },
      {
        stepTitle: "3. Test with 2 sample inputs and push",
        detail:
          "Run your code on two realistic examples, fix any edge-case crash, and push your commits to GitHub.",
      },
    ];
  }

  return [
    {
      stepTitle: "1. Read the rules and deadline",
      detail: `Check ${sprint.matchedOpportunity.platform} for submission format, team size (${sprint.matchedOpportunity.teamSize ?? "1–3"}), and exact cutoff date.`,
    },
    {
      stepTitle: "2. Pick one small, realistic idea",
      detail:
        sprint.matchedOpportunity.whatToPrepare ||
        "Choose a 1-feature idea you can build and demo cleanly in a weekend.",
    },
    {
      stepTitle: "3. Line up 1–2 teammates early",
      detail:
        "Use the Find teammates button below to copy a ready-to-send pitch for classmates or Discord.",
    },
  ];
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
  const [subTab, setSubTab] = useState<DetailSubTab>("overview");
  const subTabIndex = Math.max(
    0,
    DETAIL_TABS.findIndex((t) => t.id === subTab)
  );

  useEffect(() => {
    setSubTab("overview");
  }, [kind]);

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
  const guideSteps = buildPlainLanguageGuide(kind, sprint);

  const theme =
    kind === "learn"
      ? {
          label: "Learn",
          title: sprint.skillTask.title,
          status: getStatusText(skillVerified, learnChecklist),
          titleInk: "text-[var(--tint-learn-title)]",
          bodyInk: "text-[var(--tint-learn-body)]",
          chipStyle: "bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)]",
        }
      : kind === "project"
      ? {
          label: "Project",
          title: sprint.projectMilestone.title,
          status: getStatusText(projectVerified, projChecklist),
          titleInk: "text-[var(--tint-project-title)]",
          bodyInk: "text-[var(--tint-project-body)]",
          chipStyle: "bg-[var(--tint-project-chip-bg)] text-[var(--tint-project-chip-ink)]",
        }
      : {
          label: "Opportunity",
          title: sprint.matchedOpportunity.title,
          status: getStatusText(hackDone, hackChecklist),
          titleInk: "text-[var(--tint-hack-title)]",
          bodyInk: "text-[var(--tint-hack-body)]",
          chipStyle: "bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)]",
        };

  return (
    <div className="rounded-2xl border border-border bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col max-h-[88vh]">
      {/* Clean Header */}
      <div className="px-6 py-5 border-b border-border bg-bg-surface flex items-start justify-between gap-4 shrink-0">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-lg text-sm font-semibold ${theme.chipStyle}`}>
              {theme.label}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg text-sm font-medium bg-bg-subtle text-text-secondary">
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

      {/* Sub-tabs with sliding underline */}
      <div className="border-b border-border bg-bg-surface px-4 sm:px-6 shrink-0">
        <div role="tablist" aria-label="Task details sections" className="relative grid grid-cols-4">
          {DETAIL_TABS.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[44px] px-2 text-sm text-center transition-colors duration-[var(--duration-tab)] ${
                  active
                    ? "text-primary font-semibold"
                    : "text-text-muted font-medium hover:text-text-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <div
            aria-hidden="true"
            className="nav-pill-track pointer-events-none absolute bottom-0 left-0 w-1/4 px-2"
            style={{ transform: `translateX(${subTabIndex * 100}%)` }}
          >
            <div className="h-[2px] w-full bg-primary rounded-full" />
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div key={subTab} className="p-6 space-y-5 overflow-y-auto flex-1 tab-enter">
        {subTab === "overview" && kind === "learn" && (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  Why this fits you
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-0.5 rounded-lg text-sm font-medium bg-[var(--tint-learn-chip-bg)] text-[var(--tint-learn-chip-ink)] tabular-nums">
                    ~{sprint.skillTask.estHours} hrs
                  </span>
                  <DiffBadge tag={sprint.skillTask.diffTag} />
                </div>
              </div>
              <p className="text-[17px] text-text-secondary leading-relaxed">
                {formatWhyForYou(sprint.skillTask.why, profile, "learn")}
              </p>
            </div>

            {sprint.skillTask.objectives && sprint.skillTask.objectives.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-border">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  What you&apos;ll learn
                </h3>
                <ul className="space-y-2 text-[17px] text-text-secondary list-disc pl-5 leading-relaxed">
                  {sprint.skillTask.objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {subTab === "overview" && kind === "project" && (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  What you&apos;ll build
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-0.5 rounded-lg text-sm font-medium bg-[var(--tint-project-chip-bg)] text-[var(--tint-project-chip-ink)] tabular-nums">
                    ~{sprint.projectMilestone.estHours} hrs
                  </span>
                  <DiffBadge tag={sprint.projectMilestone.diffTag} />
                </div>
              </div>
              <p className="text-[17px] text-text-secondary leading-relaxed">
                {sprint.projectMilestone.deliverable}
              </p>
            </div>

            {sprint.projectMilestone.acceptanceCriteria &&
              sprint.projectMilestone.acceptanceCriteria.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-border">
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Done looks like
                  </h3>
                  <ul className="space-y-2 text-[17px] text-text-secondary list-disc pl-5 leading-relaxed">
                    {sprint.projectMilestone.acceptanceCriteria.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
          </div>
        )}

        {subTab === "overview" && kind === "hackathon" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg text-sm font-medium bg-[var(--tint-hack-chip-bg)] text-[var(--tint-hack-chip-ink)]">
                {sprint.matchedOpportunity.platform}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium border ${
                  hackathonUrgent
                    ? "bg-[var(--tint-urgent-bg)] border-[var(--tint-urgent-border)] text-[var(--tint-urgent-ink)]"
                    : "bg-bg-subtle border-border text-text-secondary"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                {formatDeadlineLabel(sprint.matchedOpportunity.deadline)}
              </span>
              <span className="px-3 py-1 rounded-lg text-sm font-medium bg-bg-subtle text-text-secondary">
                {hackathonFit.label}
              </span>
            </div>

            <p className="text-[17px] text-text-secondary leading-relaxed">
              {formatWhyForYou(sprint.matchedOpportunity.fitReason, profile, "hackathon")}
            </p>

            {sprint.matchedOpportunity.whoFor && (
              <div className="space-y-1.5 pt-4 border-t border-border">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  Who it&apos;s for
                </h3>
                <p className="text-[17px] text-text-secondary">
                  {sprint.matchedOpportunity.whoFor}
                </p>
              </div>
            )}
          </div>
        )}

        {subTab === "guide" && (
          <div className="space-y-4">
            <p className="text-[17px] text-text-secondary">
              Follow these steps in order. Keep each step small and concrete.
            </p>
            <ol className="space-y-3">
              {guideSteps.map((step, i) => (
                <li
                  key={step.stepTitle}
                  className="rounded-xl border border-border bg-bg-subtle/40 p-4 space-y-1"
                >
                  <p className="text-[16px] font-semibold text-text-primary">
                    {step.stepTitle.startsWith(`${i + 1}.`) || step.stepTitle.startsWith("Step ")
                      ? step.stepTitle
                      : `${i + 1}. ${step.stepTitle}`}
                  </p>
                  <p className="text-[16px] text-text-secondary leading-relaxed">
                    {step.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}

        {subTab === "checklist" && (
          <div className="space-y-3">
            {kind === "learn" && (
              <DetailChecklist
                items={learnChecklist}
                onToggle={(id) => onToggleChecklist?.("skill", id)}
              />
            )}
            {kind === "project" && (
              <DetailChecklist
                items={projChecklist}
                onToggle={(id) => onToggleChecklist?.("project", id)}
              />
            )}
            {kind === "hackathon" && (
              <DetailChecklist
                items={hackChecklist}
                onToggle={(id) => onToggleChecklist?.("hackathon", id)}
              />
            )}
          </div>
        )}

        {subTab === "resources" && (
          <div className="space-y-5">
            {kind === "learn" && (
              <>
                <div className="space-y-2.5">
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    Starter guides
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {learnResources.map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-border bg-bg-surface text-sm font-semibold text-primary hover:bg-primary-soft inline-flex items-center gap-1.5"
                      >
                        <span>{res.label}</span>
                        <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
                {sprint.skillTask.doneWhen && (
                  <div className="space-y-1.5 pt-4 border-t border-border">
                    <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                      How you know you&apos;re done
                    </h3>
                    <p className="text-[17px] text-text-secondary">
                      {sprint.skillTask.doneWhen}
                    </p>
                  </div>
                )}
              </>
            )}

            {kind === "project" && (
              <>
                {sprint.projectMilestone.stretchGoal && (
                  <div className="space-y-1.5">
                    <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                      Optional stretch goal
                    </h3>
                    <p className="text-[17px] text-text-secondary">
                      {sprint.projectMilestone.stretchGoal}
                    </p>
                  </div>
                )}
                {sprint.projectMilestone.doneWhen && (
                  <div className="space-y-1.5 pt-4 border-t border-border">
                    <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                      How you know you&apos;re done
                    </h3>
                    <p className="text-[17px] text-text-secondary">
                      {sprint.projectMilestone.doneWhen}
                    </p>
                  </div>
                )}
              </>
            )}

            {kind === "hackathon" && (
              <div className="space-y-3">
                <a
                  href={sprint.matchedOpportunity.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-border bg-bg-surface text-sm font-semibold text-primary hover:bg-primary-soft inline-flex items-center gap-1.5"
                >
                  <span>Open event page</span>
                  <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </a>
                {sprint.matchedOpportunity.whatToPrepare && (
                  <p className="text-[17px] text-text-secondary">
                    {sprint.matchedOpportunity.whatToPrepare}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-4 border-t border-border bg-bg-surface flex flex-wrap items-center gap-3 shrink-0">
        {kind === "learn" && (
          <>
            <button
              type="button"
              onClick={onOpenPhonePractice}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center gap-2"
            >
              <Smartphone className="w-4 h-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>Quick practice</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenVerify("skill")}
              className={`btn-primary-hover flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-[16px] font-semibold inline-flex items-center justify-center ${
                skillVerified
                  ? "bg-verified-bg text-verified-ink border border-verified-border"
                  : "bg-primary text-white hover:bg-primary-hover"
              }`}
            >
              {skillVerified ? "Verified" : "Show your work"}
            </button>
          </>
        )}

        {kind === "project" && (
          <>
            {hasVerifiedMilestone && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onStartNextWeek}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center gap-2"
              >
                {isBusy && <Loader2 className="w-4 h-4 spinner-fast" aria-hidden="true" />}
                <span>Start Week {sprint.weekNumber + 1}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenVerify("project")}
              className={`btn-primary-hover flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-[16px] font-semibold inline-flex items-center justify-center ${
                projectVerified
                  ? "bg-verified-bg text-verified-ink border border-verified-border"
                  : "bg-primary text-white hover:bg-primary-hover"
              }`}
            >
              {projectVerified ? "Verified" : "Show your work"}
            </button>
          </>
        )}

        {kind === "hackathon" && (
          <>
            <button
              type="button"
              onClick={onOpenTeammatePitch}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-bg-surface text-text-primary hover:bg-bg-subtle inline-flex items-center gap-2"
            >
              <Users className="w-4 h-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>Find teammates</span>
            </button>
            <button
              type="button"
              onClick={onBrowseHackathons}
              className="btn-primary-hover flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-[16px] font-semibold bg-primary text-white hover:bg-primary-hover inline-flex items-center justify-center"
            >
              Browse opportunities
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function MissionDetailModal(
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
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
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
        <div className="modal-enter w-full sm:max-w-2xl">
          <MissionDetailPanel {...props} closeButtonRef={closeButtonRef} />
        </div>
      </div>
    </ModalPortal>
  );
}
