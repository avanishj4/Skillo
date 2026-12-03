"use client";

import type { ReactNode } from "react";
import { useCompass } from "@/components/CompassProvider";
import { LandingView } from "@/components/LandingView";
import { DiagnosticIntake } from "@/components/DiagnosticIntake";
import { BottomNav } from "@/components/BottomNav";
import { ProofVerifier } from "@/components/ProofVerifier";

export function WorkspaceShell({
  children,
}: {
  children: (ctx: {
    profile: NonNullable<ReturnType<typeof useCompass>["profile"]>;
    sprint: NonNullable<ReturnType<typeof useCompass>["sprint"]>;
  }) => ReactNode;
}) {
  const {
    hydrated,
    showDiagnostic,
    setShowDiagnostic,
    profile,
    sprint,
    verifyTarget,
    setVerifyTarget,
    handleLoadSampleScenario,
    handleDiagnosticComplete,
    handleVerifyResult,
  } = useCompass();

  if (!hydrated) {
    return (
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-44 rounded-2xl bg-bg-surface animate-pulse" />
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
        {children({ profile, sprint })}
      </div>

      {verifyTarget && (
        <ProofVerifier
          profile={profile}
          sprint={sprint}
          milestoneType={verifyTarget}
          onClose={() => setVerifyTarget(null)}
          onResult={handleVerifyResult}
        />
      )}

      <BottomNav />
    </main>
  );
}
