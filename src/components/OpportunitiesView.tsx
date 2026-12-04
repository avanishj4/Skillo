"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import {
  AlertCircle,
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import hackathonsCache from "@data/hackathons-cache.json";
import internshipsCache from "@data/internships-cache.json";
import { downloadPortfolioAttachment } from "@/components/PortfolioView";
import { Badge } from "@/components/ui/badge";
import { Indicator } from "@/components/ui/indicator";
import { AppModal } from "@/components/ui/modal";
import { useCompass } from "@/components/CompassProvider";
import { validateImageFile } from "@/lib/schemas";
import { safeExternalUrl, handleTabListKeyDown } from "@/lib/utils";
import {
  buildTeammatePitch,
  computeHackathonFit,
  formatDeadlineLabel,
  formatExactDeadline,
  isExpiredOpportunity,
  isUrgentDeadline,
} from "@/lib/copy";
import {
  filterAndSortOpportunities,
  previewAddPrepHours,
  previewSwitchLearningToPrep,
  type OpportunitySortMode,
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

const OpportunityCarousel = dynamic(
  () =>
    import("@/components/OpportunityCarousel").then(
      (m) => m.OpportunityCarousel
    ),
  {
    loading: () => (
      <div className="h-[360px] rounded-3xl bg-bg-surface animate-pulse" />
    ),
  }
);

const TeammatePitchModal = dynamic(
  () =>
    import("@/components/TeammatePitchModal").then(
      (m) => m.TeammatePitchModal
    ),
  { ssr: false }
);

interface OpportunitiesViewProps {
  profile: StudentProfile;
  sprint: WeeklySprint;
  logs: VerificationLog[];
}

type SortMode = OpportunitySortMode;

export function OpportunitiesView({
  profile,
  sprint,
  logs,
}: OpportunitiesViewProps) {
  const router = useRouter();
  const {
    portfolio,
    savedOpportunities,
    customOpportunities,
    setOpportunityStatus,
    removeSavedOpportunity,
    addCustomOpportunity,
    handlePinOpportunity,
    applySprintModification,
    showToast,
  } = useCompass();

  const [section, setSection] = useState<OpportunityType>("hackathon");
  const [sortBy, setSortBy] = useState<SortMode>("best-match");
  const [selectedOpp, setSelectedOpp] = useState<MatchedOpportunity | null>(
    null
  );
  const [pickedPortfolioId, setPickedPortfolioId] = useState<string>("");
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

  const allCatalogItems = useMemo(() => {
    const hackBase = (hackathonsCache as MatchedOpportunity[]).map((h) => ({
      ...h,
      type: "hackathon" as const,
    }));
    const internBase = (internshipsCache as MatchedOpportunity[]).map((i) => ({
      ...i,
      type: "internship" as const,
    }));
    return [...customOpportunities, ...hackBase, ...internBase];
  }, [customOpportunities]);

  const allItems = useMemo(
    () => filterAndSortOpportunities(allCatalogItems, section, sortBy),
    [allCatalogItems, section, sortBy]
  );

  const savedItemsList = useMemo(() => {
    return savedOpportunities
      .map((entry) => {
        const opp = allCatalogItems.find((item) => item.id === entry.id);
        return opp ? { opp, entry } : null;
      })
      .filter(
        (
          row
        ): row is {
          opp: MatchedOpportunity;
          entry: (typeof savedOpportunities)[number];
        } => row !== null
      );
  }, [allCatalogItems, savedOpportunities]);

  function cycleSaveStatus(opp: MatchedOpportunity) {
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
    e.target.value = "";
    if (!file) return;
    setExtractError(null);
    const check = validateImageFile(file);
    if (!check.valid) {
      setScreenshotBase64(null);
      setScreenshotName(null);
      setExtractError(check.error);
      return;
    }
    setScreenshotName(file.name);
    setScreenshotMime(file.type || "image/png");
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      setScreenshotBase64(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => {
      setScreenshotBase64(null);
      setScreenshotName(null);
      setExtractError("Could not read that screenshot. Try another image.");
    };
    reader.readAsDataURL(file);
  }

  async function handleExtractSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isExtracting) return;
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

  const selectedOppType = selectedOpp ? (selectedOpp.type ?? section) : section;
  const selectedSavedStatus = selectedOpp
    ? savedById.get(selectedOpp.id)?.status
    : undefined;
  const selectedIsPinned =
    selectedOpp?.id === sprint.matchedOpportunity.id;

  const portfolioChoices = useMemo(() => {
    const projectItems = portfolio.projects.map((p) => ({
      id: `proj:${p.id}`,
      label: `Project: ${p.title}`,
      repoUrl: p.repoUrl,
      attachments: p.attachments,
    }));
    const hackItems = portfolio.hackathons.map((h) => ({
      id: `hack:${h.id}`,
      label: `Hackathon: ${h.name}`,
      repoUrl: h.repoUrl,
      attachments: h.attachments,
    }));
    return [...projectItems, ...hackItems];
  }, [portfolio.hackathons, portfolio.projects]);

  const activePortfolioChoice = portfolioChoices.find(
    (c) => c.id === pickedPortfolioId
  ) ?? portfolioChoices[0];

  async function handleCopyRepoLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      showToast("Copied GitHub link");
    } catch {
      showToast("Could not copy link");
    }
  }

  return (
    <div className="space-y-8">
      {/* Header + Segmented Control + Add Opportunity */}
      <div className="rounded-3xl bg-bg-surface p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
              Opportunities
            </h1>
            <p className="text-[17px] text-text-secondary">
              Explore hackathons and student internships matched to your level.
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
                  tabIndex={active ? 0 : -1}
                  onClick={() => setSection(tab.id)}
                  onKeyDown={(e) =>
                    handleTabListKeyDown(
                      e,
                      ["hackathon", "internship"] as const,
                      section,
                      setSection
                    )
                  }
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

      {/* 3D Carousel */}
      <OpportunityCarousel
        items={allItems}
        section={section}
        profile={profile}
        pinnedId={sprint.matchedOpportunity.id}
        onOpenDetail={(opp) => setSelectedOpp(opp)}
      />

      {/* Saved Items Row */}
      <section aria-label="Saved opportunities" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[length:var(--text-h2)] font-bold text-text-primary">
            Saved items
          </h2>
          <Indicator
            kind="progress"
            tone="slate-soft"
            label={`${savedItemsList.length} saved`}
            size="sm"
          />
        </div>

        {savedItemsList.length === 0 ? (
          <div className="rounded-3xl bg-bg-surface p-6 text-[16px] text-text-secondary">
            No saved opportunities yet. Open any card above to save, prepare, or pin it to your week.
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {savedItemsList.map(({ opp, entry }) => {
              const urgent = isUrgentDeadline(opp.deadline);
              return (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => setSelectedOpp(opp)}
                  className="cv-auto min-w-[240px] max-w-[280px] shrink-0 rounded-2xl bg-bg-surface hover:bg-periwinkle-soft p-4 text-left space-y-2.5 transition-colors duration-[var(--duration-fast)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-muted truncate">
                      {opp.platform}
                    </span>
                    <Badge
                      tone={
                        entry.status === "applied" || entry.status === "prepared"
                          ? "deep-green-soft"
                          : "periwinkle-soft"
                      }
                      size="sm"
                    >
                      {statusLabel(entry.status)}
                    </Badge>
                  </div>
                  <p className="text-[16px] font-bold text-text-primary line-clamp-2 leading-snug">
                    {opp.title}
                  </p>
                  <Badge tone={urgent ? "urgent" : "slate-soft"} size="sm">
                    {formatDeadlineLabel(opp.deadline)}
                  </Badge>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Opportunity Detail Window (shared AppModal) */}
      <AnimatePresence>
        {selectedOpp && (
          <AppModal
            title={selectedOpp.title}
            subtitle={selectedOpp.platform}
            headerTone={
              selectedOppType === "internship" ? "teal-soft" : "aqua-soft"
            }
            size="lg"
            headerMeta={
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={selectedOppType === "internship" ? "teal" : "aqua"}
                  size="sm"
                >
                  {selectedOpp.platform}
                </Badge>
                <Indicator
                  kind="deadline"
                  tone={
                    !isExpiredOpportunity(selectedOpp) && isUrgentDeadline(selectedOpp)
                      ? "urgent"
                      : "slate-soft"
                  }
                  label={formatDeadlineLabel(selectedOpp)}
                  size="sm"
                />
                {selectedOpp.source === "cache" && (
                  <Badge tone="slate-soft" size="sm">
                    Sample catalog
                  </Badge>
                )}
                <Indicator
                  kind="status"
                  tone="periwinkle-soft"
                  label={
                    selectedOppType === "internship"
                      ? `${selectedOpp.readinessPct}% match`
                      : computeHackathonFit(selectedOpp, profile).label
                  }
                  size="sm"
                />
              </div>
            }
            onClose={() => setSelectedOpp(null)}
            footer={
              <>
                <button
                  type="button"
                  onClick={() => cycleSaveStatus(selectedOpp)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 ${
                    selectedSavedStatus === "applied" ||
                    selectedSavedStatus === "prepared"
                      ? "bg-deep-green-soft text-text-primary"
                      : selectedSavedStatus === "saved"
                        ? "bg-periwinkle text-text-primary"
                        : "bg-bg-surface text-text-primary hover:bg-periwinkle"
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      selectedSavedStatus ? "fill-current text-teal" : ""
                    }`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{statusLabel(selectedSavedStatus)}</span>
                </button>

                <button
                  type="button"
                  disabled={selectedIsPinned}
                  onClick={() => {
                    handlePinOpportunity(selectedOpp);
                    setSelectedOpp(null);
                    router.push("/");
                  }}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 ${
                    selectedIsPinned
                      ? "bg-deep-green-soft text-text-primary"
                      : "bg-bg-surface text-text-primary hover:bg-periwinkle"
                  }`}
                >
                  {selectedIsPinned ? (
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

                {selectedOppType === "hackathon" && (
                  <button
                    type="button"
                    onClick={() => {
                      const opp = selectedOpp;
                      setSelectedOpp(null);
                      setPitchOpp(opp);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                  >
                    <Users className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                    <span>Find a teammate</span>
                  </button>
                )}

                {safeExternalUrl(selectedOpp.url) && (
                  <a
                    href={safeExternalUrl(selectedOpp.url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-hover flex-1 sm:flex-none min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Apply</span>
                    <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                )}
              </>
            }
          >
            <section className="space-y-1.5">
              <h3 className="text-sm font-bold text-text-muted">Why it fits</h3>
              <p className="text-[17px] text-text-secondary leading-relaxed">
                {selectedOpp.fitReason}
              </p>
            </section>

            <section className="rounded-2xl bg-slate-soft p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="font-semibold text-text-primary">Deadline</p>
                <p className="text-text-secondary">
                  {formatExactDeadline(selectedOpp)}
                </p>
              </div>
              {selectedOpp.format && (
                <div>
                  <p className="font-semibold text-text-primary">Format</p>
                  <p className="text-text-secondary">{selectedOpp.format}</p>
                </div>
              )}
              {(selectedOpp.eligibility || selectedOpp.whoFor) && (
                <div>
                  <p className="font-semibold text-text-primary">Eligibility</p>
                  <p className="text-text-secondary">
                    {selectedOpp.eligibility || selectedOpp.whoFor}
                  </p>
                </div>
              )}
              <div>
                <p className="font-semibold text-text-primary">Source &amp; verified</p>
                <p className="text-text-secondary">
                  {safeExternalUrl(selectedOpp.url) ? (
                    <a
                      href={safeExternalUrl(selectedOpp.url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-text-primary"
                    >
                      Official listing
                    </a>
                  ) : (
                    <span>Official listing unavailable</span>
                  )}
                  {selectedOpp.lastVerified
                    ? ` · Verified ${selectedOpp.lastVerified}`
                    : ""}
                </p>
              </div>
            </section>

            {selectedOpp.whoFor && (
              <section className="rounded-2xl bg-slate-soft p-4 space-y-1">
                <h3 className="text-sm font-bold text-text-primary">Who it is for</h3>
                <p className="text-[16px] text-text-secondary leading-relaxed">
                  {selectedOpp.whoFor}
                </p>
              </section>
            )}

            {selectedOpp.requiredSkills && selectedOpp.requiredSkills.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-bold text-text-muted">
                  Skills &amp; prep focus
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedOpp.requiredSkills.map((skill) => (
                    <Badge key={skill} tone="periwinkle-soft" size="sm">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            {selectedOpp.whatToPrepare && (
              <section className="rounded-2xl bg-periwinkle-soft p-4 space-y-1">
                <h3 className="text-sm font-bold text-text-primary">
                  What to prepare
                </h3>
                <p className="text-[16px] text-text-secondary leading-relaxed">
                  {selectedOpp.whatToPrepare}
                </p>
              </section>
            )}

            {selectedOppType === "internship" && (
              <section className="rounded-2xl bg-teal-soft p-4 space-y-3">
                <h3 className="text-sm font-bold text-text-primary">
                  Adjust your weekly plan
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const opp = selectedOpp;
                      setSelectedOpp(null);
                      setPendingPreview(previewAddPrepHours(sprint, opp));
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                  >
                    <Clock className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                    <span>Add extra prep hours</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const opp = selectedOpp;
                      setSelectedOpp(null);
                      setPendingPreview(previewSwitchLearningToPrep(sprint, opp));
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                    <span>Switch learning to internship prep</span>
                  </button>
                </div>
              </section>
            )}

            {/* Use from portfolio picker */}
            <section className="rounded-2xl bg-periwinkle-soft p-4 space-y-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-text-primary">
                  Use from portfolio
                </h3>
                <p className="text-xs font-medium text-text-muted">
                  Copy a repo link or download saved documents for your application.
                </p>
              </div>

              {portfolioChoices.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-text-secondary">
                    No saved projects or hackathons yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOpp(null);
                      router.push("/progress?tab=portfolio");
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-periwinkle"
                  >
                    Add to portfolio
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <label className="block">
                    <span className="sr-only">Choose portfolio item</span>
                    <select
                      value={activePortfolioChoice?.id ?? ""}
                      onChange={(e) => setPickedPortfolioId(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary"
                    >
                      {portfolioChoices.map((choice) => (
                        <option key={choice.id} value={choice.id}>
                          {choice.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {activePortfolioChoice && (
                    <div className="flex flex-wrap gap-2">
                      {activePortfolioChoice.repoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyRepoLink(activePortfolioChoice.repoUrl!)
                          }
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-teal hover:text-white inline-flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy repo link</span>
                        </button>
                      )}
                      {activePortfolioChoice.attachments.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => void downloadPortfolioAttachment(att)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-bg-surface text-sm font-semibold text-text-primary hover:bg-teal hover:text-white inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{att.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </AppModal>
        )}
      </AnimatePresence>

      {/* Preview & Confirm Plan Change Modal (shared AppModal) */}
      <AnimatePresence>
        {pendingPreview && (
          <AppModal
            title={pendingPreview.title}
            headerTone="periwinkle-soft"
            size="md"
            headerMeta={
              <Badge tone="teal" size="sm">
                Preview change
              </Badge>
            }
            onClose={() => setPendingPreview(null)}
            footer={
              <>
                <button
                  type="button"
                  onClick={() => setPendingPreview(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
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
              </>
            }
          >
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
          </AppModal>
        )}
      </AnimatePresence>

      {/* Add Any Opportunity Modal (shared AppModal) */}
      <AnimatePresence>
        {addModalOpen && (
          <AppModal
            title="Add any opportunity"
            headerTone="periwinkle-soft"
            size="md"
            closeDisabled={isExtracting}
            onClose={() => setAddModalOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={() => setAddModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-bg-surface text-text-primary hover:bg-periwinkle"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="add-opp-form"
                  disabled={isExtracting}
                  className="btn-primary-hover min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green inline-flex items-center justify-center gap-2"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-4 h-4 spinner-fast" aria-hidden="true" />
                      <span>Extracting…</span>
                    </>
                  ) : (
                    <span>Extract and add</span>
                  )}
                </button>
              </>
            }
          >
            <form
              id="add-opp-form"
              onSubmit={handleExtractSubmit}
              className="space-y-5"
            >
              <p className="text-[16px] text-text-secondary">
                Paste a hackathon or internship post, or upload a screenshot. Skillo extracts the details for you.
              </p>

              <label className="block space-y-2">
                <span className="text-sm font-semibold text-text-primary">
                  Paste listing text or link
                </span>
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={rawText}
                  disabled={isExtracting}
                  onChange={(e) => {
                    setRawText(e.target.value);
                    if (extractError) setExtractError(null);
                  }}
                  placeholder="e.g. Summer Python Intern at Acme AI — Deadline Dec 20 — https://..."
                  className="w-full rounded-2xl bg-slate-soft p-4 text-[16px] text-text-primary placeholder:text-text-muted focus:bg-periwinkle-soft"
                />
              </label>

              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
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
            </form>
          </AppModal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pitchOpp && (
          <TeammatePitchModal
            hackathonTitle={pitchOpp.title}
            initialPitch={buildTeammatePitch(profile, pitchOpp, logs)}
            onClose={() => setPitchOpp(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
