import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Skillo v4 full user flow", () => {
  test("onboarding -> Build your roadmap -> roadmap popup -> Start Day 2 -> Make it lighter both ways -> Portfolio -> Opportunities picker", async ({
    page,
  }) => {
    await page.goto("/");

    // Start onboarding
    await page.getByRole("button", { name: /Build my weekly plan/i }).click();

    // 1. Name
    await page.getByPlaceholder(/Aarav/i).fill("Riya");
    await page.getByRole("button", { name: /^Next$/i }).click();

    // 2. Stream
    await page.getByRole("button", { name: /Core Engineering/i }).click();
    await page.getByRole("button", { name: /^Next$/i }).click();

    // 3. Goal
    await page.getByRole("button", { name: /^Next$/i }).click();

    // 4. Multi-select topics + tracks
    await page.getByRole("button", { name: "DSA", exact: true }).click();
    await page.getByRole("button", { name: "C++", exact: true }).click();
    await page.getByRole("button", { name: /Hackathons/i }).click();
    await page.getByRole("button", { name: /^Next$/i }).click();

    // 5. Duration (6 months preset -> ~190 hours caption)
    await page.getByRole("button", { name: "6 months" }).click();
    await expect(
      page.getByText("6 months, 8 hrs/week, about 190 hours in total")
    ).toBeVisible();
    await page.getByRole("button", { name: /^Next$/i }).click();

    // 6. Weekly hours -> Finish
    await expect(
      page.getByText("6 months, 8 hrs/week, about 190 hours in total")
    ).toBeVisible();
    await page.getByRole("button", { name: /^Finish$/i }).click();

    // 7. Adaptive skill check (answer up to 5 questions)
    for (let i = 0; i < 6; i++) {
      const buildBtn = page.getByRole("button", {
        name: /Build your roadmap/i,
      });
      if (await buildBtn.isVisible().catch(() => false)) break;
      const idkBtn = page.getByRole("button", { name: /I don't know/i });
      if (!(await idkBtn.isVisible().catch(() => false))) break;
      await idkBtn.click();
      await page.getByRole("button", { name: /Continue/i }).click();
    }

    // 8. Build your roadmap -> opens Roadmap popup automatically
    await page.getByRole("button", { name: /Build your roadmap/i }).click();
    const roadmapDialog = page.getByRole("dialog");
    await expect(roadmapDialog).toBeVisible({ timeout: 15_000 });
    await expect(roadmapDialog.getByText("Your roadmap")).toBeVisible();
    await expect(roadmapDialog.getByText("01")).toBeVisible();
    await expect(roadmapDialog.getByText("06")).toBeVisible();

    const roadmapAxe = await new AxeBuilder({ page }).analyze();
    expect(roadmapAxe.violations).toEqual([]);

    // Expand Month 2 -> Week 5 -> verify lazy themes appear, then close via Escape
    await roadmapDialog.getByRole("button", { name: /Month 2/i }).click();
    await expect(roadmapDialog.getByText(/Week 5/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(roadmapDialog).toBeHidden();

    // 9. Complete Day 1 tasks via Today's tasks modal -> Start Day 2 on Home
    const todayCard = page
      .locator("button, [role='button']")
      .filter({ hasText: /Today's tasks/i })
      .first();
    await todayCard.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /^Complete$/i }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.getByRole("button", { name: /Start Day 2/i }).first().click();
    await expect(page.getByText(/Day 2/i).first()).toBeVisible();

    // 10. Make it lighter: Option A (Automatic) + Undo, then Option B (Let me choose)
    await page.getByRole("button", { name: /Make it lighter/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /Apply automatic/i }).click();
    await expect(page.getByRole("button", { name: /Undo/i })).toBeVisible();
    await page.getByRole("button", { name: /Undo/i }).click();

    await page.getByRole("button", { name: /Make it lighter/i }).first().click();
    await page.getByRole("tab", { name: /Let me choose/i }).click();
    await page.getByRole("button", { name: /Task is too hard/i }).click();
    await page
      .getByRole("button", { name: /Swap hard tasks for easier ones/i })
      .click();
    await expect(page.getByText(/tasks,.*min to .*tasks,.*min/i)).toBeVisible();
    await page.getByRole("button", { name: /Apply changes/i }).click();
    await expect(page.getByRole("button", { name: /Undo/i })).toBeVisible();

    // 11. My Progress -> Portfolio -> Add Project & Add Hackathon
    await page.goto("/progress");
    await page.getByRole("tab", { name: /Portfolio/i }).click();
    await page.getByRole("button", { name: /Add project/i }).click();
    await page.getByLabel(/Project title/i).fill("Graph Path Finder");
    await page.getByLabel(/One-line summary/i).fill("BFS/DFS visualizer in C++");
    await page.getByRole("button", { name: /More details/i }).click();
    await page
      .getByLabel(/GitHub repo link/i)
      .fill("https://github.com/riya/graph-path-finder");
    await page.getByRole("button", { name: /Save project/i }).click();
    await expect(page.getByText("Graph Path Finder")).toBeVisible();

    await page.getByRole("tab", { name: /Hackathons/i }).click();
    await page.getByRole("button", { name: /Add hackathon/i }).click();
    await page.getByLabel(/Hackathon name/i).fill("Campus Build 2026");
    await page.getByLabel(/Role or result/i).fill("Finalist");
    await page.getByRole("button", { name: /Save hackathon/i }).click();
    await expect(page.getByText("Campus Build 2026")).toBeVisible();

    // 12. Opportunities -> Use from portfolio
    await page.goto("/opportunities");
    const centerCard = page.locator("button[aria-current='true']").first();
    await centerCard.click();
    await expect(page.getByText(/Use from portfolio/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Copy repo link/i })
    ).toBeVisible();
    await page.keyboard.press("Escape");
  });
});
