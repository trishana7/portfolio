import { useSyncExternalStore } from "react";

const KEY = "who-was-the-killer-case";
const listeners = new Set<() => void>();
// Used when the browser blocks storage, so the story still lasts for the visit.
let kept: string | null = null;

/** Where the player is in the story, and what they know in this chapter. */
export type Progress = {
  chapter: number;
  /** The most stars for each chapter that was solved. */
  stars: number[];
  found: string[];
  /** Such as "dev where". */
  asked: string[];
  /** Such as "dev note". */
  shown: string[];
  /** How often the wrong answer was given. */
  wrong: number;
};

export const nothingYet: Progress = { chapter: 0, stars: [], found: [], asked: [], shown: [], wrong: 0 };

// The first version of this game counted people who were saved, so its result
// says nothing about stars.
if (typeof window !== "undefined") {
  try {
    if (localStorage.getItem("who-was-the-killer-story") !== null || localStorage.getItem(KEY) === null) {
      localStorage.removeItem("who-was-the-killer-story");
      localStorage.removeItem("who-was-the-killer-best");
    }
  } catch {}
}

function read() {
  try {
    return localStorage.getItem(KEY) ?? kept;
  } catch {
    return kept;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function parse(text: string | null): Progress {
  try {
    const saved = JSON.parse(text ?? "{}");
    const words = (list: unknown) => (Array.isArray(list) ? list.filter((item) => typeof item === "string") : []);
    const count = (value: unknown) => (Number.isInteger(value) && Number(value) >= 0 ? Number(value) : 0);
    return {
      chapter: count(saved.chapter),
      stars: Array.isArray(saved.stars) ? saved.stars.map((value: unknown) => Math.min(3, count(value))) : [],
      found: words(saved.found),
      asked: words(saved.asked),
      shown: words(saved.shown),
      wrong: count(saved.wrong),
    };
  } catch {
    return nothingYet;
  }
}

export function loadProgress() {
  return parse(read());
}

export function saveProgress(progress: Progress) {
  const text = JSON.stringify(progress);
  if (text === read()) return;
  kept = text;
  try {
    localStorage.setItem(KEY, text);
  } catch {}
  listeners.forEach((listener) => listener());
}

/** Whether there is a chapter that was left halfway. */
export function useHalfway() {
  return useSyncExternalStore(
    subscribe,
    () => loadProgress().found.length + loadProgress().asked.length > 0,
    () => false,
  );
}
