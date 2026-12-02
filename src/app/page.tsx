"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { DiagnosticIntake } from "@/components/DiagnosticIntake";
import { MissionControl } from "@/components/MissionControl";
import {
  AARAV_DEMO_LOGS,
  AARAV_DEMO_PROFILE,
  AARAV_DEMO_SPRINT,
} from "@/data/aarav-demo";
import {
  loadCompassState,
  resetCompassState,
  saveCompassState,
} from "@/lib/storage";
import type {
  SkillRadar,
  SprintMode,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [baselineRadar, setBaselineRadar] = useState<SkillRadar | null>(null);
  const [sprint, setSprint] = useState<WeeklySprint | null>(null);
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [pinnedNeedsRealign, setPinnedNeedsRealign] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadCompassState();
    if (saved.profile && saved.sprint) {
      setProfile(saved.profile);
      setBaselineRadar(saved.profile.skillRadar);
      setSprint(saved.sprint);
      setLogs(saved.logs);
    }
    setHydrated(true);
  }, []);

  function persist(
    nextProfile: StudentProfile | null,
    nextSprint: WeeklySprint | null,
    nextLogs: VerificationLog[]
  ) {
    saveCompassState({
      profile: nextProfile,
      sprint: nextSprint,
      logs: nextLogs,
    });
  }

  function handleLoadAaravDemo() {
    setStatusNotice(null);
    setPinnedNeedsRealign(false);
    setProfile(AARAV_DEMO_PROFILE);
    setBaselineRadar(AARAV_DEMO_PROFILE.skillRadar);
    setSprint(AARAV_DEMO_SPRINT);
    setLogs(AARAV_DEMO_LOGS);
    persist(AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT, AARAV_DEMO_LOGS);
  }

  function handleReset() {
    setStatusNotice(null);
    setPinnedNeedsRealign(false);
    setProfile(null);
    setBaselineRadar(null);
    setSprint(null);
    setLogs([]);
    resetCompassState();
  }

  function handleDiagnosticComplete(result: {
    profile: StudentProfile;
    sprint: WeeklySprint;
    mode: SprintMode;
  }) {
    setStatusNotice(null);
    setPinnedNeedsRealign(false);
    setProfile(result.profile);
    setBaselineRadar(result.profile.skillRadar);
    setSprint(result.sprint);
    setLogs([]);
    persist(result.profile, result.sprint, []);
  }

  async function handleReplan(
    constraint: string,
    mode: "constraint" | "week2" | "realign"
  ) {
    if (!profile || !sprint) return;
    setIsBusy(true);
    setStatusNotice(null);

    try {
      const latestVerified =
        logs.find((l) => l.verdict === "VERIFIED") ?? null;
      const res = await fetch("/api/replan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          currentSprint: sprint,
          constraint,
          mode,
          pinnedOpportunity:
            mode === "realign" ? sprint.matchedOpportunity : undefined,
          latestVerification: latestVerified,
        }),
      });
      const data = await res.json();
      if (res.ok && data.sprint) {
        setSprint(data.sprint);
        if (mode === "realign") setPinnedNeedsRealign(false);
        persist(profile, data.sprint, logs);
      } else {
        setStatusNotice(data.error || "Could not re-plan sprint.");
      }
    } catch {
      setStatusNotice("Network error during re-planning.");
    } finally {
      setIsBusy(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-bg-canvas">
        <TopBar
          hasActiveSprint={false}
          isBusy={true}
          onLoadAaravDemo={() => {}}
          onReset={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-canvas flex flex-col">
      <TopBar
        mode={sprint?.mode}
        hasActiveSprint={Boolean(profile && sprint)}
        isBusy={isBusy}
        onLoadAaravDemo={handleLoadAaravDemo}
        onReset={handleReset}
      />

      {statusNotice && (
        <div className="max-w-[1280px] w-full mx-auto px-4 md:px-6 lg:px-8 pt-4">
          <div
            role="status"
            className="rounded-md border border-warning-border bg-warning-bg px-4 py-2.5 text-sm text-warning-ink flex items-center justify-between gap-2"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-xs font-mono underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {!profile || !sprint ? (
          <DiagnosticIntake
            onComplete={handleDiagnosticComplete}
            onLoadAaravDemo={handleLoadAaravDemo}
          />
        ) : (
          <MissionControl
            profile={profile}
            baselineRadar={baselineRadar ?? profile.skillRadar}
            sprint={sprint}
            logs={logs}
            isBusy={isBusy}
            pinnedNeedsRealign={pinnedNeedsRealign}
            onReplan={handleReplan}
            onOpenVerify={(milestoneType) =>
              setStatusNotice(
                `Proof-of-Work Verifier for "${milestoneType}" will open in Milestone 3.`
              )
            }
            onOpenScout={() =>
              setStatusNotice(
                "Curated Hackathon Scout drawer will open in Milestone 3."
              )
            }
          />
        )}
      </main>
    </div>
  );
}
