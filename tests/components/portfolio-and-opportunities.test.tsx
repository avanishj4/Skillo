// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PortfolioView } from "@/components/PortfolioView";
import type { PortfolioStore } from "@/lib/types";

afterEach(() => {
  cleanup();
});

const EMPTY_STORE: PortfolioStore = {
  version: 1,
  projects: [],
  hackathons: [],
};

describe("Skillo v4 PortfolioView (Projects + Hackathons + validation)", () => {
  it("renders empty state with one clear CTA, limits default visible fields to <= 3, and reveals rest under More details", () => {
    const onAddProject = vi.fn();

    render(
      <PortfolioView
        portfolio={EMPTY_STORE}
        onAddProject={onAddProject}
        onUpdateProject={vi.fn()}
        onDeleteProject={vi.fn()}
        onAddHackathon={vi.fn()}
        onUpdateHackathon={vi.fn()}
        onDeleteHackathon={vi.fn()}
      />
    );

    // Empty state CTA
    fireEvent.click(screen.getByRole("button", { name: /Add project/i }));

    // <= 3 primary fields visible initially (Title, One-line summary, Status)
    expect(screen.getByLabelText(/Project title/i)).toBeTruthy();
    expect(screen.getByLabelText(/One-line summary/i)).toBeTruthy();
    expect(screen.getByLabelText(/Status/i)).toBeTruthy();
    expect(screen.queryByLabelText(/GitHub repo link/i)).toBeNull();

    // Expand "More details"
    fireEvent.click(screen.getByRole("button", { name: /More details/i }));
    expect(screen.getByLabelText(/GitHub repo link/i)).toBeTruthy();

    // Invalid GitHub URL shows friendly inline error
    fireEvent.change(screen.getByLabelText(/Project title/i), {
      target: { value: "DSA Visualizer" },
    });
    fireEvent.change(screen.getByLabelText(/One-line summary/i), {
      target: { value: "Step-by-step graph traversal tool" },
    });
    fireEvent.change(screen.getByLabelText(/GitHub repo link/i), {
      target: { value: "https://example.com/not-github" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save project/i }));
    expect(screen.getByRole("alert").textContent).toMatch(/github\.com/i);
    expect(onAddProject).not.toHaveBeenCalled();

    // Valid GitHub URL saves project
    fireEvent.change(screen.getByLabelText(/GitHub repo link/i), {
      target: { value: "https://github.com/riya/dsa-viz" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save project/i }));
    expect(onAddProject).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "DSA Visualizer",
        repoUrl: "https://github.com/riya/dsa-viz",
      })
    );
  });

  it("supports Hackathons tab, manual addition, and deletion", () => {
    const onAddHackathon = vi.fn();
    const onDeleteHackathon = vi.fn();

    const storeWithHackathon: PortfolioStore = {
      version: 1,
      projects: [],
      hackathons: [
        {
          id: "h-1",
          name: "Smart India Hack",
          date: "2026-11-15",
          roleOrResult: "Top 10 finalist",
          projectBuilt: "Campus Queue",
          repoUrl: "https://github.com/riya/campus-queue",
          attachments: [],
          createdAt: "2026-11-15T10:00:00.000Z",
        },
      ],
    };

    render(
      <PortfolioView
        portfolio={storeWithHackathon}
        onAddProject={vi.fn()}
        onUpdateProject={vi.fn()}
        onDeleteProject={vi.fn()}
        onAddHackathon={onAddHackathon}
        onUpdateHackathon={vi.fn()}
        onDeleteHackathon={onDeleteHackathon}
      />
    );

    fireEvent.click(screen.getByRole("tab", { name: /Hackathons/i }));
    expect(screen.getByText("Smart India Hack")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Delete Smart India Hack/i }));
    expect(onDeleteHackathon).toHaveBeenCalledWith("h-1");

    fireEvent.click(screen.getByRole("button", { name: /Add hackathon/i }));
    fireEvent.change(screen.getByLabelText(/Hackathon name/i), {
      target: { value: "Buildathon 2026" },
    });
    fireEvent.change(screen.getByLabelText(/Role or result/i), {
      target: { value: "Winner" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save hackathon/i }));
    expect(onAddHackathon).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Buildathon 2026",
        roleOrResult: "Winner",
      })
    );
  });
});
