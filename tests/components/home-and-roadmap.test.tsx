// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";
import { LighterChooserModal } from "@/components/LighterChooserModal";
import { MissionControl } from "@/components/MissionControl";
import { RoadmapModal } from "@/components/RoadmapModal";
import {
  buildRoadmapOutline,
  completeActiveDayTasks,
  projectActiveSprint,
} from "@/lib/roadmap";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(() => {
  cleanup();
});

describe("Skillo v4 Home Start Day N+1, RoadmapModal, and LighterChooserModal", () => {
  it("shows Start Day 2 on Home when active day tasks are all complete and fires onStartNextDay", () => {
    const roadmap = completeActiveDayTasks(
      buildRoadmapOutline({
        topics: ["DSA", "C++"],
        includeProjects: true,
        includeHackathons: false,
        durationMonths: 3,
        weeklyHours: 8,
        level: 2,
      })
    );
    const sprint = projectActiveSprint(
      roadmap,
      AARAV_DEMO_SPRINT,
      AARAV_DEMO_PROFILE
    );
    const onStartNextDay = vi.fn();

    render(
      <MissionControl
        profile={AARAV_DEMO_PROFILE}
        sprint={sprint}
        roadmap={roadmap}
        logs={[]}
        currentStreak={1}
        bestStreak={1}
        streakCelebrationVisible={false}
        onDismissStreakCelebration={vi.fn()}
        isBusy={false}
        pinnedNeedsRealign={false}
        replanError={null}
        onDismissReplanError={vi.fn()}
        onRetryReplan={vi.fn()}
        onReplan={vi.fn()}
        onOpenVerify={vi.fn()}
        onStartNextDay={onStartNextDay}
        onOpenRoadmap={vi.fn()}
      />
    );

    const nextDayBtns = screen.getAllByRole("button", { name: /Start Day 2/i });
    expect(nextDayBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(nextDayBtns[0]);
    expect(onStartNextDay).toHaveBeenCalledTimes(1);
  });

  it("renders RoadmapModal with numbered zigzag months, expands month -> week -> daily themes, and closes on Escape", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["Python", "SQL"],
      includeProjects: true,
      includeHackathons: true,
      durationMonths: 3,
      weeklyHours: 8,
      level: 1,
    });
    const onClose = vi.fn();
    const onEditRoadmap = vi.fn();

    render(
      <RoadmapModal
        roadmap={roadmap}
        onClose={onClose}
        onOpenWeek={vi.fn()}
        onEditRoadmap={onEditRoadmap}
      />
    );

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("01")).toBeTruthy();
    expect(screen.getByText("02")).toBeTruthy();
    expect(screen.getByText("03")).toBeTruthy();

    // Month 1 is expanded by default (current month); toggle Month 2 to verify expansion
    fireEvent.click(screen.getByRole("button", { name: /Month 2/i }));
    expect(screen.getByText(/Week 5/i)).toBeTruthy();

    // Click Week 1 to show milestone and daily-task themes
    fireEvent.click(screen.getByRole("button", { name: /Week 1/i }));
    expect(screen.getByText(/Daily themes/i)).toBeTruthy();

    // Edit roadmap link
    fireEvent.click(screen.getByRole("button", { name: /Edit roadmap/i }));
    expect(onEditRoadmap).toHaveBeenCalledTimes(1);

    // Escape dismisses
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders LighterChooserModal with Option A (Automatic) and Option B (Let me choose) live preview", () => {
    const roadmap = buildRoadmapOutline({
      topics: ["DSA"],
      includeProjects: true,
      includeHackathons: false,
      durationMonths: 3,
      weeklyHours: 8,
      level: 2,
    });
    const sprint = projectActiveSprint(
      roadmap,
      AARAV_DEMO_SPRINT,
      AARAV_DEMO_PROFILE
    );
    const onApplyCustom = vi.fn();

    render(
      <LighterChooserModal
        roadmap={roadmap}
        sprint={sprint}
        onClose={vi.fn()}
        onApplyAuto={vi.fn()}
        onApplyCustom={onApplyCustom}
      />
    );

    expect(screen.getByRole("tab", { name: /Automatic/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Let me choose/i }));

    fireEvent.click(screen.getByRole("button", { name: /Task is too hard/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Reduce number of tasks/i })
    );

    // Live preview line shows "<N> tasks, <M> min to <N2> tasks, <M2> min"
    expect(screen.getByText(/tasks,.*min to .*tasks,.*min/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Apply changes/i }));
    expect(onApplyCustom).toHaveBeenCalledWith(
      "too_hard",
      expect.arrayContaining(["shorten_durations", "reduce_count"]),
      ""
    );
  });
});
