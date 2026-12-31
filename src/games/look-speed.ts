import { useSyncExternalStore } from "react";

/** How fast looking around is, next to the usual speed. It is the same for all 3D games. */
export const LOOK_SPEEDS = { min: 0.4, max: 2, step: 0.1 };

const KEY = "look-speed";
const listeners = new Set<() => void>();
// Used when the browser blocks storage, so the choice still lasts for the visit.
let chosen: number | undefined;

function read() {
  if (chosen !== undefined) return chosen;
  try {
    const saved = Number(localStorage.getItem(KEY));
    chosen = saved >= LOOK_SPEEDS.min && saved <= LOOK_SPEEDS.max ? saved : 1;
  } catch {
    chosen = 1;
  }
  return chosen;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLookSpeed(speed: number) {
  chosen = speed;
  try {
    localStorage.setItem(KEY, String(speed));
  } catch {}
  listeners.forEach((listener) => listener());
}

export function useLookSpeed() {
  return useSyncExternalStore(subscribe, read, () => 1);
}
