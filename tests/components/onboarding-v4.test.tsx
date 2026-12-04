// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DiagnosticIntake } from "@/components/DiagnosticIntake";
import { FocusTopicSelector } from "@/components/FocusTopicSelector";
import { DurationSlider } from "@/components/ui/duration-slider";

afterEach(() => {
  cleanup();
});

describe("Skillo v4 onboarding: multi-select topics, tracks, and duration slider", () => {
  it("supports multi-select topics, custom add/remove, and optional Projects/Hackathons tracks", () => {
    const onTopicsChange = vi.fn();
    const onIncludeProjectsChange = vi.fn();
    const onIncludeHackathonsChange = vi.fn();

    render(
      <FocusTopicSelector
        stream="core-engineering"
        selectedTopics={["DSA"]}
        onTopicsChange={onTopicsChange}
        includeProjects={true}
        onIncludeProjectsChange={onIncludeProjectsChange}
        includeHackathons={false}
        onIncludeHackathonsChange={onIncludeHackathonsChange}
      />
    );

    // Selecting a second preset topic appends it (multi-select)
    fireEvent.click(screen.getByRole("button", { name: "C++" }));
    expect(onTopicsChange).toHaveBeenCalledWith(["DSA", "C++"]);

    // Adding a custom topic appends it
    const input = screen.getByPlaceholderText(/add a custom topic/i);
    fireEvent.change(input, { target: { value: "Rust" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/i }));
    expect(onTopicsChange).toHaveBeenCalledWith(["DSA", "Rust"]);

    // Toggling Hackathons track
    fireEvent.click(screen.getByRole("button", { name: /Hackathons/i }));
    expect(onIncludeHackathonsChange).toHaveBeenCalledWith(true);

    // Removing a selected chip
    fireEvent.click(screen.getByRole("button", { name: /Remove DSA/i }));
    expect(onTopicsChange).toHaveBeenCalledWith([]);
  });

  it("renders DurationSlider with 1, 3, 6, 9, 12 month stops and keyboard arrow stepping", () => {
    const onChange = vi.fn();
    render(<DurationSlider value={6} onChange={onChange} />);

    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-valuemin")).toBe("1");
    expect(slider.getAttribute("aria-valuemax")).toBe("12");
    expect(slider.getAttribute("aria-valuenow")).toBe("6");

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith(9);

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("walks onboarding steps: Topics -> Duration (with 3/6/12 presets) -> Hours (live total caption) -> Build your roadmap", () => {
    const onComplete = vi.fn();
    render(
      <DiagnosticIntake
        onComplete={onComplete}
        onLoadSampleScenario={vi.fn()}
      />
    );

    // Step 1: Name -> Next
    fireEvent.change(screen.getByPlaceholderText(/Aarav/i), {
      target: { value: "Riya" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    // Step 2: Stream -> Next
    fireEvent.click(screen.getByRole("button", { name: /Core Engineering/i }));
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    // Step 3: Goal -> Next
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    // Step 4: Multi-select Topics
    expect(screen.getByText(/What do you want to learn/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "DSA" }));
    fireEvent.click(screen.getByRole("button", { name: "C++" }));
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    // Step 5: Duration ("How long do you want to commit?")
    expect(screen.getByText(/How long do you want to commit/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "6 months" }));
    expect(
      screen.getByText("6 months, 8 hrs/week, about 190 hours in total")
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    // Step 6: Hours
    expect(screen.getByText(/How many hours can you give/i)).toBeTruthy();
    expect(
      screen.getByText("6 months, 8 hrs/week, about 190 hours in total")
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Finish/i }));

    // Answer up to 5 skill check questions to reach Result step
    for (let i = 0; i < 6; i++) {
      const btn = screen.queryByRole("button", { name: /Build your roadmap/i });
      if (btn) break;
      const idk = screen.queryByRole("button", { name: /I don't know/i });
      if (!idk) break;
      fireEvent.click(idk);
      fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
    }

    expect(
      screen.getByRole("button", { name: /Build your roadmap/i })
    ).toBeTruthy();
  });
});
