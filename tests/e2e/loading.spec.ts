import { expect, test } from "@playwright/test";
import { sendMotion } from "./motion";

test("a shake shows the loader and further input is ignored until the meal appears", async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.goto("/");
  const loader = page.getByRole("status");
  const meal = page.locator("p.font-medium");
  const pot = page.getByLabel(/generate a new meal/i);
  await expect(meal.first()).toBeVisible();
  await page.clock.pauseAt(60_000);
  const history = () => page.evaluate(() => localStorage.getItem("scr:history"));

  await sendMotion(page, 25);
  await expect(loader).toBeVisible();
  await expect(meal.first()).toBeHidden();
  await expect(page.getByRole("button", { name: /like & save/i })).toBeDisabled();

  await page.clock.runFor(600);
  await sendMotion(page, 0, 12);
  await sendMotion(page, 25);
  // Playwright's click() would wait for aria-disabled to clear.
  await pot.dispatchEvent("click");
  expect(await history()).toBeNull();

  await page.clock.runFor(700);
  await expect(loader).toBeHidden();
  await expect(meal.first()).toBeVisible();
  expect(JSON.parse((await history()) ?? "[]")).toHaveLength(1);

  // The ignored shake must not trigger a reroll once the loader has gone.
  await sendMotion(page, 25);
  await expect(loader).toBeHidden();

  await sendMotion(page, 0, 12);
  await sendMotion(page, 25);
  await expect(loader).toBeVisible();
});
