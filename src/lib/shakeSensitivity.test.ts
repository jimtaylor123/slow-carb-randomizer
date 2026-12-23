import { describe, expect, it } from "vitest";
import { createShakeDetector } from "./shakeDetector";
import {
  SETTLE_SAMPLES,
  SETTLE_THRESHOLD,
  SHAKE_SENSITIVITIES,
  SHAKE_SENSITIVITY_CONFIG,
  parseShakeSensitivity,
  type ShakeSensitivity,
} from "./shakeSensitivity";

/** Replays 60Hz samples: rest, a shake that ramps up, then rest, repeated. */
function countFires(
  level: ShakeSensitivity,
  peak: number,
  { shakes = 3, shakeMs = 1000, restMs = 2000, hz = 4 } = {},
): number {
  let time = 0;
  const { threshold, minGapMs } = SHAKE_SENSITIVITY_CONFIG[level];
  const detect = createShakeDetector({
    threshold,
    minGapMs,
    settleThreshold: SETTLE_THRESHOLD,
    settleSamples: SETTLE_SAMPLES,
    now: () => time,
  });
  let fires = 0;
  const periodMs = shakeMs + restMs;
  for (let i = 0; (i * 1000) / 60 < shakes * periodMs; i++) {
    time = (i * 1000) / 60;
    const t = ((time % periodMs) - restMs) / 1000;
    const envelope = t > 0 && t < shakeMs / 1000 ? Math.min(1, t / 0.15) : 0;
    const shake = peak * envelope * Math.sin(2 * Math.PI * hz * t);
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

  it.each([2, 3, 5])("one long %iHz shake fires only once", (hz) => {
    for (const level of SHAKE_SENSITIVITIES) {
      expect(countFires(level, 30, { shakes: 1, shakeMs: 5000, hz }), level).toBe(1);
    }
  });

  it("a second shake soon after the loader ends is not ignored", () => {
    for (const level of SHAKE_SENSITIVITIES) {
      const restMs = SHAKE_SENSITIVITY_CONFIG[level].minGapMs - 300;
      expect(countFires(level, 30, { shakeMs: 500, restMs }), level).toBe(3);
    }
  });

  it("accepts known levels and falls back to medium", () => {
    expect(SHAKE_SENSITIVITIES.map(parseShakeSensitivity)).toEqual(["low", "medium", "high"]);
    for (const bad of [null, undefined, "extreme", "toString", 18, {}]) {
      expect(parseShakeSensitivity(bad)).toBe("medium");
    }
  });
});
