"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { useCompass } from "@/components/CompassProvider";
import { LandingView } from "@/components/LandingView";
import { BottomNav } from "@/components/BottomNav";
import { SectionErrorBoundary } from "@/components/SectionErrorBoundary";

const DiagnosticIntake = dynamic(
  () => import("@/components/DiagnosticIntake").then((m) => m.DiagnosticIntake),
  {
    loading: () => (
      <div className="max-w-[660px] mx-auto px-4 sm:px-6 py-12 space-y-5">
        <div className="h-4 w-40 rounded-full bg-periwinkle-soft animate-pulse" />
        <div className="h-72 rounded-3xl bg-bg-surface animate-pulse" />
      </div>
    ),
  }
);

const ProofVerifier = dynamic(
  () => import("@/components/ProofVerifier").then((m) => m.ProofVerifier),
  { ssr: false }
);

const RoadmapModal = dynamic(
  () => import("@/components/RoadmapModal").then((m) => m.RoadmapModal),
  { ssr: false }
);

export function WorkspaceShell({
  children,
}: {
  children: (ctx: {
    profile: NonNullable<ReturnType<typeof useCompass>["profile"]>;
    sprint: NonNullable<ReturnType<typeof useCompass>["sprint"]>;
  }) => ReactNode;
}) {
  const router = useRouter();
  const {
    hydrated,
    showDiagnostic,
    setShowDiagnostic,
    profile,
    sprint,
    roadmap,
    roadmapOpen,
    setRoadmapOpen,
    setPendingPortfolioPrefill,
    handleOpenRoadmapWeek,
    verifyTarget,
    setVerifyTarget,
    handleLoadSampleScenario,
    handleDiagnosticComplete,
    handleVerifyResult,
  } = useCompass();

  if (!hydrated) {
    return (
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-10 pb-16 space-y-6">
        <div className="space-y-2.5">
          <div className="h-7 w-44 rounded-full bg-periwinkle-soft animate-pulse" />
          <div className="h-10 w-72 rounded-2xl bg-slate-soft animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <div className="lg:col-span-8 h-[480px] rounded-3xl bg-bg-surface animate-pulse" />
          <div className="hidden lg:block lg:col-span-4 space-y-4">
            <div className="h-64 rounded-3xl bg-bg-surface animate-pulse" />
            <div className="h-44 rounded-3xl bg-bg-surface animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (!profile || !sprint) {
    return (
      <main className="flex-1">
        {showDiagnostic ? (
          <div key="diagnostic" className="tab-enter">
            <DiagnosticIntake
              onComplete={handleDiagnosticComplete}
              onLoadSampleScenario={handleLoadSampleScenario}
              onBack={() => setShowDiagnostic(false)}
            />
          </div>
        ) : (
          <div key="landing" className="tab-enter">
            <LandingView
              onLaunchWorkspace={handleLoadSampleScenario}
              onStartDiagnostic={() => setShowDiagnostic(true)}
            />
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="flex-1">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-10 pb-28 lg:pb-16 tab-enter">
        <SectionErrorBoundary sectionLabel="this view">
          {children({ profile, sprint })}
        </SectionErrorBoundary>
      </div>

      <AnimatePresence>
        {verifyTarget && (
          <ProofVerifier
            profile={profile}
            sprint={sprint}
            milestoneType={verifyTarget}
            onClose={() => setVerifyTarget(null)}
            onResult={handleVerifyResult}
            onAddProjectToPortfolio={(prefill) => {
              setPendingPortfolioPrefill(prefill);
              router.push("/progress?tab=portfolio&addProject=1");
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {roadmapOpen && roadmap && (
          <RoadmapModal
            roadmap={roadmap}
            onClose={() => setRoadmapOpen(false)}
            onOpenWeek={handleOpenRoadmapWeek}
            onEditRoadmap={() => {
              setRoadmapOpen(false);
              router.push("/progress?editRoadmap=1");
            }}
          />
        )}
      </AnimatePresence>

      <BottomNav />
    </main>
  );
}
