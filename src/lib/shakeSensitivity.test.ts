import { describe, expect, it } from "vitest";
import { createShakeDetector } from "./shakeDetector";
import {
  SHAKE_SENSITIVITIES,
  SHAKE_SENSITIVITY_CONFIG,
  parseShakeSensitivity,
  type ShakeSensitivity,
} from "./shakeSensitivity";

/** Replays 60Hz samples: 1s at rest, a 1s shake that ramps up, then 2s at rest. */
function countFires(level: ShakeSensitivity, peak: number, shakes = 3): number {
  let time = 0;
  const { threshold, minGapMs } = SHAKE_SENSITIVITY_CONFIG[level];
  const detect = createShakeDetector({
    threshold,
    minGapMs,
    settleThreshold: 12,
    settleSamples: 4,
    now: () => time,
  });
  let fires = 0;
  for (let i = 0; i < shakes * 240; i++) {
    time = (i * 1000) / 60;
    const t = (time % 4000) / 1000 - 1;
    const envelope = t > 0 && t < 1 ? Math.min(1, t / 0.15) : 0;
    const shake = peak * envelope * Math.sin(2 * Math.PI * 4 * t);
    if (detect(Math.hypot(9.81, shake))) fires++;
  }
  return fires;
}

describe("shake sensitivity", () => {
  it.each([
    { name: "rest", peak: 0, low: 0, medium: 0, high: 0 },
    { name: "gentle", peak: 12, low: 0, medium: 0, high: 3 },
    { name: "moderate", peak: 18, low: 0, medium: 3, high: 3 },
    { name: "hard", peak: 30, low: 3, medium: 3, high: 3 },
  ])("a gradual $name shake fires once per shake only at the right levels", (row) => {
    for (const level of SHAKE_SENSITIVITIES) {
      expect(countFires(level, row.peak), level).toBe(row[level]);
    }
  });

  it("accepts known levels and falls back to medium", () => {
    expect(SHAKE_SENSITIVITIES.map(parseShakeSensitivity)).toEqual(["low", "medium", "high"]);
    for (const bad of [null, undefined, "extreme", "toString", 18, {}]) {
      expect(parseShakeSensitivity(bad)).toBe("medium");
    }
  });
});
