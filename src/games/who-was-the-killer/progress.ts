import { useSyncExternalStore } from "react";

import { chapters, type Story } from "./story";

const KEY = "who-was-the-killer-story";
const listeners = new Set<() => void>();
// Used when the browser blocks storage, so the story still lasts for the visit.
let kept: string | null = null;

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

function parse(text: string | null): Story | null {
  if (!text) return null;
  const [seed, chapter, saved] = text.split(" ").map(Number);
  const fine = [seed, chapter, saved].every((value) => Number.isInteger(value) && value >= 0);
  return fine && chapter < chapters.length ? { seed, chapter, saved } : null;
}

/** Remembers where the player is in the story, or forgets it. */
export function saveStory(story: Story | null) {
  kept = story && `${story.seed} ${story.chapter} ${story.saved}`;
  try {
    if (kept) localStorage.setItem(KEY, kept);
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((listener) => listener());
}

/** The story that was left earlier, if there is one. */
export function useSavedStory() {
  return parse(useSyncExternalStore(subscribe, read, () => null));
}
