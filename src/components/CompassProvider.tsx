"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";
import { ToastBanner, type ToastItem } from "@/components/ui/toast";
import {
  AARAV_DEMO_LOGS,
  AARAV_DEMO_PROFILE,
  AARAV_DEMO_SPRINT,
} from "@/data/aarav-demo";
import { STREAM_META } from "@data/questions";
import {
  applyRadarDelta,
  loadCompassState,
  loadCustomOpportunities,
  loadPortfolio,
  loadQuizHistory,
  loadRoadmap,
  loadSavedOpportunities,
  loadStreakHistory,
  migrateLegacySprintToRoadmap,
  resetCompassState,
  saveCompassState,
  saveCustomOpportunities,
  savePortfolio,
  saveQuizHistory,
  saveRoadmap,
  saveSavedOpportunities,
  saveStreakHistory,
} from "@/lib/storage";
import { deletePortfolioFileBlob } from "@/lib/portfolio-files";
import {
  applyAutomaticLighterToRoadmap,
  applyCustomLighterToRoadmap,
} from "@/lib/lighter-plan";
import {
  advanceRoadmapDay,
  buildRoadmapOutline,
  completeActiveDayTasks,
  ensureWeekDaysGenerated,
  getActiveRoadmapPointers,
  moveRoadmapTaskToTomorrow,
  projectActiveSprint,
  regenerateRemainingRoadmap,
  toggleRoadmapTask,
} from "@/lib/roadmap";
import { appendQuizAttempt } from "@/lib/quiz-history";
import { type ProgressSummary } from "@/lib/progress-config";
import {
  selectWorkspaceSummary,
  type TodaySummary,
} from "@/lib/selectors";
import {
  ensureSprintDailySchedule,
  getAllScheduledDates,
  moveTaskToTomorrow,
  toLocalDateKey,
} from "@/lib/schedule";
import {
  normalizeDateKeys,
  syncTodayCompletion,
  type StreakStats,
} from "@/lib/streak";
import type {
  CommitmentDuration,
  LighterChangeId,
  LighterReasonId,
  MatchedOpportunity,
  OpportunityPrepStatus,
  OpportunityType,
  PortfolioHackathonItem,
  PortfolioProjectItem,
  PortfolioStore,
  QuizAttempt,
  Roadmap,
  SavedOpportunityEntry,
  SkillCheckResults,
  SkillLevel,
  SkillRadar,
  SprintMode,
  StreamId,
  StudentProfile,
  VerificationLog,
  WeeklySprint,
} from "@/lib/types";

interface CompassContextValue {
  hydrated: boolean;
  showDiagnostic: boolean;
  setShowDiagnostic: (v: boolean) => void;
  profile: StudentProfile | null;
  baselineRadar: SkillRadar | null;
  sprint: WeeklySprint | null;
  roadmap: Roadmap | null;
  roadmapOpen: boolean;
  setRoadmapOpen: (v: boolean) => void;
  isGeneratingDay: boolean;
  portfolio: PortfolioStore;
  pendingPortfolioPrefill: {
    title: string;
    summary: string;
    sourceWeekNumber?: number;
  } | null;
  setPendingPortfolioPrefill: (
    v: { title: string; summary: string; sourceWeekNumber?: number } | null
  ) => void;
  logs: VerificationLog[];
  isBusy: boolean;
  pinnedNeedsRealign: boolean;
  replanError: string | null;
  lastReplanArgs: {
    constraint: string;
    mode: "constraint" | "week2" | "realign";
  } | null;
  verifyTarget: "skill" | "project" | null;
  setVerifyTarget: (target: "skill" | "project" | null) => void;
  profileNeedsPlanUpdate: boolean;
  setProfileNeedsPlanUpdate: (v: boolean) => void;
  streakStats: StreakStats;
  todaySummary: TodaySummary;
  weeklyHours: number;
  completedDates: string[];
  scheduledDates: string[];
  streakCelebrationVisible: boolean;
  dismissStreakCelebration: () => void;
  savedOpportunities: SavedOpportunityEntry[];
  customOpportunities: MatchedOpportunity[];
  quizHistory: QuizAttempt[];
  addQuizAttempt: (attempt: QuizAttempt) => void;
  addCustomOpportunity: (opp: MatchedOpportunity) => void;
  applySprintModification: (nextSprint: WeeklySprint, label: string) => void;
  undoLastSprintModification: () => void;
  sprintUndoLabel: string | null;
  showToast: (message: string, onUndo?: () => void) => void;
  dismissToast: () => void;
  progressSummary: ProgressSummary;
  setOpportunityStatus: (
    id: string,
    type: OpportunityType,
    status: OpportunityPrepStatus
  ) => void;
  removeSavedOpportunity: (id: string) => void;
  dismissReplanError: () => void;
  handleLoadSampleScenario: () => void;
  handleReset: () => void;
  handleDiagnosticComplete: (result: {
    profile: StudentProfile;
    sprint: WeeklySprint;
    roadmap?: Roadmap;
    mode: SprintMode;
    openRoadmapPopup?: boolean;
  }) => void;
  handleStartNextDay: () => Promise<void>;
  handleOpenRoadmapWeek: (monthIndex: number, weekIndex: number) => void;
  handleApplyAutoLighter: (fallbackSprint?: WeeklySprint) => void;
  handleApplyCustomLighter: (
    reason: LighterReasonId,
    changes: LighterChangeId[],
    otherText?: string
  ) => void;
  addPortfolioProject: (item: PortfolioProjectItem) => void;
  updatePortfolioProject: (item: PortfolioProjectItem) => void;
  deletePortfolioProject: (id: string) => void;
  addPortfolioHackathon: (item: PortfolioHackathonItem) => void;
  updatePortfolioHackathon: (item: PortfolioHackathonItem) => void;
  deletePortfolioHackathon: (id: string) => void;
  handleReplan: (
    constraint: string,
    mode: "constraint" | "week2" | "realign"
  ) => Promise<void>;
  handleVerifyResult: (log: VerificationLog) => void;
  handleSaveProfile: (
    patch: {
      name: string;
      stream: StreamId;
      focusTopic?: string;
      topics?: string[];
      includeProjects?: boolean;
      includeHackathons?: boolean;
      durationMonths?: CommitmentDuration;
      goal: string;
      hoursPerWeek: number;
      level: SkillLevel;
      skillCheckResults?: SkillCheckResults;
    },
    planRelevantChanged: boolean
  ) => void;
  handleUpdatePlanFromProfile: () => Promise<void>;
  handleToggleChecklist: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  handleCompleteCardItems: (
    targets: Array<{ section: "skill" | "project" | "hackathon"; itemId: string }>
  ) => void;
  handleMoveTaskToTomorrow: (
    section: "skill" | "project" | "hackathon",
    itemId: string
  ) => void;
  handlePinOpportunity: (opp: MatchedOpportunity) => void;
}

