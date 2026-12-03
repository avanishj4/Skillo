"use client";

import { useCompass } from "@/components/CompassProvider";
import { MissionControl } from "@/components/MissionControl";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export default function HomePage() {
  const {
    logs,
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
          onApplyLighterPlan={(nextSprint) =>
            applySprintModification(nextSprint, "Made today's plan lighter")
          }
          onQuizComplete={addQuizAttempt}
          onStartOwnPlan={() => setShowDiagnostic(true)}
        />
      )}
    </WorkspaceShell>
  );
}
