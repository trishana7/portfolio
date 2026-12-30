import { useSyncExternalStore } from "react";

import type { GameSlug } from "@/content/games";

const listeners = new Set<() => void>();
// Used when the browser blocks storage, so scores still last for the visit.
const fallback = new Map<GameSlug, number>();

function read(game: GameSlug) {
  const kept = fallback.get(game) ?? 0;
  try {
    return Math.max(kept, Number(localStorage.getItem(`${game}-best`)) || 0);
  } catch {
    return kept;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Keeps the value if it beats the saved one. */
export function saveBest(game: GameSlug, value: number) {
  if (value <= read(game)) return;
  fallback.set(game, value);
  try {
    localStorage.setItem(`${game}-best`, String(value));
  } catch {}
  listeners.forEach((listener) => listener());
}

export function useBest(game: GameSlug) {
  return useSyncExternalStore(
    subscribe,
    () => read(game),
    () => 0,
  );
}