const CompassContext = createContext<CompassContextValue | null>(null);

export function CompassProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [baselineRadar, setBaselineRadar] = useState<SkillRadar | null>(null);
  const [sprint, setSprint] = useState<WeeklySprint | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [isGeneratingDay, setIsGeneratingDay] = useState(false);
  const [portfolio, setPortfolio] = useState<PortfolioStore>({
    version: 1,
    projects: [],
    hackathons: [],
  });
  const [pendingPortfolioPrefill, setPendingPortfolioPrefill] = useState<{
    title: string;
    summary: string;
    sourceWeekNumber?: number;
  } | null>(null);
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
  const [profileNeedsPlanUpdate, setProfileNeedsPlanUpdate] = useState(false);
  const [completedDates, setCompletedDates] = useState<string[]>([]);
  const [scheduledDates, setScheduledDates] = useState<string[]>([]);
  const [streakCelebrationVisible, setStreakCelebrationVisible] = useState(false);
  const [savedOpportunities, setSavedOpportunities] = useState<
    SavedOpportunityEntry[]
  >([]);
  const [customOpportunities, setCustomOpportunities] = useState<
    MatchedOpportunity[]
  >([]);
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>([]);
  const [sprintUndoSnapshot, setSprintUndoSnapshot] = useState<{
    sprint: WeeklySprint;
    roadmap: Roadmap | null;
    completedDates: string[];
    scheduledDates: string[];
    label: string;
  } | null>(null);
  const sprintUndoRef = useRef<{
    sprint: WeeklySprint;
    roadmap: Roadmap | null;
    completedDates: string[];
    scheduledDates: string[];
    label: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastSeqRef = useRef(0);
  const startingDayRef = useRef(false);
  const lastStartDayAtRef = useRef(0);
  const replanInFlightRef = useRef(false);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    toastSeqRef.current += 1;
    setToast({
      id: toastSeqRef.current,
      message,
      onUndo,
      durationMs: 4000,
    });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const todayKey = toLocalDateKey();
  const workspaceSummary = useMemo(
    () =>
      selectWorkspaceSummary({
        profile,
        sprint,
        logs,
        savedOpportunities,
        completedDates,
        scheduledDates,
        todayKey,
      }),
    [profile, sprint, logs, savedOpportunities, completedDates, scheduledDates, todayKey]
  );
  const streakStats = workspaceSummary.streak;
  const progressSummary = workspaceSummary.progress;
  const todaySummary = workspaceSummary.today;
  const weeklyHours = workspaceSummary.weeklyHours;

  const syncStreakForSprint = useCallback(
    (
      nextSprint: WeeklySprint | null,
      baseCompleted: string[],
      baseScheduled: string[],
      announceCompletion: boolean
    ) => {
      const localToday = toLocalDateKey();
      const wasTodayDone = baseCompleted.includes(localToday);
      const sprintDates = nextSprint
        ? [...getAllScheduledDates(nextSprint).keys()]
        : [];
      const nextScheduled = normalizeDateKeys([...baseScheduled, ...sprintDates]);
      const nextCompleted = syncTodayCompletion(
        baseCompleted,
        nextSprint,
        localToday
      );
      setScheduledDates(nextScheduled);
      setCompletedDates(nextCompleted);
      saveStreakHistory({
        completedDates: nextCompleted,
        scheduledDates: nextScheduled,
      });

      const isTodayDoneNow = nextCompleted.includes(localToday);
      if (announceCompletion && !wasTodayDone && isTodayDoneNow) {
        setStreakCelebrationVisible(true);
      } else if (!isTodayDoneNow) {
        setStreakCelebrationVisible(false);
      }
    },
    []
  );

  useEffect(() => {
    const saved = loadCompassState();
    const savedRoadmap = loadRoadmap();
    const savedPortfolio = loadPortfolio();
    const streakHist = loadStreakHistory();
    const savedOpps = loadSavedOpportunities();
    const customOpps = loadCustomOpportunities();
    const loadedQuiz = loadQuizHistory();
    setPortfolio(savedPortfolio);
    setSavedOpportunities(savedOpps);
    setCustomOpportunities(customOpps);
    setQuizHistory(loadedQuiz.attempts);
    if (saved.profile && saved.sprint) {
      const { sprint: scheduledSprint, changed } = ensureSprintDailySchedule(
        saved.sprint
      );
      const activeRoadmap =
        savedRoadmap ?? migrateLegacySprintToRoadmap(saved.profile, scheduledSprint);
      if (!savedRoadmap) {
        saveRoadmap(activeRoadmap);
      }
      const syncedProfile: StudentProfile = {
        ...saved.profile,
        topics:
          saved.profile.topics && saved.profile.topics.length > 0
            ? saved.profile.topics
            : activeRoadmap.topics,
        focusTopic:
          saved.profile.focusTopic && saved.profile.focusTopic !== "auto"
            ? saved.profile.focusTopic
            : activeRoadmap.topics.join(", "),
        durationMonths:
          saved.profile.durationMonths ?? activeRoadmap.durationMonths,
        streamLabel:
          saved.profile.streamLabel ||
          (saved.profile.stream ? STREAM_META[saved.profile.stream].label : undefined),
      };
      setRoadmap(activeRoadmap);
      setProfile(syncedProfile);
      setBaselineRadar(syncedProfile.skillRadar);
      setSprint(scheduledSprint);
      setLogs(saved.logs);
      syncStreakForSprint(
        scheduledSprint,
        streakHist.completedDates,
        streakHist.scheduledDates,
        false
      );
      if (changed) {
        saveCompassState({
          profile: syncedProfile,
          sprint: scheduledSprint,
          logs: saved.logs,
        });
      }
    } else {
      setRoadmap(savedRoadmap);
      setCompletedDates(streakHist.completedDates);
      setScheduledDates(streakHist.scheduledDates);
    }
    setHydrated(true);
  }, [syncStreakForSprint]);

  const persist = useCallback(
    (
      nextProfile: StudentProfile | null,
      nextSprint: WeeklySprint | null,
      nextLogs: VerificationLog[]
    ) => {
      saveCompassState({
        profile: nextProfile,
        sprint: nextSprint,
        logs: nextLogs,
      });
    },
    []
  );

  const handleLoadSampleScenario = useCallback(() => {
    const { sprint: scheduledSprint } = ensureSprintDailySchedule(AARAV_DEMO_SPRINT);
    const demoRoadmap = migrateLegacySprintToRoadmap(
      AARAV_DEMO_PROFILE,
      scheduledSprint
    );
    setReplanError(null);
    setLastReplanArgs(null);
    setPinnedNeedsRealign(false);
    setVerifyTarget(null);
    setStreakCelebrationVisible(false);
    setProfile(AARAV_DEMO_PROFILE);
    setBaselineRadar(AARAV_DEMO_PROFILE.skillRadar);
    setSprint(scheduledSprint);
    setRoadmap(demoRoadmap);
    saveRoadmap(demoRoadmap);
    setLogs(AARAV_DEMO_LOGS);
    const demoSaved: SavedOpportunityEntry[] = [
      {
        id: scheduledSprint.matchedOpportunity.id,
        type: scheduledSprint.matchedOpportunity.type ?? "hackathon",
        status: "saved",
        updatedAt: new Date().toISOString(),
      },
    ];
    setSavedOpportunities(demoSaved);
    saveSavedOpportunities(demoSaved);
    persist(AARAV_DEMO_PROFILE, scheduledSprint, AARAV_DEMO_LOGS);
    syncStreakForSprint(scheduledSprint, [], [], false);
  }, [persist, syncStreakForSprint]);

  const handleReset = useCallback(() => {
    setReplanError(null);
    setLastReplanArgs(null);
    setPinnedNeedsRealign(false);
    setVerifyTarget(null);
    setStreakCelebrationVisible(false);
    setCompletedDates([]);
    setScheduledDates([]);
    setSavedOpportunities([]);
    setCustomOpportunities([]);
    setQuizHistory([]);
    setSprintUndoSnapshot(null);
    setProfile(null);
    setBaselineRadar(null);
    setSprint(null);
    setRoadmap(null);
    setRoadmapOpen(false);
    setPortfolio({ version: 1, projects: [], hackathons: [] });
    setPendingPortfolioPrefill(null);
    setLogs([]);
    setShowDiagnostic(false);
    resetCompassState();
    try {
      window.sessionStorage?.removeItem("skillo_onboarding_draft_v1");
    } catch {
      // ignore storage access issues
    }
  }, []);

  const handleDiagnosticComplete = useCallback(
    (result: {
      profile: StudentProfile;
      sprint: WeeklySprint;
      roadmap?: Roadmap;
      mode: SprintMode;
      openRoadmapPopup?: boolean;
    }) => {
      const { sprint: scheduledSprint } = ensureSprintDailySchedule(result.sprint);
      const nextRoadmap =
        result.roadmap ??
        buildRoadmapOutline({
          topics: result.profile.topics ??
            (result.profile.focusTopic && result.profile.focusTopic !== "auto"
              ? result.profile.focusTopic.split(",").map((s) => s.trim()).filter(Boolean)
              : [result.profile.targetRole]),
          includeProjects: result.profile.includeProjects ?? true,
          includeHackathons: result.profile.includeHackathons ?? false,
          durationMonths: result.profile.durationMonths ?? 3,
          weeklyHours: result.profile.hoursPerWeek ?? result.profile.weeklyHours,
          level: result.profile.level ?? 1,
          goal: result.profile.goal,
          stream: result.profile.stream,
        });
      setReplanError(null);
      setLastReplanArgs(null);
      setPinnedNeedsRealign(false);
      setProfile(result.profile);
      setBaselineRadar(result.profile.skillRadar);
      setSprint(scheduledSprint);
      setRoadmap(nextRoadmap);
      saveRoadmap(nextRoadmap);
      setLogs([]);
      persist(result.profile, scheduledSprint, []);
      syncStreakForSprint(scheduledSprint, [], [], false);
      if (result.openRoadmapPopup) {
        setRoadmapOpen(true);
      }
    },
    [persist, syncStreakForSprint]
  );

  const handleReplan = useCallback(
    async (
      constraint: string,
      mode: "constraint" | "week2" | "realign"
    ) => {
      if (!profile || !sprint || replanInFlightRef.current) return;
      replanInFlightRef.current = true;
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
          const { sprint: scheduledSprint } = ensureSprintDailySchedule(data.sprint);
          setSprint(scheduledSprint);
          if (mode === "realign") setPinnedNeedsRealign(false);
          persist(profile, scheduledSprint, logs);
          syncStreakForSprint(scheduledSprint, completedDates, scheduledDates, false);
        } else {
          setReplanError(
            data.error || "Couldn't update your plan right now. Try again."
          );
        }
      } catch {
        setReplanError(
          "No internet connection. Check your network and try again."
        );
      } finally {
        replanInFlightRef.current = false;
        setIsBusy(false);
      }
    },
    [completedDates, logs, persist, profile, scheduledDates, sprint, syncStreakForSprint]
  );

  const handleVerifyResult = useCallback(
    (log: VerificationLog) => {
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
    },
    [logs, persist, profile, sprint]
  );

  const handleSaveProfile = useCallback(
    (
      patch: {
        name: string;
        stream: StreamId;
        focusTopic?: string;
        topics?: string[];
        includeProjects?: boolean;
        includeHackathons?: boolean;
        durationMonths?: CommitmentDuration;
        goal: string;
        hoursPerWeek: number;
        level: SkillLevel;
        skillCheckResults?: SkillCheckResults;
      },
      planRelevantChanged: boolean
    ) => {
      if (!profile) return;
      const nextTopics =
        patch.topics && patch.topics.length > 0
          ? patch.topics
          : profile.topics;
      const nextFocusTopic =
        nextTopics && nextTopics.length > 0
          ? nextTopics.join(", ")
          : patch.focusTopic ?? profile.focusTopic;
      const nextProfile: StudentProfile = {
        ...profile,
        name: patch.name,
        stream: patch.stream,
        streamLabel: STREAM_META[patch.stream].label,
        focusTopic: nextFocusTopic,
        topics: nextTopics,
        includeProjects: patch.includeProjects ?? profile.includeProjects,
        includeHackathons: patch.includeHackathons ?? profile.includeHackathons,
        durationMonths: patch.durationMonths ?? profile.durationMonths,
        goal: patch.goal.trim(),
        hoursPerWeek: patch.hoursPerWeek,
        weeklyHours: patch.hoursPerWeek,
        level: patch.level,
        skillCheckResults: patch.skillCheckResults ?? profile.skillCheckResults,
      };
      setProfile(nextProfile);

      if (planRelevantChanged && roadmap) {
        const updatedRoadmap = regenerateRemainingRoadmap(roadmap, {
          goal: patch.goal.trim(),
          topics: nextTopics ?? roadmap.topics,
          includeProjects:
            patch.includeProjects ?? roadmap.includeProjects,
          includeHackathons:
            patch.includeHackathons ?? roadmap.includeHackathons,
          durationMonths:
            patch.durationMonths ?? roadmap.durationMonths,
          weeklyHours: patch.hoursPerWeek,
          level: patch.level,
        });
        const nextSprint = projectActiveSprint(
          updatedRoadmap,
          sprint,
          nextProfile
        );
        setRoadmap(updatedRoadmap);
        saveRoadmap(updatedRoadmap);
        setSprint(nextSprint);
        setProfileNeedsPlanUpdate(false);
        persist(nextProfile, nextSprint, logs);
        showToast("Roadmap updated while keeping completed work");
        return;
      }

      if (planRelevantChanged) {
        setProfileNeedsPlanUpdate(true);
      }
      persist(nextProfile, sprint, logs);
    },
    [logs, persist, profile, roadmap, showToast, sprint]
  );

  const handleUpdatePlanFromProfile = useCallback(async () => {
    if (!profile || replanInFlightRef.current) return;
    replanInFlightRef.current = true;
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
          setReplanError(
            data.error || "Couldn't update your plan right now. Try again."
          );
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
          setReplanError(
            data.error || "Couldn't update your plan right now. Try again."
          );
        }
      }
    } catch {
      setReplanError(
        "No internet connection. Check your network and try again."
      );
    } finally {
      replanInFlightRef.current = false;
      setIsBusy(false);
    }
  }, [logs, persist, profile, sprint]);

  const restoreSprintSnapshot = useCallback(() => {
    const snap = sprintUndoRef.current;
    if (!profile || !snap) return;
    sprintUndoRef.current = null;
    setSprintUndoSnapshot(null);
    setSprint(snap.sprint);
    if (snap.roadmap) {
      setRoadmap(snap.roadmap);
      saveRoadmap(snap.roadmap);
    }
    setCompletedDates(snap.completedDates);
    setScheduledDates(snap.scheduledDates);
    setStreakCelebrationVisible(false);
    persist(profile, snap.sprint, logs);
    saveStreakHistory({
      completedDates: snap.completedDates,
      scheduledDates: snap.scheduledDates,
    });
  }, [logs, persist, profile]);

  const recordUndoToast = useCallback(
    (
      prevSprint: WeeklySprint,
      prevRoadmap: Roadmap | null,
      prevCompleted: string[],
      prevScheduled: string[],
      label: string
    ) => {
      const snapshot = {
        sprint: prevSprint,
        roadmap: prevRoadmap,
        completedDates: prevCompleted,
        scheduledDates: prevScheduled,
        label,
      };
      sprintUndoRef.current = snapshot;
      setSprintUndoSnapshot(snapshot);
      showToast(label, restoreSprintSnapshot);
    },
    [restoreSprintSnapshot, showToast]
  );

  const markLocalTodayCompleteForRoadmap = useCallback(
    (nextRoadmap: Roadmap, nextSprint: WeeklySprint, announce: boolean) => {
      const localToday = toLocalDateKey();
      const ptr = getActiveRoadmapPointers(nextRoadmap);
      const dayDone =
        ptr !== null &&
        ptr.day.tasks.length > 0 &&
        ptr.day.tasks.every((t) => t.done);
      const nextScheduled = normalizeDateKeys([...scheduledDates, localToday]);
      let nextCompleted = completedDates;
      if (dayDone) {
        nextCompleted = normalizeDateKeys([...completedDates, localToday]);
      } else {
        nextCompleted = syncTodayCompletion(completedDates, nextSprint, localToday);
      }
      setScheduledDates(nextScheduled);
      setCompletedDates(nextCompleted);
      saveStreakHistory({
        completedDates: nextCompleted,
        scheduledDates: nextScheduled,
      });
      if (announce && dayDone && !completedDates.includes(localToday)) {
        setStreakCelebrationVisible(true);
      }
    },
    [completedDates, scheduledDates]
  );

  const handleToggleChecklist = useCallback(
    (section: "skill" | "project" | "hackathon", itemId: string) => {
      if (!profile || !sprint) return;

      if (roadmap) {
        const ptr = getActiveRoadmapPointers(roadmap);
        const inActiveDay = ptr?.day.tasks.some((t) => t.id === itemId);
        if (inActiveDay) {
          const { roadmap: nextRoadmap, toggledDone } = toggleRoadmapTask(
            roadmap,
            itemId
          );
          const nextSprint = projectActiveSprint(nextRoadmap, sprint, profile);
          setRoadmap(nextRoadmap);
          saveRoadmap(nextRoadmap);
          setSprint(nextSprint);
          persist(profile, nextSprint, logs);
          markLocalTodayCompleteForRoadmap(nextRoadmap, nextSprint, true);
          recordUndoToast(
            sprint,
            roadmap,
            completedDates,
            scheduledDates,
            toggledDone ? "Task completed" : "Task marked incomplete"
          );
          return;
        }
      }

      let toggledDone = false;
      const toggle = (items?: typeof sprint.skillTask.checklist) =>
        items?.map((item) => {
          if (item.id !== itemId) return item;
          toggledDone = !item.done;
          return { ...item, done: !item.done };
        });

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
      syncStreakForSprint(nextSprint, completedDates, scheduledDates, true);
      recordUndoToast(
        sprint,
        roadmap,
        completedDates,
        scheduledDates,
        toggledDone ? "Task completed" : "Task marked incomplete"
      );
    },
    [
      completedDates,
      logs,
      markLocalTodayCompleteForRoadmap,
      persist,
      profile,
      recordUndoToast,
      roadmap,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

  const handleCompleteCardItems = useCallback(
    (
      targets: Array<{ section: "skill" | "project" | "hackathon"; itemId: string }>
    ) => {
      if (!profile || !sprint || targets.length === 0) return;

      if (roadmap) {
        const ptr = getActiveRoadmapPointers(roadmap);
        const targetIds = new Set(targets.map((t) => t.itemId));
        const matchesDay = ptr?.day.tasks.some((t) => targetIds.has(t.id));
        if (matchesDay) {
          const nextRoadmap = completeActiveDayTasks(roadmap);
          const nextSprint = projectActiveSprint(nextRoadmap, sprint, profile);
          setRoadmap(nextRoadmap);
          saveRoadmap(nextRoadmap);
          setSprint(nextSprint);
          persist(profile, nextSprint, logs);
          markLocalTodayCompleteForRoadmap(nextRoadmap, nextSprint, true);
          recordUndoToast(
            sprint,
            roadmap,
            completedDates,
            scheduledDates,
            "Tasks completed"
          );
          return;
        }
      }

      const skillIds = new Set(
        targets.filter((t) => t.section === "skill").map((t) => t.itemId)
      );
      const projIds = new Set(
        targets.filter((t) => t.section === "project").map((t) => t.itemId)
      );
      const hackIds = new Set(
        targets.filter((t) => t.section === "hackathon").map((t) => t.itemId)
      );

      const markDone = (
        items: typeof sprint.skillTask.checklist,
        ids: Set<string>
      ) =>
        items?.map((item) =>
          ids.has(item.id) ? { ...item, done: true } : item
        );

      const nextSprint: WeeklySprint = {
        ...sprint,
        skillTask: {
          ...sprint.skillTask,
          checklist: markDone(sprint.skillTask.checklist, skillIds),
        },
        projectMilestone: {
          ...sprint.projectMilestone,
          checklist: markDone(sprint.projectMilestone.checklist, projIds),
        },
        matchedOpportunity: {
          ...sprint.matchedOpportunity,
          checklist: markDone(sprint.matchedOpportunity.checklist, hackIds),
        },
      };

      setSprint(nextSprint);
      persist(profile, nextSprint, logs);
      syncStreakForSprint(nextSprint, completedDates, scheduledDates, true);
      recordUndoToast(
        sprint,
        roadmap,
        completedDates,
        scheduledDates,
        "Tasks completed"
      );
    },
    [
      completedDates,
      logs,
      markLocalTodayCompleteForRoadmap,
      persist,
      profile,
      recordUndoToast,
      roadmap,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

  const handleMoveTaskToTomorrow = useCallback(
    (section: "skill" | "project" | "hackathon", itemId: string) => {
      if (!profile || !sprint) return;

      if (roadmap) {
        const res = moveRoadmapTaskToTomorrow(roadmap, itemId);
        if (res.moved) {
          const nextSprint = projectActiveSprint(res.roadmap, sprint, profile);
          setRoadmap(res.roadmap);
          saveRoadmap(res.roadmap);
          setSprint(nextSprint);
          persist(profile, nextSprint, logs);
          markLocalTodayCompleteForRoadmap(res.roadmap, nextSprint, false);
          recordUndoToast(
            sprint,
            roadmap,
            completedDates,
            scheduledDates,
            "Moved to tomorrow"
          );
          return;
        }
      }

      const { sprint: nextSprint, moved } = moveTaskToTomorrow(
        sprint,
        section,
        itemId,
        toLocalDateKey()
      );
      if (!moved) return;

      setSprint(nextSprint);
      persist(profile, nextSprint, logs);
      syncStreakForSprint(nextSprint, completedDates, scheduledDates, false);
      recordUndoToast(
        sprint,
        roadmap,
        completedDates,
        scheduledDates,
        "Moved to tomorrow"
      );
    },
    [
      completedDates,
      logs,
      markLocalTodayCompleteForRoadmap,
      persist,
      profile,
      recordUndoToast,
      roadmap,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

  const handleStartNextDay = useCallback(async () => {
    const now = Date.now();
    if (
      !profile ||
      !sprint ||
      !roadmap ||
      startingDayRef.current ||
      now - lastStartDayAtRef.current < 400
    ) {
      return;
    }
    startingDayRef.current = true;
    lastStartDayAtRef.current = now;
    try {
      const prevRoadmap = roadmap;
      const nextWeekMissing =
        roadmap.currentDayIndex >= 4 &&
        roadmap.currentWeekIndex + 1 <
          (roadmap.months[roadmap.currentMonthIndex]?.weeks.length ?? 0) &&
        !roadmap.months[roadmap.currentMonthIndex]?.weeks[
          roadmap.currentWeekIndex + 1
        ]?.daysGenerated;

      if (nextWeekMissing) {
        setIsGeneratingDay(true);
        try {
          const res = await fetch("/api/roadmap/week", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              roadmap,
              monthIndex: roadmap.currentMonthIndex,
              weekIndex: roadmap.currentWeekIndex + 1,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { roadmap?: Roadmap };
            if (data.roadmap) {
              const advanced = advanceRoadmapDay(data.roadmap);
              const nextSprint = projectActiveSprint(
                advanced.roadmap,
                sprint,
                profile
              );
              setRoadmap(advanced.roadmap);
              saveRoadmap(advanced.roadmap);
              setSprint(nextSprint);
              persist(profile, nextSprint, logs);
              showToast(
                advanced.boundary === "complete"
                  ? "Roadmap complete"
                  : `Started Day ${getActiveRoadmapPointers(advanced.roadmap)?.globalDayNumber ?? ""}`
              );
              return;
            }
          }
        } catch {
          // Fall through to instant local deterministic generation
        } finally {
          setIsGeneratingDay(false);
        }
      }

      const advanced = advanceRoadmapDay(prevRoadmap);
      const nextSprint = projectActiveSprint(advanced.roadmap, sprint, profile);
      setRoadmap(advanced.roadmap);
      saveRoadmap(advanced.roadmap);
      setSprint(nextSprint);
      persist(profile, nextSprint, logs);
      const ptr = getActiveRoadmapPointers(advanced.roadmap);
      showToast(
        advanced.boundary === "complete"
          ? "Roadmap complete"
          : ptr
            ? `Day ${ptr.globalDayNumber} ready`
            : "Next day ready"
      );
    } finally {
      startingDayRef.current = false;
    }
  }, [logs, persist, profile, roadmap, showToast, sprint]);

  const handleOpenRoadmapWeek = useCallback(
    (monthIndex: number, weekIndex: number) => {
      if (!roadmap) return;
      const updated = ensureWeekDaysGenerated(roadmap, monthIndex, weekIndex);
      if (updated !== roadmap) {
        setRoadmap(updated);
        saveRoadmap(updated);
      }
    },
    [roadmap]
  );

  const handleApplyAutoLighter = useCallback(
    (fallbackSprint?: WeeklySprint) => {
      if (!profile || !sprint) return;
      if (roadmap) {
        const { roadmap: nextRoadmap } = applyAutomaticLighterToRoadmap(roadmap);
        const nextSprint = projectActiveSprint(nextRoadmap, sprint, profile);
        setRoadmap(nextRoadmap);
        saveRoadmap(nextRoadmap);
        setSprint(nextSprint);
        persist(profile, nextSprint, logs);
        recordUndoToast(
          sprint,
          roadmap,
          completedDates,
          scheduledDates,
          "Made today's plan lighter"
        );
        return;
      }
      if (!fallbackSprint) return;
      const { sprint: scheduled } = ensureSprintDailySchedule(fallbackSprint);
      setSprint(scheduled);
      persist(profile, scheduled, logs);
      syncStreakForSprint(scheduled, completedDates, scheduledDates, false);
      recordUndoToast(
        sprint,
        null,
        completedDates,
        scheduledDates,
        "Made today's plan lighter"
      );
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
      roadmap,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

  const handleApplyCustomLighter = useCallback(
    (
      reason: LighterReasonId,
      changes: LighterChangeId[],
      otherText?: string
    ) => {
      if (!profile || !sprint || !roadmap) return;
      const { roadmap: nextRoadmap } = applyCustomLighterToRoadmap(
        roadmap,
        reason,
        changes,
        otherText
      );
      const nextSprint = projectActiveSprint(nextRoadmap, sprint, profile);
      setRoadmap(nextRoadmap);
      saveRoadmap(nextRoadmap);
      setSprint(nextSprint);
      persist(profile, nextSprint, logs);
      recordUndoToast(
        sprint,
        roadmap,
        completedDates,
        scheduledDates,
        "Made today's plan lighter"
      );
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
      roadmap,
      scheduledDates,
      sprint,
    ]
  );

  const addPortfolioProject = useCallback((item: PortfolioProjectItem) => {
    setPortfolio((prev) => {
      const next: PortfolioStore = {
        ...prev,
        projects: [item, ...prev.projects.filter((p) => p.id !== item.id)],
      };
      savePortfolio(next);
      return next;
    });
  }, []);

  const updatePortfolioProject = useCallback((item: PortfolioProjectItem) => {
    setPortfolio((prev) => {
      const next: PortfolioStore = {
        ...prev,
        projects: prev.projects.map((p) => (p.id === item.id ? item : p)),
      };
      savePortfolio(next);
      return next;
    });
  }, []);

  const deletePortfolioProject = useCallback((id: string) => {
    setPortfolio((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      for (const att of target?.attachments ?? []) {
        void deletePortfolioFileBlob(att.id);
      }
      const next: PortfolioStore = {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      };
      savePortfolio(next);
      return next;
    });
  }, []);

  const addPortfolioHackathon = useCallback((item: PortfolioHackathonItem) => {
    setPortfolio((prev) => {
      const next: PortfolioStore = {
        ...prev,
        hackathons: [item, ...prev.hackathons.filter((h) => h.id !== item.id)],
      };
      savePortfolio(next);
      return next;
    });
  }, []);

  const updatePortfolioHackathon = useCallback((item: PortfolioHackathonItem) => {
    setPortfolio((prev) => {
      const next: PortfolioStore = {
        ...prev,
        hackathons: prev.hackathons.map((h) => (h.id === item.id ? item : h)),
      };
      savePortfolio(next);
      return next;
    });
  }, []);

  const deletePortfolioHackathon = useCallback((id: string) => {
    setPortfolio((prev) => {
      const target = prev.hackathons.find((h) => h.id === id);
      for (const att of target?.attachments ?? []) {
        void deletePortfolioFileBlob(att.id);
      }
      const next: PortfolioStore = {
        ...prev,
        hackathons: prev.hackathons.filter((h) => h.id !== id),
      };
      savePortfolio(next);
      return next;
    });
  }, []);

  const setOpportunityStatus = useCallback(
    (id: string, type: OpportunityType, status: OpportunityPrepStatus) => {
      setSavedOpportunities((prev) => {
        const idx = prev.findIndex((o) => o.id === id);
        const entry: SavedOpportunityEntry = {
          id,
          type,
          status,
          updatedAt: new Date().toISOString(),
        };
        const next =
          idx >= 0
            ? prev.map((o, i) => (i === idx ? entry : o))
            : [...prev, entry];
        saveSavedOpportunities(next);
        return next;
      });
    },
    []
  );

  const removeSavedOpportunity = useCallback((id: string) => {
    setSavedOpportunities((prev) => {
      const next = prev.filter((o) => o.id !== id);
      saveSavedOpportunities(next);
      return next;
    });
  }, []);

  const addCustomOpportunity = useCallback((opp: MatchedOpportunity) => {
    setCustomOpportunities((prev) => {
      const next = [opp, ...prev.filter((item) => item.id !== opp.id)];
      saveCustomOpportunities(next);
      return next;
    });
    setOpportunityStatus(opp.id, opp.type ?? "hackathon", "saved");
  }, [setOpportunityStatus]);

  const applySprintModification = useCallback(
    (nextSprint: WeeklySprint, label: string) => {
      if (!profile || !sprint) return;
      const { sprint: scheduled } = ensureSprintDailySchedule(nextSprint);
      setSprint(scheduled);
      persist(profile, scheduled, logs);
      syncStreakForSprint(scheduled, completedDates, scheduledDates, false);
      recordUndoToast(sprint, roadmap, completedDates, scheduledDates, label);
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
      roadmap,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

  const undoLastSprintModification = useCallback(() => {
    restoreSprintSnapshot();
  }, [restoreSprintSnapshot]);

  const addQuizAttempt = useCallback((attempt: QuizAttempt) => {
    setQuizHistory((prev) => {
      const next = appendQuizAttempt(prev, attempt);
      saveQuizHistory(next);
      return next;
    });
  }, []);

  const handlePinOpportunity = useCallback(
    (opp: MatchedOpportunity) => {
      if (!profile || !sprint) return;
      const nextSprint: WeeklySprint = {
        ...sprint,
        matchedOpportunity: {
          ...opp,
          source: opp.source ?? "cache",
          diffTag: "SWAPPED",
          diffReason: "Added from Opportunities.",
        },
      };
      setSprint(nextSprint);
      setPinnedNeedsRealign(true);
      persist(profile, nextSprint, logs);
      setOpportunityStatus(opp.id, opp.type ?? "hackathon", "saved");
    },
    [logs, persist, profile, setOpportunityStatus, sprint]
  );

  const dismissStreakCelebration = useCallback(
    () => setStreakCelebrationVisible(false),
    []
  );
  const dismissReplanError = useCallback(() => setReplanError(null), []);

  const contextValue = useMemo<CompassContextValue>(
    () => ({
      hydrated,
      showDiagnostic,
      setShowDiagnostic,
      profile,
      baselineRadar,
      sprint,
      roadmap,
      roadmapOpen,
      setRoadmapOpen,
      isGeneratingDay,
      portfolio,
      pendingPortfolioPrefill,
      setPendingPortfolioPrefill,
      logs,
      isBusy,
      pinnedNeedsRealign,
      replanError,
      lastReplanArgs,
      verifyTarget,
      setVerifyTarget,
      profileNeedsPlanUpdate,
      setProfileNeedsPlanUpdate,
      streakStats,
      todaySummary,
      weeklyHours,
      completedDates,
      scheduledDates,
      streakCelebrationVisible,
      dismissStreakCelebration,
      savedOpportunities,
      customOpportunities,
      quizHistory,
      addQuizAttempt,
      addCustomOpportunity,
      applySprintModification,
      undoLastSprintModification,
      sprintUndoLabel: sprintUndoSnapshot?.label ?? null,
      showToast,
      dismissToast,
      progressSummary,
      setOpportunityStatus,
      removeSavedOpportunity,
      dismissReplanError,
      handleLoadSampleScenario,
      handleReset,
      handleDiagnosticComplete,
      handleStartNextDay,
      handleOpenRoadmapWeek,
      handleApplyAutoLighter,
      handleApplyCustomLighter,
      addPortfolioProject,
      updatePortfolioProject,
      deletePortfolioProject,
      addPortfolioHackathon,
      updatePortfolioHackathon,
      deletePortfolioHackathon,
      handleReplan,
      handleVerifyResult,
      handleSaveProfile,
      handleUpdatePlanFromProfile,
      handleToggleChecklist,
      handleCompleteCardItems,
      handleMoveTaskToTomorrow,
      handlePinOpportunity,
    }),
    [
      hydrated,
      showDiagnostic,
      profile,
      baselineRadar,
      sprint,
      roadmap,
      roadmapOpen,
      isGeneratingDay,
      portfolio,
      pendingPortfolioPrefill,
      logs,
      isBusy,
      pinnedNeedsRealign,
      replanError,
      lastReplanArgs,
      verifyTarget,
      profileNeedsPlanUpdate,
      streakStats,
      todaySummary,
      weeklyHours,
      completedDates,
      scheduledDates,
      streakCelebrationVisible,
      dismissStreakCelebration,
      savedOpportunities,
      customOpportunities,
      quizHistory,
      addQuizAttempt,
      addCustomOpportunity,
      applySprintModification,
      undoLastSprintModification,
      sprintUndoSnapshot?.label,
      showToast,
      dismissToast,
      progressSummary,
      setOpportunityStatus,
      removeSavedOpportunity,
      dismissReplanError,
      handleLoadSampleScenario,
      handleReset,
      handleDiagnosticComplete,
      handleStartNextDay,
      handleOpenRoadmapWeek,
      handleApplyAutoLighter,
      handleApplyCustomLighter,
      addPortfolioProject,
      updatePortfolioProject,
      deletePortfolioProject,
      addPortfolioHackathon,
      updatePortfolioHackathon,
      deletePortfolioHackathon,
      handleReplan,
      handleVerifyResult,
      handleSaveProfile,
      handleUpdatePlanFromProfile,
      handleToggleChecklist,
      handleCompleteCardItems,
      handleMoveTaskToTomorrow,
      handlePinOpportunity,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <CompassContext.Provider value={contextValue}>
        {children}
        <ToastBanner toast={toast} onDismiss={dismissToast} />
      </CompassContext.Provider>
    </MotionConfig>
  );
}

export function useCompass() {
  const ctx = useContext(CompassContext);
  if (!ctx) {
    throw new Error("useCompass must be used within a CompassProvider");
  }
  return ctx;
}
