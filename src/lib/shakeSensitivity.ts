export const SHAKE_SENSITIVITIES = ["low", "medium", "high"] as const;

export type ShakeSensitivity = (typeof SHAKE_SENSITIVITIES)[number];

export interface ShakeSensitivityConfig {
  label: string;
  /** Acceleration magnitude (m/s², gravity included) a shake must exceed. */
  threshold: number;
  /** Time between rerolls; the loader is shown for exactly this long. */
  minGapMs: number;
}

export const DEFAULT_SHAKE_SENSITIVITY: ShakeSensitivity = "medium";

/** Below this magnitude (m/s²) the phone counts as still. */
export const SETTLE_THRESHOLD = 12;
/** Consecutive still samples (about 170ms at 60Hz) that end a shake. */
export const SETTLE_SAMPLES = 10;

/** Thresholds must stay above `SETTLE_THRESHOLD`. */
export const SHAKE_SENSITIVITY_CONFIG: Record<ShakeSensitivity, ShakeSensitivityConfig> = {
  low: { label: "Low", threshold: 24, minGapMs: 1400 },
  medium: { label: "Medium", threshold: 18, minGapMs: 1200 },
  high: { label: "High", threshold: 14, minGapMs: 1000 },
};

export function parseShakeSensitivity(value: unknown): ShakeSensitivity {
  return SHAKE_SENSITIVITIES.find((level) => level === value) ?? DEFAULT_SHAKE_SENSITIVITY;
}
