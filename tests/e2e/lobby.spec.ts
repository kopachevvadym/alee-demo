import { expect, test } from "@playwright/test";

test.describe("lobby", () => {
  test("shows the demo notice and a demo balance, with no sign-up or payment forms", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".demo-strip")).toContainText("Demo mode");
    await expect(page.locator("[data-balance]")).toHaveText("1,000.00");
    await expect(page.locator("form, input[type=password], input[autocomplete^=cc-]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /deposit|sign up|register/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /deposit|sign up|register/i })).toHaveCount(0);
  });

  test("filters games by category and search", async ({ page }) => {
    await page.goto("/");
    await page.locator("[data-tabs] [data-cat=slots]").click();
    await expect(page.locator("[data-count]")).toHaveText("4 games");
    await page.locator("[data-tabs] [data-cat=all]").click();
    await page.locator("[data-search]").fill("robo");
    await expect(page.locator("[data-grid] .card")).toHaveCount(1);
    await page.locator("[data-search]").fill("nothing-like-this");
    await expect(page.locator("[data-empty]")).toBeVisible();
  });

  test("opens the game from its card", async ({ page }) => {
    await page.goto("/");
    await page.locator("[data-grid] a.card").first().click();
    await expect(page).toHaveURL(/game\.html/);
    await expect(page.locator("[data-board] canvas")).toBeVisible();
  });

  test("placeholder games explain they are not playable", async ({ page }) => {
    await page.goto("/");
    await page.locator("[data-grid] [data-soon]").first().click();
    await expect(page.locator("[data-snack]")).toContainText("placeholder");
  });

  test("switches brand from the URL", async ({ page }) => {
    await page.goto("/?brand=volt");
    await expect(page.locator(".top [data-brand-name]")).toHaveText("volt");
    await expect(page.locator("[data-balance]")).toHaveText("2,500.00");
    const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--c-primary").trim());
    expect(primary.toUpperCase()).toBe("#C6FF3D");
  });

  test("mobile menu opens and closes", async ({ page, isMobile }) => {
    test.skip(!isMobile, "drawer only exists on small screens");
    await page.goto("/");
    await page.locator("[data-menu]").click();
    await expect(page.locator("body")).toHaveClass(/menu-open/);
    await page.locator("[data-scrim]").click({ position: { x: 360, y: 400 } });
    await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  });
});
