"use client";

import { useEffect, useId, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { Map as MapIcon } from "lucide-react";
import { useCompass } from "@/components/CompassProvider";
import { ProfileCard } from "@/components/ProfileCard";
import { ProgressMetricCard } from "@/components/ProgressMetricCard";
import { StreakCard } from "@/components/StreakCard";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import {
  getPhonePracticeSession,
  type PhonePracticeResult,
} from "@/lib/phone-practice";
import { handleTabListKeyDown } from "@/lib/utils";

const JourneyTimeline = dynamic(
  () => import("@/components/JourneyTimeline").then((m) => m.JourneyTimeline),
  { ssr: false }
);

const QuizHistoryCard = dynamic(
  () => import("@/components/QuizHistoryCard").then((m) => m.QuizHistoryCard),
  { ssr: false }
);

const PhonePracticeModal = dynamic(
  () =>
    import("@/components/PhonePracticeModal").then((m) => m.PhonePracticeModal),
  { ssr: false }
);

const PortfolioView = dynamic(
  () => import("@/components/PortfolioView").then((m) => m.PortfolioView),
  {
    ssr: false,
    loading: () => (
      <div className="h-[340px] rounded-3xl bg-bg-surface animate-pulse" />
    ),
  }
);

export default function ProgressPage() {
  const router = useRouter();
  const {
    logs,
    quizHistory,
    addQuizAttempt,
    isBusy,
    streakStats,
    progressSummary,
    profileNeedsPlanUpdate,
    setProfileNeedsPlanUpdate,
    handleSaveProfile,
    handleUpdatePlanFromProfile,
    handleToggleChecklist,
    sprint,
    roadmap,
    setRoadmapOpen,
    portfolio,
    pendingPortfolioPrefill,
    setPendingPortfolioPrefill,
    addPortfolioProject,
    updatePortfolioProject,
    deletePortfolioProject,
    addPortfolioHackathon,
    updatePortfolioHackathon,
    deletePortfolioHackathon,
  } = useCompass();

  const [activeTab, setActiveTab] = useState<"overview" | "portfolio">(
    "overview"
  );
  const [openEditFromQuery, setOpenEditFromQuery] = useState(false);
  const [quizSession, setQuizSession] = useState<PhonePracticeResult[] | null>(
    null
  );
  const tabHelpId = useId();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "portfolio" || params.get("addProject") === "1") {
      setActiveTab("portfolio");
    }
    if (params.get("editRoadmap") === "1") {
      setActiveTab("overview");
      setOpenEditFromQuery(true);
    }
  }, []);

  function startQuiz(stream: Parameters<typeof getPhonePracticeSession>[0], level: Parameters<typeof getPhonePracticeSession>[1]) {
    setQuizSession(getPhonePracticeSession(stream, level, 4));
  }

  return (
    <WorkspaceShell>
      {({ profile, sprint: activeSprint }) => (
        <div className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
                My progress
              </h1>
              <p className="text-[17px] text-text-secondary">
                Track your learning, shipped projects, and opportunity prep in one place.
              </p>
            </div>

            {roadmap && (
              <button
                type="button"
                onClick={() => setRoadmapOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold bg-periwinkle-soft text-text-primary hover:bg-periwinkle inline-flex items-center gap-1.5"
              >
                <MapIcon className="w-4 h-4 text-teal" strokeWidth={1.75} aria-hidden="true" />
                <span>Roadmap</span>
              </button>
            )}
          </div>

          {/* Overview | Portfolio segmented tabs */}
          <div className="space-y-1.5">
            <div
              role="tablist"
              aria-label="Progress sections"
              aria-describedby={tabHelpId}
              className="relative grid grid-cols-2 w-full sm:w-[300px] rounded-2xl bg-bg-surface p-1"
            >
              <div
                aria-hidden="true"
                className="nav-pill-track pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-teal"
                style={{
                  transform:
                    activeTab === "overview"
                      ? "translateX(0%)"
                      : "translateX(100%)",
                }}
              />
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "portfolio", label: "Portfolio" },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) =>
                      handleTabListKeyDown(
                        e,
                        ["overview", "portfolio"] as const,
                        activeTab,
                        setActiveTab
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
            <p id={tabHelpId} className="text-xs font-medium text-text-muted">
              Switch between weekly progress metrics and your saved portfolio.
            </p>
          </div>

          {activeTab === "portfolio" ? (
            <PortfolioView
              portfolio={portfolio}
              onAddProject={addPortfolioProject}
              onUpdateProject={updatePortfolioProject}
              onDeleteProject={deletePortfolioProject}
              onAddHackathon={addPortfolioHackathon}
              onUpdateHackathon={updatePortfolioHackathon}
              onDeleteHackathon={deletePortfolioHackathon}
              prefillProject={pendingPortfolioPrefill}
              onClearPrefill={() => setPendingPortfolioPrefill(null)}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left column: Overall Progress + Streak + Editable Student Profile */}
              <div className="lg:col-span-5 space-y-6">
                <ProgressMetricCard
                  metric={progressSummary.overall}
                  accentColor="var(--color-teal)"
                  trackColor="var(--color-periwinkle-soft)"
                  surfaceBg="bg-bg-surface"
                  variant="hero"
                />

                <StreakCard
                  currentStreak={streakStats.currentStreak}
                  bestStreak={streakStats.bestStreak}
                  todayComplete={streakStats.todayComplete}
                />

                <ProfileCard
                  profile={profile}
                  isRefreshingPlan={isBusy}
                  needsPlanUpdate={profileNeedsPlanUpdate}
                  initialEditOpen={openEditFromQuery}
                  onConsumeInitialEdit={() => setOpenEditFromQuery(false)}
                  onSaveProfile={handleSaveProfile}
                  onUpdatePlan={() => void handleUpdatePlanFromProfile()}
                  onDismissPlanBanner={() => setProfileNeedsPlanUpdate(false)}
                />
              </div>

              {/* Right column: 4 Individual Progress cards + Quiz History + What You Shipped */}
              <div className="lg:col-span-7 space-y-6">
                <section aria-label="Individual progress" className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <ProgressMetricCard
                    metric={progressSummary.learning}
                    accentColor="var(--color-teal)"
                    trackColor="var(--color-bg-surface)"
                    surfaceBg="bg-periwinkle-soft"
                  />
                  <ProgressMetricCard
                    metric={progressSummary.projects}
                    accentColor="var(--color-deep-green)"
                    trackColor="var(--color-bg-surface)"
                    surfaceBg="bg-teal-soft"
                  />
                  <ProgressMetricCard
                    metric={progressSummary.internships}
                    accentColor="var(--color-teal)"
                    trackColor="var(--color-bg-surface)"
                    surfaceBg="bg-aqua-soft"
                  />
                  <ProgressMetricCard
                    metric={progressSummary.hackathons}
                    accentColor="var(--color-deep-green)"
                    trackColor="var(--color-bg-surface)"
                    surfaceBg="bg-slate-soft"
                  />
                </section>

                <QuizHistoryCard
                  attempts={quizHistory}
                  onStartQuiz={() =>
                    startQuiz(profile.stream ?? "not-sure", profile.level ?? 1)
                  }
                />

                <JourneyTimeline
                  logs={logs}
                  profile={profile}
                  skillTitle={activeSprint.skillTask.title}
                  projectTitle={activeSprint.projectMilestone.title}
                  onGoToThisWeek={() => router.push("/")}
                />
              </div>
            </div>
          )}

          <AnimatePresence>
            {quizSession && (
              <PhonePracticeModal
                questions={quizSession}
                stream={profile.stream ?? "not-sure"}
                level={profile.level ?? 1}
                onCorrectAnswer={() => {
                  const unticked = (sprint?.skillTask.checklist ?? []).filter(
                    (c) => !c.done
                  );
                  if (unticked.length > 0) {
                    handleToggleChecklist("skill", unticked[unticked.length - 1].id);
                  }
                }}
                onQuizComplete={addQuizAttempt}
                onPracticeAgain={() =>
                  startQuiz(profile.stream ?? "not-sure", profile.level ?? 1)
                }
                onClose={() => setQuizSession(null)}
              />
            )}
          </AnimatePresence>
        </div>
      )}
    </WorkspaceShell>
  );
}
