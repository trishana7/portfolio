import { useSyncExternalStore } from "react";

const KEY = "who-was-the-killer-case";
const listeners = new Set<() => void>();
// Used when the browser blocks storage, so the story still lasts for the visit.
let kept: string | null = null;

/** What the player knows in one chapter. */
export type Notes = {
  found: string[];
  /** Such as "dev where". */
  asked: string[];
  /** Such as "dev note". */
  shown: string[];
  /** How often the wrong answer was given. */
  wrong: number;
};

/** Where the player is in the story, with a notebook for every chapter. */
export type Progress = {
  chapter: number;
  /** The most stars for each chapter that was solved. */
  stars: number[];
  notes: Notes[];
};

export const noNotes: Notes = { found: [], asked: [], shown: [], wrong: 0 };
const nothingYet: Progress = { chapter: 0, stars: [], notes: [] };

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
    const notesOf = (notes: Record<string, unknown> | null): Notes => ({
      found: words(notes?.found),
      asked: words(notes?.asked),
      shown: words(notes?.shown),
      wrong: count(notes?.wrong),
    });
    const chapter = count(saved.chapter);
    const notes: Notes[] = Array.isArray(saved.notes) ? saved.notes.map(notesOf) : [];
    // There used to be one notebook, for the chapter that was being played.
    if (!Array.isArray(saved.notes) && Array.isArray(saved.found)) {
      for (let i = 0; i <= Math.min(chapter, 20); i++) notes.push(i === chapter ? notesOf(saved) : noNotes);
    }
    return {
      chapter,
      stars: Array.isArray(saved.stars) ? saved.stars.map((value: unknown) => Math.min(3, count(value))) : [],
      notes,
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

let last: { text: string | null; progress: Progress } | undefined;

/** The same object as long as nothing was saved, so that React does not draw again for nothing. */
function snapshot() {
  const text = read();
  if (last?.text !== text || !last) last = { text, progress: parse(text) };
  return last.progress;
}

export function useProgress() {
  return useSyncExternalStore(subscribe, snapshot, () => nothingYet);
}

/** Whether this chapter was left halfway. */
export function isHalfway({ notes }: Progress, chapter: number) {
  const { found, asked } = notes[chapter] ?? noNotes;
  return found.length + asked.length > 0;
}
