import { expect, test } from "@playwright/test";
import { credits, playOneRound, settle } from "./helpers";

test.describe("Robo Delivery", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/game.html");
    await expect(page.locator("[data-board] canvas")).toBeVisible();
  });

  test("starts with demo credits and a visible demo label", async ({ page }) => {
    await expect(page.locator("[data-balance]")).toHaveText("1,000.00");
    await expect(page.locator(".demo-strip")).toContainText("virtual credits");
  });

  test("a round takes the stake and cashing out pays stake × multiplier", async ({ page }) => {
    await page.locator("[data-difficulty] [data-id=easy]").click();
    const stake = Number((await page.locator("[data-stake]").inputValue()).replace(/[^\d.]/g, ""));
    expect(stake).toBeGreaterThan(0);
    await page.locator("[data-play]").click();
    await settle(page);
    test.skip(await page.locator("[data-running]").isHidden(), "robot was hit on lane 1 (4% chance) — nothing to cash out");

    const expected = await credits(page, "[data-cashout-amount]");
    await page.locator("[data-cashout]").click();
    await expect(page.locator("[data-toast]")).toContainText("Cashed out");
    await expect(page.locator("[data-toast]")).toContainText("Demo result");
    await expect.poll(() => credits(page, "[data-balance]")).toBeCloseTo(1000 - stake + expected, 2);
  });

  test("the robot can get hit and the stake is lost", async ({ page }) => {
    await page.locator("[data-difficulty] [data-id=extreme]").click();
    let crashed = false;
    for (let round = 0; round < 15 && !crashed; round++) {
      await page.locator("[data-play]").click();
      await settle(page);
      while (await page.locator("[data-running]").isVisible()) {
        await page.locator("[data-go]").click();
        await settle(page);
      }
      crashed = (await page.locator("[data-toast-title]").textContent()) === "Crash!";
      await expect(page.locator("[data-play]")).toBeEnabled({ timeout: 10_000 });
    }
    expect(crashed).toBe(true);
    await expect(page.locator("[data-toast-amount]")).toContainText("−");
  });

  test("shows the simulated bonus after two rounds, once", async ({ page }) => {
    await playOneRound(page);
    await expect(page.locator("dialog[data-modal=bonus]")).toBeHidden();
    await playOneRound(page);

    const dialog = page.locator("dialog[data-modal=bonus]");
    await expect(dialog).toBeVisible({ timeout: 5_000 });
    await expect(dialog).toContainText("You've won a bonus");
    await expect(dialog).toContainText("Simulated bonus");
    await expect(dialog).toContainText("Not real money");

    const before = await credits(page, "[data-balance]");
    await dialog.getByRole("button", { name: "Claim Bonus" }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => credits(page, "[data-balance]")).toBeCloseTo(before + 500, 2);

    await playOneRound(page);
    await page.waitForTimeout(1200);
    await expect(dialog).toBeHidden();
  });

  test("difficulty and stake are locked during a round", async ({ page }) => {
    await page.locator("[data-difficulty] [data-id=easy]").click();
    await page.locator("[data-play]").click();
    await settle(page);
    test.skip(await page.locator("[data-running]").isHidden(), "round ended on lane 1");
    await expect(page.locator("[data-difficulty] [data-id=hard]")).toBeDisabled();
    await expect(page.locator("[data-stake]")).toBeDisabled();
  });

  test("balance survives a reload", async ({ page }) => {
    await playOneRound(page);
    const after = await credits(page, "[data-balance]");
    await page.reload();
    await expect.poll(() => credits(page, "[data-balance]")).toBeCloseTo(after, 2);
  });

  test("how-to-play lists all difficulty levels", async ({ page }) => {
    await page.locator("[data-open=howto]").click();
    const dialog = page.locator("dialog[data-modal=howto]");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("[data-levels] tr")).toHaveCount(5);
  });
});
