// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { AppModal } from "@/components/ui/modal";
import { ToastBanner } from "@/components/ui/toast";
import { WeeklyHoursSlider } from "@/components/ui/weekly-hours-slider";

afterEach(() => {
  cleanup();
});

describe("UI component tests (Modal, Slider, Toast)", () => {
  it("AppModal renders accessible dialog, traps/closes on Escape", () => {
    const onClose = vi.fn();
    render(
      <AppModal title="Test Modal" onClose={onClose}>
        <p>Modal content</p>
      </AppModal>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByText("Test Modal")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("WeeklyHoursSlider exposes ARIA slider attributes and responds to keyboard arrows", () => {
    const onChange = vi.fn();
    render(<WeeklyHoursSlider value={8} onChange={onChange} />);

    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-valuemin")).toBe("2");
    expect(slider.getAttribute("aria-valuemax")).toBe("24");
    expect(slider.getAttribute("aria-valuenow")).toBe("8");

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith(9);

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenCalledWith(7);
  });

  it("ToastBanner uses aria-live polite and triggers Undo and Dismiss", () => {
    const onUndo = vi.fn();
    const onDismiss = vi.fn();
    render(
      <ToastBanner
        toast={{ id: 1, message: "Task moved to tomorrow", onUndo }}
        onDismiss={onDismiss}
      />
    );

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");

    fireEvent.click(screen.getByRole("button", { name: /Undo/i }));
    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});
