"use client";

import { useRouter } from "next/navigation";
import { useCompass } from "@/components/CompassProvider";
import { MissionControl } from "@/components/MissionControl";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export default function HomePage() {
  const router = useRouter();
  const {
    logs,
    roadmap,
    isGeneratingDay,
    setRoadmapOpen,
    setPendingPortfolioPrefill,
    streakStats,
    streakCelebrationVisible,
    dismissStreakCelebration,
    isBusy,
    pinnedNeedsRealign,
    replanError,
    lastReplanArgs,
    dismissReplanError,
    handleReplan,
    setVerifyTarget,
    handleToggleChecklist,
    handleCompleteCardItems,
    handleMoveTaskToTomorrow,
    handleStartNextDay,
    handleApplyAutoLighter,
    handleApplyCustomLighter,
    applySprintModification,
    addQuizAttempt,
    setShowDiagnostic,
  } = useCompass();

  return (
    <WorkspaceShell>
      {({ profile, sprint }) => (
        <MissionControl
          profile={profile}
          sprint={sprint}
          roadmap={roadmap}
          isGeneratingDay={isGeneratingDay}
          logs={logs}
          currentStreak={streakStats.currentStreak}
          bestStreak={streakStats.bestStreak}
          streakCelebrationVisible={streakCelebrationVisible}
          onDismissStreakCelebration={dismissStreakCelebration}
          isBusy={isBusy}
          pinnedNeedsRealign={pinnedNeedsRealign}
          replanError={replanError}
          onDismissReplanError={dismissReplanError}
          onRetryReplan={() => {
            if (lastReplanArgs) {
              void handleReplan(lastReplanArgs.constraint, lastReplanArgs.mode);
            }
          }}
          onReplan={handleReplan}
          onOpenVerify={(milestoneType) => setVerifyTarget(milestoneType)}
          onToggleChecklist={handleToggleChecklist}
          onCompleteCardItems={handleCompleteCardItems}
          onMoveTaskToTomorrow={handleMoveTaskToTomorrow}
          onStartNextDay={handleStartNextDay}
          onOpenRoadmap={() => setRoadmapOpen(true)}
          onApplyAutoLighter={handleApplyAutoLighter}
          onApplyCustomLighter={handleApplyCustomLighter}
          onApplyLighterPlan={(nextSprint) =>
            applySprintModification(nextSprint, "Made today's plan lighter")
          }
          onAddProjectToPortfolio={(prefill) => {
            setPendingPortfolioPrefill(prefill);
            router.push("/progress?tab=portfolio&addProject=1");
          }}
          onQuizComplete={addQuizAttempt}
          onStartOwnPlan={() => setShowDiagnostic(true)}
        />
      )}
    </WorkspaceShell>
  );
}
