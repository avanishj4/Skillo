"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig } from "motion/react";
import {
  AlertCircle,
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Undo2,
  X,
} from "lucide-react";
import hackathonsCache from "@data/hackathons-cache.json";
import internshipsCache from "@data/internships-cache.json";
import {
  DeckDetailModal,
  type DeckDetailData,
} from "@/components/DeckDetailModal";
import { ModalPortal } from "@/components/ModalPortal";
import { TeammatePitchModal } from "@/components/TeammatePitchModal";
import { Badge } from "@/components/ui/badge";
import { Indicator } from "@/components/ui/indicator";
import { useCompass } from "@/components/CompassProvider";
import {
  buildTeammatePitch,
  computeHackathonFit,
  formatDeadlineLabel,
  getDeadlineDays,
  isUrgentDeadline,
} from "@/lib/copy";
import {
  previewAddPrepHours,
  previewSwitchLearningToPrep,
  type SprintPlanPreview,
} from "@/lib/opportunity-actions";
import type {
  MatchedOpportunity,
  OpportunityPrepStatus,
  OpportunityType,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

interface OpportunitiesViewProps {
  profile: StudentProfile;
  sprint: WeeklySprint;
  logs: VerificationLog[];
}

type SortMode = "best-match" | "closing-soon";

export function OpportunitiesView({
  profile,
  sprint,
  logs,
}: OpportunitiesViewProps) {
  const router = useRouter();
  const {
    savedOpportunities,
    customOpportunities,
    setOpportunityStatus,
    removeSavedOpportunity,
    addCustomOpportunity,
    handlePinOpportunity,
    applySprintModification,
    undoLastSprintModification,
    sprintUndoLabel,
  } = useCompass();

  const [section, setSection] = useState<OpportunityType>("hackathon");
  const [sortBy, setSortBy] = useState<SortMode>("best-match");
  const [selectedOpp, setSelectedOpp] = useState<MatchedOpportunity | null>(
    null
  );
  const [pitchOpp, setPitchOpp] = useState<MatchedOpportunity | null>(null);
  const [pendingPreview, setPendingPreview] =
    useState<SprintPlanPreview | null>(null);

  // Add-any-opportunity flow (paste text or upload screenshot)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [rawText, setRawText] = useState("");
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [screenshotBase64, setScreenshotBase64] = useState<string | null>(null);
  const [screenshotMime, setScreenshotMime] = useState<string>("image/png");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const savedById = useMemo(
    () => new Map(savedOpportunities.map((s) => [s.id, s])),
    [savedOpportunities]
  );

  const allItems = useMemo(() => {
    const hackBase = (hackathonsCache as MatchedOpportunity[]).map((h) => ({
      ...h,
      type: "hackathon" as const,
    }));
    const internBase = (internshipsCache as MatchedOpportunity[]).map((i) => ({
      ...i,
      type: "internship" as const,
    }));
    const merged = [...customOpportunities, ...hackBase, ...internBase];
    return merged
      .filter((item) => (item.type ?? "hackathon") === section)
      .sort((a, b) => {
        if (sortBy === "closing-soon") {
          const daysDiff =
            getDeadlineDays(a.deadline) - getDeadlineDays(b.deadline);
          if (daysDiff !== 0) return daysDiff;
        }
        return b.readinessPct - a.readinessPct;
      });
  }, [customOpportunities, section, sortBy]);

  function cycleSaveStatus(
    e: React.MouseEvent,
    opp: MatchedOpportunity
  ) {
    e.stopPropagation();
    const oppType = opp.type ?? section;
    const current = savedById.get(opp.id)?.status;
    if (!current) {
      setOpportunityStatus(opp.id, oppType, "saved");
    } else if (current === "saved") {
      setOpportunityStatus(opp.id, oppType, "prepared");
    } else if (current === "prepared") {
      setOpportunityStatus(opp.id, oppType, "applied");
    } else {
      removeSavedOpportunity(opp.id);
    }
  }

  function statusLabel(status?: OpportunityPrepStatus): string {
    if (!status) return "Save";
    if (status === "saved") return "Saved";
    if (status === "prepared") return "Prepared";
    return "Applied";
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractError(null);
    setScreenshotName(file.name);
    setScreenshotMime(file.type || "image/png");
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      setScreenshotBase64(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.readAsDataURL(file);
  }

  async function handleExtractSubmit(e: React.FormEvent) {
    e.preventDefault();
    setExtractError(null);
    if (!rawText.trim() && !screenshotBase64) {
      setExtractError("Paste details or upload a screenshot first.");
      return;
    }

    setIsExtracting(true);
    try {
      const res = await fetch("/api/opportunities/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kindHint: section,
          text: rawText.trim(),
          imageBase64: screenshotBase64 ?? undefined,
          mimeType: screenshotMime,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.opportunity) {
        setExtractError(data.error || "Could not extract details. Try again.");
        return;
      }

      const extracted = data.opportunity as MatchedOpportunity;
      addCustomOpportunity(extracted);
      setSection(extracted.type ?? section);
      setRawText("");
      setScreenshotBase64(null);
      setScreenshotName(null);
      setAddModalOpen(false);
    } catch {
      setExtractError("Network issue while extracting. Try again.");
    } finally {
      setIsExtracting(false);
    }
  }

  const selectedDetailData: DeckDetailData | null = useMemo(() => {
    if (!selectedOpp) return null;
    const oppType = selectedOpp.type ?? section;
    const currentStatus = savedById.get(selectedOpp.id)?.status;
    const checklistRows = (selectedOpp.checklist ?? []).map((c) => ({
      id: c.id,
      section: "hackathon" as const,
      text: c.text,
      done: c.done,
      estMinutes: c.estMinutes,
    }));

    return {
      id: selectedOpp.id,
      badgeLabel: selectedOpp.platform,
      badgeTone: oppType === "internship" ? "teal" : "aqua",
      headerBg: oppType === "internship" ? "bg-teal-soft" : "bg-aqua-soft",
      title: selectedOpp.title,
      objective: selectedOpp.fitReason,
      checklist:
        checklistRows.length > 0
          ? checklistRows
          : [
              {
                id: `${selectedOpp.id}-prep`,
                section: "hackathon",
                text:
                  selectedOpp.whatToPrepare ||
                  `Review requirements and prepare your ${oppType} submission.`,
                done:
                  currentStatus === "prepared" || currentStatus === "applied",
              },
            ],
      whatYouLearn:
        selectedOpp.requiredSkills && selectedOpp.requiredSkills.length > 0
          ? selectedOpp.requiredSkills
          : [
              selectedOpp.whoFor || "Hands-on shipping and portfolio proof",
              selectedOpp.whatToPrepare || "Clear project documentation",
            ],
      estimatedTime: formatDeadlineLabel(selectedOpp.deadline),
      resources: [{ label: "Apply / Open link", url: selectedOpp.url }],
      isCompleted: currentStatus === "prepared" || currentStatus === "applied",
      secondaryAction:
        oppType === "hackathon"
          ? {
              label: "Find teammates",
              onClick: () => {
                setSelectedOpp(null);
                setPitchOpp(selectedOpp);
              },
            }
          : {
              label: "Add prep hours",
              onClick: () => {
                setSelectedOpp(null);
                setPendingPreview(previewAddPrepHours(sprint, selectedOpp));
              },
            },
    };
  }, [savedById, section, selectedOpp, sprint]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        {/* Header + Segmented Control + Add Opportunity */}
        <div className="rounded-3xl bg-bg-surface p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                Opportunities
              </h1>
              <p className="text-[17px] text-text-secondary">
                Explore beginner-friendly hackathons and student internships matched to your level.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="btn-primary-hover min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>Add opportunity</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Segmented control: Hackathons | Internships */}
            <div
              role="tablist"
              aria-label="Opportunity category"
              className="relative grid grid-cols-2 w-full sm:w-[300px] rounded-2xl bg-slate-soft p-1"
            >
              <div
                aria-hidden="true"
                className="nav-pill-track pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-teal"
                style={{
                  transform:
                    section === "hackathon"
                      ? "translateX(0%)"
                      : "translateX(100%)",
                }}
              />
              {(
                [
                  { id: "hackathon", label: "Hackathons" },
                  { id: "internship", label: "Internships" },
                ] as const
              ).map((tab) => {
                const active = section === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSection(tab.id)}
                    className={`relative z-10 min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors duration-[var(--duration-tab)] ${
                      active
                        ? "text-white"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {(
                [
                  { id: "best-match", label: "Best match" },
                  { id: "closing-soon", label: "Closing soon" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={sortBy === s.id}
                  onClick={() => setSortBy(s.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-[var(--duration-fast)] ${
                    sortBy === s.id
                      ? "bg-periwinkle text-text-primary"
                      : "bg-slate-soft text-text-secondary hover:bg-periwinkle-soft"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Undo banner after internship plan modification */}
        {sprintUndoLabel && (
          <div
            role="status"
            className="rounded-3xl bg-deep-green-soft p-5 flex flex-wrap items-center justify-between gap-3 verify-pop"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="deep-green" size="sm">
                Plan updated
              </Badge>
              <p className="text-[16px] font-semibold text-text-primary">
                {sprintUndoLabel}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={undoLastSprintModification}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle-soft inline-flex items-center gap-1.5"
              >
                <Undo2 className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
              >
                View This week
              </button>
            </div>
          </div>
        )}

        {/* Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {allItems.map((opp) => {
            const oppType = opp.type ?? section;
            const isPinned = opp.id === sprint.matchedOpportunity.id;
            const savedEntry = savedById.get(opp.id);
            const urgent = isUrgentDeadline(opp.deadline);
            const fit = computeHackathonFit(opp, profile);

            return (
              <article
                key={opp.id}
                onClick={() => setSelectedOpp(opp)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedOpp(opp);
                  }
                }}
                className={`card-hover cursor-pointer rounded-3xl p-6 space-y-5 transition-colors duration-[var(--duration-fast)] flex flex-col justify-between ${
                  isPinned ? "bg-aqua-soft" : "bg-bg-surface"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="periwinkle-soft" size="sm">
                        {opp.platform}
                      </Badge>
                      <Indicator
                        kind="deadline"
                        tone={urgent ? "urgent" : "slate-soft"}
                        label={formatDeadlineLabel(opp.deadline)}
                        size="sm"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {isPinned && (
                        <Badge tone="teal" size="sm">
                          In this week
                        </Badge>
                      )}
                      <Indicator
                        kind="status"
                        tone="periwinkle"
                        label={
                          oppType === "internship"
                            ? `${opp.readinessPct}% match`
                            : fit.label
                        }
                        size="sm"
                      />
                    </div>
                  </div>

                  <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary leading-snug">
                    {opp.title}
                  </h2>

                  <p className="text-[16px] text-text-secondary leading-relaxed">
                    {opp.fitReason}
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  {oppType === "internship" && (
                    <div
                      className="flex flex-wrap gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPendingPreview(previewAddPrepHours(sprint, opp))
                        }
                        className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold bg-periwinkle-soft text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                      >
                        <Clock className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                        <span>Add extra prep hours</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPendingPreview(
                            previewSwitchLearningToPrep(sprint, opp)
                          )
                        }
                        className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold bg-teal-soft text-text-primary hover:bg-periwinkle-soft inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                        <span>Switch current learning to internship prep</span>
                      </button>
                    </div>
                  )}

                  <div
                    className="flex flex-wrap items-center justify-between gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={opp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center gap-1.5"
                      >
                        <span>Apply</span>
                        <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </a>

                      <button
                        type="button"
                        onClick={(e) => cycleSaveStatus(e, opp)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 ${
                          savedEntry?.status === "applied" ||
                          savedEntry?.status === "prepared"
                            ? "bg-deep-green-soft text-text-primary"
                            : savedEntry?.status === "saved"
                              ? "bg-periwinkle text-text-primary"
                              : "bg-slate-soft text-text-secondary hover:bg-periwinkle-soft"
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            savedEntry ? "fill-current text-teal" : ""
                          }`}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{statusLabel(savedEntry?.status)}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isPinned}
                      onClick={() => {
                        handlePinOpportunity(opp);
                        router.push("/");
                      }}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 ${
                        isPinned
                          ? "bg-deep-green-soft text-text-primary"
                          : "bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                      }`}
                    >
                      {isPinned ? (
                        <>
                          <Check className="w-4 h-4 text-deep-green" strokeWidth={2} aria-hidden="true" />
                          <span>Pinned</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>Pin to week</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Expandable Detail Window */}
      <AnimatePresence>
        {selectedDetailData && selectedOpp && (
          <DeckDetailModal
            key={selectedDetailData.id}
            data={selectedDetailData}
            onClose={() => setSelectedOpp(null)}
            onToggleItem={() => {
              const oppType = selectedOpp.type ?? section;
              const current = savedById.get(selectedOpp.id)?.status;
              setOpportunityStatus(
                selectedOpp.id,
                oppType,
                current === "prepared" ? "saved" : "prepared"
              );
            }}
            onComplete={() => {
              const oppType = selectedOpp.type ?? section;
              setOpportunityStatus(selectedOpp.id, oppType, "prepared");
              setSelectedOpp(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Preview & Confirm Plan Change Modal */}
      {pendingPreview && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-plan-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPendingPreview(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setPendingPreview(null);
            }}
          >
            <div className="modal-enter w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden">
              <div className="px-6 py-5 bg-periwinkle-soft flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <Badge tone="teal" size="sm">
                    Preview change
                  </Badge>
                  <h2
                    id="preview-plan-title"
                    className="text-xl font-bold text-text-primary leading-snug"
                  >
                    {pendingPreview.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingPreview(null)}
                  aria-label="Close preview"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-primary hover:bg-periwinkle"
                >
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <p className="text-[16px] text-text-secondary leading-relaxed">
                  {pendingPreview.summary}
                </p>

                <ul className="space-y-2">
                  {pendingPreview.changes.map((line) => (
                    <li
                      key={line}
                      className="rounded-2xl bg-slate-soft px-4 py-3 text-sm font-medium text-text-primary"
                    >
                      {line}
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setPendingPreview(null)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-slate-soft text-text-primary hover:bg-periwinkle-soft"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      applySprintModification(
                        pendingPreview.nextSprint,
                        pendingPreview.title
                      );
                      setPendingPreview(null);
                    }}
                    className="btn-primary-hover min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
                  >
                    Confirm change
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Add Any Opportunity Modal (paste text or upload screenshot) */}
      {addModalOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 bg-[var(--color-backdrop)] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-opp-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isExtracting) {
                setAddModalOpen(false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !isExtracting) setAddModalOpen(false);
            }}
          >
            <div className="modal-enter w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-bg-surface shadow-[var(--shadow-overlay)] overflow-hidden">
              <div className="px-6 py-5 bg-periwinkle-soft flex items-center justify-between gap-3">
                <h2
                  id="add-opp-title"
                  className="text-xl font-bold text-text-primary"
                >
                  Add any opportunity
                </h2>
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={() => setAddModalOpen(false)}
                  aria-label="Close"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-bg-surface flex items-center justify-center text-text-primary hover:bg-periwinkle"
                >
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleExtractSubmit} className="p-6 space-y-5">
                <p className="text-[16px] text-text-secondary">
                  Paste a hackathon or internship post, or upload a screenshot. Skillo extracts the details for you.
                </p>

                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-text-primary">
                    Paste listing text or link
                  </span>
                  <textarea
                    rows={4}
                    value={rawText}
                    disabled={isExtracting}
                    onChange={(e) => {
                      setRawText(e.target.value);
                      if (extractError) setExtractError(null);
                    }}
                    placeholder="e.g. Summer Python Intern at Acme AI — Deadline Dec 20 — https://..."
                    className="w-full rounded-2xl bg-slate-soft p-4 text-[16px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft focus:outline-none"
                  />
                </label>

                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                    aria-label="Upload screenshot"
                  />
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-periwinkle-soft text-sm font-semibold text-text-primary hover:bg-periwinkle inline-flex items-center justify-center gap-2"
                  >
                    <ImagePlus className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {screenshotName
                        ? `Screenshot: ${screenshotName}`
                        : "Upload screenshot (optional)"}
                    </span>
                  </button>
                </div>

                {extractError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-urgent-bg p-3.5 flex items-center gap-2 text-sm font-medium text-urgent-ink"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{extractError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isExtracting}
                  className="btn-primary-hover w-full min-h-[48px] px-6 py-3 rounded-2xl text-base font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-5 h-5 spinner-fast" aria-hidden="true" />
                      <span>Extracting details…</span>
                    </>
                  ) : (
                    <span>Extract and add</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {pitchOpp && (
        <TeammatePitchModal
          hackathonTitle={pitchOpp.title}
          initialPitch={buildTeammatePitch(profile, pitchOpp, logs)}
          onClose={() => setPitchOpp(null)}
        />
      )}
    </MotionConfig>
  );
}
