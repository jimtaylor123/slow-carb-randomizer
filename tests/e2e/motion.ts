import type { Page } from "@playwright/test";

/** Sends motion samples: `x` m/s² of sideways movement on top of gravity. */
export async function sendMotion(page: Page, x: number, samples = 1) {
  await page.evaluate(
    ({ x, samples }) => {
      for (let i = 0; i < samples; i++) {
        const event = new Event("devicemotion");
        Object.defineProperty(event, "accelerationIncludingGravity", {
          value: { x, y: 0, z: 9.81 },
        });
        window.dispatchEvent(event);
      }
    },
    { x, samples },
  );
}
