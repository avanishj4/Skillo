"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import type { BottomTab } from "@/components/BottomNav";
import { LandingView } from "@/components/LandingView";
import { DiagnosticIntake } from "@/components/DiagnosticIntake";
import { MissionControl } from "@/components/MissionControl";
import { ProofVerifier } from "@/components/ProofVerifier";
import { HackathonScout } from "@/components/HackathonScout";
import {
  AARAV_DEMO_LOGS,
  AARAV_DEMO_PROFILE,
  AARAV_DEMO_SPRINT,
} from "@/data/aarav-demo";
import {
  applyRadarDelta,
  loadCompassState,
  resetCompassState,
  saveCompassState,
} from "@/lib/storage";
import type {
  MatchedOpportunity,
  SkillCheckResults,
  SkillLevel,
  SkillRadar,
  SprintMode,
  StreamId,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [baselineRadar, setBaselineRadar] = useState<SkillRadar | null>(null);
  const [sprint, setSprint] = useState<WeeklySprint | null>(null);
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [pinnedNeedsRealign, setPinnedNeedsRealign] = useState(false);
  const [replanError, setReplanError] = useState<string | null>(null);
  const [lastReplanArgs, setLastReplanArgs] = useState<{
    constraint: string;
    mode: "constraint" | "week2" | "realign";
  } | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<"skill" | "project" | null>(
    null
  );
  const [scoutOpen, setScoutOpen] = useState(false);
  const [profileNeedsPlanUpdate, setProfileNeedsPlanUpdate] = useState(false);
  const [activeTab, setActiveTab] = useState<BottomTab>("this-week");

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

  function handleLoadSampleScenario() {
    setReplanError(null);
    setLastReplanArgs(null);
    setPinnedNeedsRealign(false);
    setVerifyTarget(null);
    setScoutOpen(false);
    setProfile(AARAV_DEMO_PROFILE);
    setBaselineRadar(AARAV_DEMO_PROFILE.skillRadar);
    setSprint(AARAV_DEMO_SPRINT);
    setLogs(AARAV_DEMO_LOGS);
    persist(AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT, AARAV_DEMO_LOGS);
  }

  function handleReset() {
    setReplanError(null);
    setLastReplanArgs(null);
    setPinnedNeedsRealign(false);
    setVerifyTarget(null);
    setScoutOpen(false);
    setProfile(null);
    setBaselineRadar(null);
    setSprint(null);
    setLogs([]);
    setShowDiagnostic(false);
    resetCompassState();
  }

  function handleDiagnosticComplete(result: {
    profile: StudentProfile;
    sprint: WeeklySprint;
    mode: SprintMode;
  }) {
    setReplanError(null);
    setLastReplanArgs(null);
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
    setReplanError(null);
    setLastReplanArgs({ constraint, mode });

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
        setReplanError(data.error || "Couldn't update your plan right now. Try again.");
      }
    } catch {
      setReplanError("No internet connection. Check your network and try again.");
    } finally {
      setIsBusy(false);
    }
  }

  function handleVerifyResult(log: VerificationLog) {
    if (!profile || !sprint) return;
    const nextLogs = [log, ...logs];

    if (log.verdict === "VERIFIED") {
      const nextProfile: StudentProfile = {
        ...profile,
        skillRadar: applyRadarDelta(profile.skillRadar, log.radarDelta),
      };
      const nextSprint: WeeklySprint = {
        ...sprint,
        skillTask:
          log.milestoneType === "skill"
            ? { ...sprint.skillTask, status: "verified" }
            : sprint.skillTask,
        projectMilestone:
          log.milestoneType === "project"
            ? { ...sprint.projectMilestone, status: "verified" }
            : sprint.projectMilestone,
      };
      setProfile(nextProfile);
      setSprint(nextSprint);
      setLogs(nextLogs);
      persist(nextProfile, nextSprint, nextLogs);
    } else {
      setLogs(nextLogs);
      persist(profile, sprint, nextLogs);
    }
  }

  function handleSaveProfile(
    patch: {
      name: string;
      stream: StreamId;
      focusTopic?: string;
      goal: string;
      hoursPerWeek: number;
      level: SkillLevel;
      skillCheckResults?: SkillCheckResults;
    },
    planRelevantChanged: boolean
  ) {
    if (!profile) return;
    const nextProfile: StudentProfile = {
      ...profile,
      name: patch.name,
      stream: patch.stream,
      focusTopic: patch.focusTopic ?? profile.focusTopic,
      goal: patch.goal,
      hoursPerWeek: patch.hoursPerWeek,
      weeklyHours: patch.hoursPerWeek,
      level: patch.level,
      skillCheckResults: patch.skillCheckResults ?? profile.skillCheckResults,
    };
    setProfile(nextProfile);
    if (planRelevantChanged) {
      setProfileNeedsPlanUpdate(true);
    }
    persist(nextProfile, sprint, logs);
  }

  async function handleUpdatePlanFromProfile() {
    if (!profile) return;
    setIsBusy(true);
    setReplanError(null);
    try {
      if (sprint) {
        const focusLabel =
          profile.focusTopic && profile.focusTopic.toLowerCase() !== "auto"
            ? `Focus topic updated to ${profile.focusTopic}`
            : `Let AI choose best topic for ${profile.stream ?? profile.targetRole}`;
        const res = await fetch("/api/replan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile,
            currentSprint: sprint,
            constraint: `${focusLabel} (${profile.hoursPerWeek ?? profile.weeklyHours} hrs/week)`,
            mode: "realign",
          }),
        });
        const data = await res.json();
        if (res.ok && data.sprint) {
          setSprint(data.sprint);
          setProfileNeedsPlanUpdate(false);
          persist(profile, data.sprint, logs);
        } else {
          setReplanError(data.error || "Couldn't update your plan right now. Try again.");
        }
      } else {
        const res = await fetch("/api/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: profile.name,
            stream: profile.stream,
            focusTopic: profile.focusTopic,
            goal: profile.goal,
            hoursPerWeek: profile.hoursPerWeek ?? profile.weeklyHours,
            level: profile.level,
            skillCheckResults: profile.skillCheckResults,
            academicMode: profile.academicMode,
            githubUsername: profile.githubUsername,
          }),
        });
        const data = await res.json();
        if (res.ok && data.profile && data.sprint) {
          setProfile(data.profile);
          setBaselineRadar(data.profile.skillRadar);
          setSprint(data.sprint);
          setProfileNeedsPlanUpdate(false);
          persist(data.profile, data.sprint, logs);
        } else {
          setReplanError(data.error || "Couldn't update your plan right now. Try again.");
        }
      }
    } catch {
      setReplanError("No internet connection. Check your network and try again.");
    } finally {
      setIsBusy(false);
    }
  }

  function handleToggleChecklist(
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) {
    if (!profile || !sprint) return;
    const toggle = (items?: typeof sprint.skillTask.checklist) =>
      items?.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      );

    const nextSprint: WeeklySprint = {
      ...sprint,
      skillTask:
        section === "skill"
          ? { ...sprint.skillTask, checklist: toggle(sprint.skillTask.checklist) }
          : sprint.skillTask,
      projectMilestone:
        section === "project"
          ? {
              ...sprint.projectMilestone,
              checklist: toggle(sprint.projectMilestone.checklist),
            }
          : sprint.projectMilestone,
      matchedOpportunity:
        section === "hackathon"
          ? {
              ...sprint.matchedOpportunity,
              checklist: toggle(sprint.matchedOpportunity.checklist),
            }
          : sprint.matchedOpportunity,
    };

    setSprint(nextSprint);
    persist(profile, nextSprint, logs);
  }

  function handlePinOpportunity(opp: MatchedOpportunity) {
    if (!profile || !sprint) return;
    const nextSprint: WeeklySprint = {
      ...sprint,
      matchedOpportunity: {
        ...opp,
        source: "cache",
        diffTag: "SWAPPED",
        diffReason: "Added from Hackathons.",
      },
    };
    setSprint(nextSprint);
    setPinnedNeedsRealign(true);
    setScoutOpen(false);
    persist(profile, nextSprint, logs);
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-bg-canvas">
        <TopBar
          hasActiveSprint={false}
          isBusy={true}
          onLoadSampleScenario={() => {}}
          onReset={() => {}}
        />
        <div className="max-w-[720px] mx-auto px-4 py-12">
          <div className="h-40 rounded-2xl border border-border bg-bg-surface animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-canvas flex flex-col">
      <TopBar
        mode={sprint?.mode}
        hasActiveSprint={Boolean(profile && sprint)}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        isBusy={isBusy}
        onLoadSampleScenario={handleLoadSampleScenario}
        onReset={handleReset}
        onBrandClick={
          !profile && !sprint && showDiagnostic
            ? () => setShowDiagnostic(false)
            : undefined
        }
      />

      <main className="flex-1">
        {!profile || !sprint ? (
          showDiagnostic ? (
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
          )
        ) : (
          <div key="workspace" className="tab-enter">
            <MissionControl
              profile={profile}
              baselineRadar={baselineRadar ?? profile.skillRadar}
              sprint={sprint}
              logs={logs}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              isBusy={isBusy}
              pinnedNeedsRealign={pinnedNeedsRealign}
              replanError={replanError}
              onDismissReplanError={() => setReplanError(null)}
              onRetryReplan={() => {
                if (lastReplanArgs) {
                  void handleReplan(lastReplanArgs.constraint, lastReplanArgs.mode);
                }
              }}
              onReplan={handleReplan}
              onOpenVerify={(milestoneType) => setVerifyTarget(milestoneType)}
              onOpenScout={() => setScoutOpen(true)}
              onPinOpportunity={handlePinOpportunity}
              onToggleChecklist={handleToggleChecklist}
              profileNeedsPlanUpdate={profileNeedsPlanUpdate}
              onSaveProfile={handleSaveProfile}
              onUpdatePlanFromProfile={handleUpdatePlanFromProfile}
              onDismissProfilePlanBanner={() => setProfileNeedsPlanUpdate(false)}
            />

            {verifyTarget && (
              <ProofVerifier
                profile={profile}
                sprint={sprint}
                milestoneType={verifyTarget}
                onClose={() => setVerifyTarget(null)}
                onResult={handleVerifyResult}
              />
            )}

            {scoutOpen && (
              <HackathonScout
                profile={profile}
                activeOpportunityId={sprint.matchedOpportunity.id}
                onClose={() => setScoutOpen(false)}
                onPinOpportunity={handlePinOpportunity}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
