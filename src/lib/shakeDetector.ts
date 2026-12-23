export interface ShakeDetectorOptions {
  threshold: number;
  minGapMs: number;
  settleSamples: number;
  settleThreshold?: number;
  now?: () => number;
}

export interface ShakeDetector {
  /** Feeds one motion sample; returns true when it registers a new shake. */
  (magnitude: number): boolean;
  /** Ignores shakes until the gap has passed and motion has settled. */
  disarm: () => void;
}

export function createShakeDetector(options: ShakeDetectorOptions): ShakeDetector {
  const settleThreshold = options.settleThreshold ?? options.threshold * 0.6;
  const now = options.now ?? Date.now;
  let isArmed = true;
  let calmStreak = options.settleSamples;
  let lastFireTime = Number.NEGATIVE_INFINITY;

  const disarm = () => {
    lastFireTime = now();
    isArmed = false;
    calmStreak = 0;
  };

  const detect = (magnitude: number): boolean => {
    const currentTime = now();

    if (
      !isArmed &&
      calmStreak >= options.settleSamples &&
      currentTime - lastFireTime >= options.minGapMs
    ) {
      isArmed = true;
    }

    if (isArmed) {
      if (magnitude > options.threshold) {
        disarm();
        return true;
      }
      return false;
    }

    if (magnitude < settleThreshold) {
      calmStreak = Math.min(calmStreak + 1, options.settleSamples);
    } else {
      calmStreak = 0;
    }

    return false;
  };

  return Object.assign(detect, { disarm });
}
