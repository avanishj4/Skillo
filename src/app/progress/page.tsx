"use client";

import { useRouter } from "next/navigation";
import { useCompass } from "@/components/CompassProvider";
import { JourneyTimeline } from "@/components/JourneyTimeline";
import { ProfileCard } from "@/components/ProfileCard";
import { ProgressMetricCard } from "@/components/ProgressMetricCard";
import { StreakCard } from "@/components/StreakCard";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export default function ProgressPage() {
  const router = useRouter();
  const {
    logs,
    isBusy,
    streakStats,
    progressSummary,
    profileNeedsPlanUpdate,
    setProfileNeedsPlanUpdate,
    handleSaveProfile,
    handleUpdatePlanFromProfile,
  } = useCompass();

  return (
    <WorkspaceShell>
      {({ profile, sprint }) => (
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

            {/* Right column: 4 Individual Progress cards + What You Shipped */}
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

              <JourneyTimeline
                logs={logs}
                profile={profile}
                skillTitle={sprint.skillTask.title}
                projectTitle={sprint.projectMilestone.title}
                onGoToThisWeek={() => router.push("/")}
              />
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
