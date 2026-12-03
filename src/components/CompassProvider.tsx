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
import {
  applyRadarDelta,
  loadCompassState,
  loadCustomOpportunities,
  loadQuizHistory,
  loadSavedOpportunities,
  loadStreakHistory,
  resetCompassState,
  saveCompassState,
  saveCustomOpportunities,
  saveQuizHistory,
  saveSavedOpportunities,
  saveStreakHistory,
} from "@/lib/storage";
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
  MatchedOpportunity,
  OpportunityPrepStatus,
  OpportunityType,
  QuizAttempt,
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
    mode: SprintMode;
  }) => void;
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
    completedDates: string[];
    scheduledDates: string[];
    label: string;
  } | null>(null);
  const sprintUndoRef = useRef<{
    sprint: WeeklySprint;
    completedDates: string[];
    scheduledDates: string[];
    label: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastSeqRef = useRef(0);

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
    const streakHist = loadStreakHistory();
    const savedOpps = loadSavedOpportunities();
    const customOpps = loadCustomOpportunities();
    const loadedQuiz = loadQuizHistory();
    setSavedOpportunities(savedOpps);
    setCustomOpportunities(customOpps);
    setQuizHistory(loadedQuiz.attempts);
    if (saved.profile && saved.sprint) {
      const { sprint: scheduledSprint, changed } = ensureSprintDailySchedule(
        saved.sprint
      );
      setProfile(saved.profile);
      setBaselineRadar(saved.profile.skillRadar);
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
          profile: saved.profile,
          sprint: scheduledSprint,
          logs: saved.logs,
        });
      }
    } else {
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
    setReplanError(null);
    setLastReplanArgs(null);
    setPinnedNeedsRealign(false);
    setVerifyTarget(null);
    setStreakCelebrationVisible(false);
    setProfile(AARAV_DEMO_PROFILE);
    setBaselineRadar(AARAV_DEMO_PROFILE.skillRadar);
    setSprint(scheduledSprint);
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
    setLogs([]);
    setShowDiagnostic(false);
    resetCompassState();
  }, []);

  const handleDiagnosticComplete = useCallback(
    (result: {
      profile: StudentProfile;
      sprint: WeeklySprint;
      mode: SprintMode;
    }) => {
      const { sprint: scheduledSprint } = ensureSprintDailySchedule(result.sprint);
      setReplanError(null);
      setLastReplanArgs(null);
      setPinnedNeedsRealign(false);
      setProfile(result.profile);
      setBaselineRadar(result.profile.skillRadar);
      setSprint(scheduledSprint);
      setLogs([]);
      persist(result.profile, scheduledSprint, []);
      syncStreakForSprint(scheduledSprint, [], [], false);
    },
    [persist, syncStreakForSprint]
  );

  const handleReplan = useCallback(
    async (
      constraint: string,
      mode: "constraint" | "week2" | "realign"
    ) => {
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
        goal: string;
        hoursPerWeek: number;
        level: SkillLevel;
        skillCheckResults?: SkillCheckResults;
      },
      planRelevantChanged: boolean
    ) => {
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
    },
    [logs, persist, profile, sprint]
  );

  const handleUpdatePlanFromProfile = useCallback(async () => {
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
      setIsBusy(false);
    }
  }, [logs, persist, profile, sprint]);

  const restoreSprintSnapshot = useCallback(() => {
    const snap = sprintUndoRef.current;
    if (!profile || !snap) return;
    sprintUndoRef.current = null;
    setSprintUndoSnapshot(null);
    setSprint(snap.sprint);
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
      prevCompleted: string[],
      prevScheduled: string[],
      label: string
    ) => {
      const snapshot = {
        sprint: prevSprint,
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

  const handleToggleChecklist = useCallback(
    (section: "skill" | "project" | "hackathon", itemId: string) => {
      if (!profile || !sprint) return;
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
        completedDates,
        scheduledDates,
        toggledDone ? "Task completed" : "Task marked incomplete"
      );
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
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
      recordUndoToast(sprint, completedDates, scheduledDates, "Tasks completed");
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

  const handleMoveTaskToTomorrow = useCallback(
    (section: "skill" | "project" | "hackathon", itemId: string) => {
      if (!profile || !sprint) return;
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
      recordUndoToast(sprint, completedDates, scheduledDates, "Moved to tomorrow");
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
      scheduledDates,
      sprint,
      syncStreakForSprint,
    ]
  );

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
      recordUndoToast(sprint, completedDates, scheduledDates, label);
    },
    [
      completedDates,
      logs,
      persist,
      profile,
      recordUndoToast,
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
