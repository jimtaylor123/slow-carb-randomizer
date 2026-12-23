"use client";

import { useState } from "react";
import type { MealOptions } from "@/lib/foods";
import { DEFAULT_MEAL_OPTIONS } from "@/lib/foods";
import {
  DEFAULT_SHAKE_SENSITIVITY,
  SHAKE_SENSITIVITIES,
  SHAKE_SENSITIVITY_CONFIG,
  type ShakeSensitivity,
} from "@/lib/shakeSensitivity";
import * as storage from "@/lib/storage";
import { useHydrated } from "@/hooks/useHydrated";
import BottomNav from "@/components/BottomNav";

type ToggleKey = keyof MealOptions;

interface HydratedSettings {
  settings: MealOptions;
  sound: boolean;
  shakeSensitivity: ShakeSensitivity;
}

const DEFAULT_HYDRATED: HydratedSettings = {
  settings: DEFAULT_MEAL_OPTIONS,
  sound: true,
  shakeSensitivity: DEFAULT_SHAKE_SENSITIVITY,
};

const TOGGLES: { key: ToggleKey; label: string; hint: string }[] = [
  {
    key: "includeFermented",
    label: "Fermented foods",
    hint: "Kimchi, sauerkraut, dill pickles",
  },
  {
    key: "includeHerbSpice",
    label: "Herbs & spices",
    hint: "Garlic, ginger, cumin, chili…",
  },
  {
    key: "includeFat",
    label: "Healthy fats",
    hint: "Olive oil, ghee, guacamole, nuts",
  },
  {
    key: "showCalories",
    label: "Show calorie estimates",
    hint: "Rough per-serving approximations",
  },
];

function ToggleRow({
  label,
  hint,
  checked,
  onToggle,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
    >
      <span>
        <span className="block text-sm font-medium text-zinc-100">{label}</span>
        <span className="block text-xs text-zinc-500">{hint}</span>
      </span>
      <span
        aria-hidden
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-zinc-700"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export default function Settings() {
  const [hydrated, mounted] = useHydrated(
    () => ({
      settings: storage.loadSettings(),
      sound: storage.loadSoundEnabled(),
      shakeSensitivity: storage.loadShakeSensitivity(),
    }),
    DEFAULT_HYDRATED,
  );
  const [settings, setSettings] = useState<MealOptions | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean | null>(null);
  const [sensitivity, setSensitivity] = useState<ShakeSensitivity | null>(null);

  if (mounted && settings === null) {
    setSettings(hydrated.settings);
  }
  if (mounted && soundEnabled === null) {
    setSoundEnabled(hydrated.sound);
  }
  if (mounted && sensitivity === null) {
    setSensitivity(hydrated.shakeSensitivity);
  }

  const current = settings ?? DEFAULT_MEAL_OPTIONS;
  const soundOn = soundEnabled ?? true;
  const currentSensitivity = sensitivity ?? DEFAULT_SHAKE_SENSITIVITY;
  const sensitivityConfig = SHAKE_SENSITIVITY_CONFIG[currentSensitivity];

  const update = (key: ToggleKey) => {
    setSettings((value) => {
      if (!value) return value;
      const next = { ...value, [key]: !value[key] };
      storage.saveSettings(next);
      return next;
    });
  };

  const toggleSound = () => {
    setSoundEnabled((value) => {
      const next = !(value ?? true);
      storage.saveSoundEnabled(next);
      return next;
    });
  };

  const updateSensitivity = (next: ShakeSensitivity) => {
    storage.saveShakeSensitivity(next);
    setSensitivity(next);
  };

  const resetData = () => {
    storage.clearAllData();
    setSettings(DEFAULT_MEAL_OPTIONS);
    setSoundEnabled(true);
    setSensitivity(DEFAULT_SHAKE_SENSITIVITY);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950 text-zinc-100">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-8 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <h1 className="text-xl font-bold tracking-tight">Settings</h1>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Meal options
          </h2>
          {!mounted ? (
            <div className="h-48 animate-pulse rounded-2xl bg-zinc-900" />
          ) : (
            <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
              {TOGGLES.map((toggle) => (
                <ToggleRow
                  key={toggle.key}
                  label={toggle.label}
                  hint={toggle.hint}
                  checked={current[toggle.key]}
                  onToggle={() => update(toggle.key)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Feedback
          </h2>
          <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
            <ToggleRow
              label="Sound effects"
              hint="Rattle on shake, pop on new meals"
              checked={soundOn}
              onToggle={toggleSound}
            />
            <fieldset className="px-4 py-3">
              <legend className="float-left text-sm font-medium text-zinc-100">
                Shake sensitivity
              </legend>
              <p className="clear-both text-xs text-zinc-500">
                Triggers above {sensitivityConfig.threshold} m/s² of movement (a still phone reads
                about 10), at most every {sensitivityConfig.minGapMs / 1000} s. Pick High if shakes
                are missed, Low if it rerolls by accident.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-zinc-950 p-1">
                {SHAKE_SENSITIVITIES.map((level) => (
                  <label
                    key={level}
                    className="relative cursor-pointer rounded-lg py-2 text-center text-sm font-medium text-zinc-400 transition-colors has-checked:bg-emerald-500 has-checked:text-zinc-950 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-emerald-300"
                  >
                    <input
                      type="radio"
                      name="shake-sensitivity"
                      value={level}
                      checked={currentSensitivity === level}
                      onChange={() => updateSensitivity(level)}
                      className="sr-only"
                    />
                    {SHAKE_SENSITIVITY_CONFIG[level].label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Data
          </h2>
          <button
            type="button"
            onClick={resetData}
            className="w-full rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-left text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10"
          >
            Reset all data
            <span className="block text-xs font-normal text-zinc-500">
              Clears saved meals, history and settings on this device.
            </span>
          </button>
        </section>

        <p className="text-xs leading-relaxed text-zinc-600">
          Everything is stored locally on this device — no accounts, no servers.
          Calorie figures are rough approximations and not medical advice.
        </p>
      </main>

      <BottomNav savedCount={0} />
    </div>
  );
}
