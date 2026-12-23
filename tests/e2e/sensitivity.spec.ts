import { expect, test, type Page } from "@playwright/test";

const meal = (page: Page) => page.locator("p.font-medium").allTextContents();

/** Magnitude is about 15.5 m/s²: above High (14), below Medium (18). */
async function gentleShake(page: Page) {
  await page.evaluate(() => {
    const event = new Event("devicemotion");
    Object.defineProperty(event, "accelerationIncludingGravity", {
      value: { x: 12, y: 0, z: 9.81 },
    });
    window.dispatchEvent(event);
  });
}

test("shake sensitivity persists and changes what counts as a shake", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /like & save/i })).toBeVisible();
  const before = await meal(page);
  await gentleShake(page);
  await page.waitForTimeout(300);
  expect(await meal(page)).toEqual(before);

  await page.goto("/settings");
  await expect(page.getByRole("radio", { name: "Medium" })).toBeChecked();
  await page.getByText("High", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "High" })).toBeChecked();
  await page.reload();
  await expect(page.getByRole("radio", { name: "High" })).toBeChecked();

  await page.getByRole("link", { name: "Shake" }).click();
  await expect(page.getByRole("button", { name: /like & save/i })).toBeVisible();
  const beforeHigh = await meal(page);
  await gentleShake(page);
  await expect.poll(() => meal(page)).not.toEqual(beforeHigh);

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: /reset all data/i }).click();
  await expect(page.getByRole("radio", { name: "Medium" })).toBeChecked();
});
