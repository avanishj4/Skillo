"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { useCompass } from "@/components/CompassProvider";
import { ProfileCard } from "@/components/ProfileCard";
import { ProgressMetricCard } from "@/components/ProgressMetricCard";
import { StreakCard } from "@/components/StreakCard";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import {
  getPhonePracticeSession,
  type PhonePracticeResult,
} from "@/lib/phone-practice";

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
  } = useCompass();

  const [quizSession, setQuizSession] = useState<PhonePracticeResult[] | null>(
    null
  );

  function startQuiz(stream: Parameters<typeof getPhonePracticeSession>[0], level: Parameters<typeof getPhonePracticeSession>[1]) {
    setQuizSession(getPhonePracticeSession(stream, level, 4));
  }

  return (
    <WorkspaceShell>
      {({ profile, sprint: activeSprint }) => (
        <div className="space-y-8">
          <div className="space-y-1">
            <h1 className="text-[length:var(--text-h1)] font-bold text-text-primary leading-[1.15] tracking-[-0.02em]">
              My progress
            </h1>
            <p className="text-[17px] text-text-secondary">
              Track your learning, shipped projects, and opportunity prep in one place.
            </p>
          </div>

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
