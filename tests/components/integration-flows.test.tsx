// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CompassProvider, useCompass } from "@/components/CompassProvider";
import { selectStudentAiContext } from "@/lib/selectors";
import { POST as aiHelpPost } from "@/app/api/ai-help/route";
import { resetRateLimitsForTests } from "@/lib/rate-limit";
import { buildRoadmapOutline } from "@/lib/roadmap";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";

function Harness({
  onContextRead,
}: {
  onContextRead?: (ctx: ReturnType<typeof selectStudentAiContext>) => void;
}) {
  const {
    hydrated,
    profile,
    sprint,
    roadmap,
    logs,
    savedOpportunities,
    completedDates,
    scheduledDates,
    progressSummary,
    isGeneratingDay,
    handleDiagnosticComplete,
    handleToggleChecklist,
    handleStartNextDay,
  } = useCompass();

  if (!hydrated) return <div>loading</div>;

  if (!profile || !sprint) {
    return (
      <button
        type="button"
        onClick={() => {
          const rm = buildRoadmapOutline({
            topics: ["Python"],
            includeProjects: true,
            includeHackathons: false,
            durationMonths: 1,
            weeklyHours: 8,
            level: 1,
            goal: "Build my first Python CLI",
          });
          handleDiagnosticComplete({
            profile: {
              ...AARAV_DEMO_PROFILE,
              goal: "Build my first Python CLI",
              topics: ["Python"],
              level: 1,
            },
            sprint: AARAV_DEMO_SPRINT,
            roadmap: rm,
            mode: "fallback",
          });
        }}
      >
        Load plan
      </button>
    );
  }

  const dayTasks =
    roadmap?.months[roadmap.currentMonthIndex]?.weeks[roadmap.currentWeekIndex]
      ?.days[roadmap.currentDayIndex]?.tasks ?? [];

  return (
    <div>
      <div data-testid="learning-pct">{progressSummary.learning.pct}</div>
      <div data-testid="overall-pct">{progressSummary.overall.pct}</div>
      <div data-testid="day-number">
        {(roadmap?.currentDayIndex ?? 0) + 1}
      </div>
      <ul>
        {dayTasks.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => handleToggleChecklist(t.section, t.id)}
            >
              {t.done ? `done:${t.text}` : `todo:${t.text}`}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={isGeneratingDay}
        onClick={() => void handleStartNextDay()}
      >
        Start Day 2
      </button>
      <button
        type="button"
        onClick={() => {
          const ctx = selectStudentAiContext({
            profile,
            sprint,
            roadmap,
            logs,
            savedOpportunities,
            completedDates,
            scheduledDates,
          });
          onContextRead?.(ctx);
        }}
      >
        Read AI Context
      </button>
    </div>
  );
}

function createMockStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k) => store.get(k) ?? null,
    key: (i) => Array.from(store.keys())[i] ?? null,
    removeItem: (k) => {
      store.delete(k);
    },
    setItem: (k, v) => {
      store.set(k, String(v));
    },
  };
}

describe("Phase 4 integration flows", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      value: createMockStorage(),
      configurable: true,
      writable: true,
    });
    resetRateLimitsForTests();
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("completing a task updates learning and overall progress immediately and persists", async () => {
    render(
      <CompassProvider>
        <Harness />
      </CompassProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Load plan" }));
    const initialLearn = Number(screen.getByTestId("learning-pct").textContent);

    const skillButtons = screen
      .getAllByRole("button")
      .filter((b) => b.textContent?.startsWith("todo:"));
    expect(skillButtons.length).toBeGreaterThan(0);

    fireEvent.click(skillButtons[0]);

    await waitFor(() => {
      const updatedLearn = Number(
        screen.getByTestId("learning-pct").textContent
      );
      expect(updatedLearn).toBeGreaterThan(initialLearn);
    });
    expect(window.localStorage.getItem("skillo_roadmap_v1")).toBeTruthy();
  });

  it("double-clicking Start Day 2 advances exactly once", async () => {
    render(
      <CompassProvider>
        <Harness />
      </CompassProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Load plan" }));
    expect(screen.getByTestId("day-number").textContent).toBe("1");

    const startBtn = screen.getByRole("button", { name: "Start Day 2" });
    fireEvent.click(startBtn);
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(screen.getByTestId("day-number").textContent).toBe("2");
    });
  });

  it("Ask Skillo context and API reply match the real active checklist (regression test)", async () => {
    let capturedCtx: ReturnType<typeof selectStudentAiContext> | null = null;

    render(
      <CompassProvider>
        <Harness onContextRead={(c) => (capturedCtx = c)} />
      </CompassProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Load plan" }));

    // Complete first task so remaining tasks differ from initial list
    const firstTodo = screen
      .getAllByRole("button")
      .find((b) => b.textContent?.startsWith("todo:"));
    expect(firstTodo).toBeTruthy();
    const completedText = firstTodo!.textContent!.replace("todo:", "");
    fireEvent.click(firstTodo!);

    fireEvent.click(screen.getByRole("button", { name: "Read AI Context" }));
    expect(capturedCtx).not.toBeNull();
    const doneTask = capturedCtx!.todayTasks.find((t) => t.text === completedText);
    expect(doneTask?.done).toBe(true);

    const remainingTexts = capturedCtx!.todayTasks
      .filter((t) => !t.done)
      .map((t) => t.text);
    expect(remainingTexts.length).toBeGreaterThan(0);

    const res = await aiHelpPost(
      new Request("http://localhost/api/ai-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "preset",
          prompt: "What should I focus on today?",
          context: capturedCtx,
        }),
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    for (const txt of remainingTexts) {
      expect(data.answer.shortAnswer).toContain(txt);
    }
    expect(data.answer.shortAnswer).not.toContain(completedText);
  });
});
