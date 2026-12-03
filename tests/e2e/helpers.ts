import { expect, type Page } from "@playwright/test";

/** Reads a formatted credit amount ("1,234.50") from the page. */
export async function credits(page: Page, selector: string): Promise<number> {
  const text = (await page.locator(selector).first().textContent()) ?? "";
  return Number(text.replace(/[^\d.-]/g, ""));
}

/** Waits until the current animation is over: either the round ended or Go is clickable again. */
export async function settle(page: Page) {
  await expect
    .poll(async () => (await page.locator("[data-running]").isHidden()) || (await page.locator("[data-go]").isEnabled()), {
      timeout: 10_000,
    })
    .toBe(true);
}

/** Plays one round: start, then cash out if the robot survived the first lane. */
export async function playOneRound(page: Page) {
  await page.locator("[data-play]").click();
  await settle(page);
  if (await page.locator("[data-running]").isVisible()) {
    await page.locator("[data-cashout]").click();
  }
  await expect(page.locator("[data-play]")).toBeVisible();
  await expect(page.locator("[data-play]")).toBeEnabled({ timeout: 10_000 });
}
