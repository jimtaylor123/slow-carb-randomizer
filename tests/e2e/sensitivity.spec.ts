import { expect, test, type Page } from "@playwright/test";
import { sendMotion } from "./motion";

const meal = (page: Page) => page.locator("p.font-medium").allTextContents();

/** Magnitude is about 15.5 m/s²: above High (14), below Medium (18). */
const gentleShake = (page: Page) => sendMotion(page, 12);

test("shake sensitivity persists and changes what counts as a shake", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /like & save/i })).toBeVisible();
  const before = await meal(page);
  await gentleShake(page);
  await page.waitForTimeout(300);
  await expect(page.getByRole("status")).toBeHidden();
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
