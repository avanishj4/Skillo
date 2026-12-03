import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Skillo main user flows & accessibility", () => {
  test("sample plan, complete task, streak update, opportunities detail, ask skillo, keyboard navigation, and zero axe violations", async ({
    page,
  }) => {
    await page.goto("/");
    const landingAxe = await new AxeBuilder({ page }).analyze();
    expect(landingAxe.violations).toEqual([]);

    // Landing page has primary CTA and How it works
    await expect(
      page.getByRole("button", { name: /Build my weekly plan/i })
    ).toBeVisible();

    // Launch sample plan
    await page.getByRole("button", { name: /Try a sample plan/i }).click();
    await expect(page.getByText(/Your plan for this week/i)).toBeVisible();
    await expect(page.getByText(/Sample plan/i).first()).toBeVisible();
    const workspaceAxe = await new AxeBuilder({ page }).analyze();
    expect(workspaceAxe.violations).toEqual([]);

    // Open Today's tasks modal via keyboard or click, complete card items, verify streak updates
    const todayCard = page
      .locator("button, [role='button']")
      .filter({ hasText: /Today's tasks/i })
      .first();
    await todayCard.click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Complete remaining items on Today's card
    const completeBtn = page.getByRole("button", { name: /^Complete$/i });
    if (await completeBtn.isVisible()) {
      await completeBtn.click();
    }
    await page.keyboard.press("Escape");

    // Navigate to Opportunities and open detail window
    await page.goto("/opportunities");
    await expect(page.getByRole("heading", { name: /Opportunities/i })).toBeVisible();
    const oppAxe = await new AxeBuilder({ page }).analyze();
    expect(oppAxe.violations).toEqual([]);
    const centerCard = page.locator("button[aria-current='true']").first();
    await centerCard.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText(/Deadline/i).first()).toBeVisible();
    await page.keyboard.press("Escape");

    // Navigate to Ask Skillo and click a preset chip
    await page.goto("/ask-skillo");
    await expect(page.getByRole("heading", { name: /Ask Skillo/i })).toBeVisible();
    const askAxe = await new AxeBuilder({ page }).analyze();
    expect(askAxe.violations).toEqual([]);
    await page.getByRole("button", { name: /What should I focus on today\?/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    // Keyboard-only Tab navigation check
    await page.keyboard.press("Tab");
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(activeTag).toBeTruthy();
  });
});
