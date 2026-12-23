"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FOODS, type Meal, type MealOptions, DEFAULT_MEAL_OPTIONS } from "@/lib/foods";
import { generateMeal } from "@/lib/randomizer";
import { shareMeal } from "@/lib/share";
import * as storage from "@/lib/storage";
import * as sound from "@/lib/sound";
import {
  DEFAULT_SHAKE_SENSITIVITY,
  SHAKE_SENSITIVITY_CONFIG,
  type ShakeSensitivity,
} from "@/lib/shakeSensitivity";
import { useShake } from "@/hooks/useShake";
import { useHydrated } from "@/hooks/useHydrated";
import MealCard from "@/components/MealCard";
import BottomNav from "@/components/BottomNav";

interface HydratedState {
  shakeSensitivity: ShakeSensitivity;
  settings: MealOptions;
  history: string[];
  saved: Meal[];
}

interface LocalState {
  history: string[];
  saved: Meal[];
}

const EMPTY_STATE: HydratedState = {
  shakeSensitivity: DEFAULT_SHAKE_SENSITIVITY,
  settings: DEFAULT_MEAL_OPTIONS,
  history: [],
  saved: [],
};

export default function Generator() {
  const [hydrated, mounted] = useHydrated(
    () => ({
      shakeSensitivity: storage.loadShakeSensitivity(),
      settings: storage.loadSettings(),
      history: storage.loadHistory(),
      saved: storage.loadSavedMeals(),
    }),
    EMPTY_STATE,
  );

  const [local, setLocal] = useState<LocalState | null>(null);
  const [meal, setMeal] = useState<Meal | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unsupportedText, setUnsupportedText] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [rolling, setRolling] = useState(false);
  const rollTimerRef = useRef<number | null>(null);

  const noticeTimerRef = useRef<number | null>(null);
  const noticeTokenRef = useRef(0);
  const sharingRef = useRef(false);
  const [motionPrompted, setMotionPrompted] = useState(false);
  const motionPromptedRef = useRef(false);

  const flash = useCallback((message: string, duration: number) => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    const token = noticeTokenRef.current + 1;
    noticeTokenRef.current = token;
    setNotice(message);
    noticeTimerRef.current = window.setTimeout(() => {
      if (noticeTokenRef.current === token) setNotice(null);
    }, duration);
  }, []);

  // Populate local state once the real stored values are available.
  if (mounted && local === null) {
    setLocal({ history: hydrated.history, saved: hydrated.saved });
  }

  const settings = hydrated.settings;
  const history = local?.history ?? [];
  const savedMeals = local?.saved ?? [];

  // Generate the first meal once the real settings are available.
  if (mounted && meal === null) {
    setMeal(generateMeal({ foods: FOODS, options: settings, history }));
  }

  useEffect(
    () => () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    },
    [],
  );

  const rollMs = SHAKE_SENSITIVITY_CONFIG[hydrated.shakeSensitivity].minGapMs;

  // Shows the loader at once, then reveals the new meal when `useShake` unlocks.
  const reroll = useCallback(() => {
    if (!local || rollTimerRef.current !== null) return;
    const next = generateMeal({
      foods: FOODS,
      options: settings,
      history: [meal ? meal.id : "", ...local.history],
    });
    sound.playRattle();
    setUnsupportedText(null);
    setRolling(true);
    rollTimerRef.current = window.setTimeout(() => {
      rollTimerRef.current = null;
      const nextHistory = storage.pushHistory(local.history, next.id);
      setMeal(next);
      setLocal((current) => current && { ...current, history: nextHistory });
      setRolling(false);
      sound.playPop();
    }, rollMs);
  }, [settings, meal, local, rollMs]);

  const { trigger, requestMotionPermission, motionPermissionSupported } = useShake(
    reroll,
    mounted,
    hydrated.shakeSensitivity,
  );

  const handlePotTap = useCallback(() => {
    sound.unlock();
    trigger();
    if (!motionPermissionSupported || motionPromptedRef.current) return;
    motionPromptedRef.current = true;
    setMotionPrompted(true);
    void requestMotionPermission()
      .then((granted) =>
        flash(
          granted ? "Motion on — now shake to reroll" : "Motion blocked — tap the pot to roll",
          2000,
        ),
      )
      .catch(() => flash("Motion blocked — tap the pot to roll", 2000));
  }, [trigger, flash, requestMotionPermission, motionPermissionSupported]);

  const toggleSave = useCallback(() => {
    if (!meal || !local) return;
    const next = storage.toggleSavedMeal(local.saved, meal);
    storage.saveSavedMeals(next);
    setLocal({ ...local, saved: next });
    flash("Saved to your meals 💚", 800);
  }, [meal, local, flash]);

  const share = useCallback(async () => {
    if (!meal || sharingRef.current) return;
    sharingRef.current = true;
    setSharing(true);
    setUnsupportedText(null);
    try {
      const outcome = await shareMeal(meal, { showCalories: settings.showCalories });
      if (outcome.method === "clipboard") {
        flash("Meal copied to clipboard 💚", 2000);
      } else if (outcome.method === "unsupported") {
        setUnsupportedText(outcome.text);
      }
    } finally {
      sharingRef.current = false;
      setSharing(false);
    }
  }, [meal, settings.showCalories, flash]);

  const savedIds = savedMeals.map((m) => m.id);
  const isSaved = meal !== null && savedIds.includes(meal.id);

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950 text-zinc-100">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 px-4 pb-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Slow Carb<span className="text-emerald-400"> Randomizer</span>
            </h1>
            <p className="text-xs text-zinc-500">Shake to cook something new</p>
          </div>
          {mounted && meal && settings.showCalories && (
            <div
              className={`rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm font-semibold tabular-nums text-emerald-300 ${
                rolling ? "invisible" : ""
              }`}
            >
              ≈ {meal.calories} kcal
            </div>
          )}
        </header>

        <section className="flex flex-1 flex-col items-center justify-start gap-3">
          {!mounted || !meal ? (
            <div className="h-64 w-full animate-pulse rounded-2xl bg-zinc-900" />
          ) : (
            <div className="relative w-full" aria-busy={rolling}>
              {/* Kept in the layout while hidden so the controls below don't jump. */}
              <div className={rolling ? "invisible" : ""}>
                <MealCard meal={meal} showCalories={settings.showCalories} />
              </div>
              {rolling && (
                <div
                  role="status"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900"
                >
                  <span
                    aria-hidden
                    className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-700 border-t-emerald-400 motion-reduce:animate-pulse"
                  />
                  <p className="text-sm text-zinc-300">Cooking up a new meal…</p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handlePotTap}
              aria-disabled={rolling}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-4xl font-black text-zinc-950 shadow-lg shadow-emerald-500/30 transition active:scale-90 aria-disabled:opacity-50"
              aria-label="Generate a new meal (or shake your device)"
            >
              🍲
            </button>
            <p className="text-xs text-zinc-500">
              {mounted && motionPermissionSupported && !motionPrompted
                ? "Tap the pot to enable shake & reroll"
                : "Shake your device or tap the pot to reroll"}
            </p>
          </div>

          {mounted && meal && (
            <div className="flex w-full max-w-xs items-center gap-2">
              <button
                type="button"
                onClick={toggleSave}
                disabled={rolling}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  isSaved
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {isSaved ? "Saved" : "Like & save"}
                <span aria-hidden>{isSaved ? "❤️" : "🤍"}</span>
              </button>
              <button
                type="button"
                onClick={share}
                disabled={sharing || rolling}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Share this meal"
              >
                Share
                <span aria-hidden>📤</span>
              </button>
            </div>
          )}

          {unsupportedText && (
            <div className="w-full max-w-xs rounded-xl border border-zinc-800 bg-zinc-900 p-3">
              <p className="mb-2 text-xs text-zinc-400">
                Your browser can&rsquo;t open the share sheet — copy the text below:
              </p>
              <p className="select-all whitespace-pre-wrap text-sm text-zinc-100">
                {unsupportedText}
              </p>
            </div>
          )}
        </section>

        {notice && (
          <p className="text-center text-xs text-emerald-400">{notice}</p>
        )}
      </main>

      <BottomNav savedCount={savedMeals.length} />
    </div>
  );
}
