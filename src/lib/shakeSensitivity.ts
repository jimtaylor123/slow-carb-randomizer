export const SHAKE_SENSITIVITIES = ["low", "medium", "high"] as const;

export type ShakeSensitivity = (typeof SHAKE_SENSITIVITIES)[number];

export interface ShakeSensitivityConfig {
  label: string;
  /** Acceleration magnitude (m/s², gravity included) a shake must exceed. */
  threshold: number;
  /** Minimum time between two shakes. */
  minGapMs: number;
}

export const DEFAULT_SHAKE_SENSITIVITY: ShakeSensitivity = "medium";

/** Thresholds must stay above the 12 m/s² settle threshold in `useShake`. */
export const SHAKE_SENSITIVITY_CONFIG: Record<ShakeSensitivity, ShakeSensitivityConfig> = {
  low: { label: "Low", threshold: 24, minGapMs: 2200 },
  medium: { label: "Medium", threshold: 18, minGapMs: 1800 },
  high: { label: "High", threshold: 14, minGapMs: 1400 },
};

export function parseShakeSensitivity(value: unknown): ShakeSensitivity {
  return SHAKE_SENSITIVITIES.find((level) => level === value) ?? DEFAULT_SHAKE_SENSITIVITY;
}
