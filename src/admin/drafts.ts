import { useSyncExternalStore } from "react";

import type { Json, SectionId } from "./fields";
import type { Saved } from "./files";

export type Draft = {
  value: Json;
  /** The version of the file that this belongs to. */
  version: string;
  /** Set once it is saved: the version that it replaced. */
  replaced?: string;
};
type Drafts = Partial<Record<SectionId, Draft>>;

const KEY = "admin-drafts";
const none: Drafts = {};
const listeners = new Set<() => void>();
let drafts: Drafts | undefined;

function read() {
  if (drafts) return drafts;
  try {
    drafts = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Drafts;
  } catch {
    drafts = none;
  }
  return drafts;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Kept until you save or close the tab, also when you look at another page first. */
export function setDraft(id: SectionId, draft: Draft | undefined) {
  drafts = { ...read(), [id]: draft };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {}
  listeners.forEach((listener) => listener());
}

/** After `sent` is saved. If you typed on in the meantime, that is still a change. */
export function keepSaved(id: SectionId, sent: Draft, value: Json, version: string) {
  const now = read()[id];
  setDraft(id, now && now.value !== sent.value ? { value: now.value, version } : { value, version, replaced: sent.version });
}

/**
 * What to show for each section: your changes, or else the file. What you just saved stays on screen, so that nothing
 * jumps or closes, until the file changes in another way.
 */
export function useDrafts(saved: Record<SectionId, Saved>) {
  const all = useSyncExternalStore(subscribe, read, () => none);
  return (id: SectionId): Draft => {
    const draft = all[id];
    const isOld = draft?.replaced && ![draft.replaced, draft.version].includes(saved[id].version);
    return !draft || isOld ? { ...saved[id], replaced: saved[id].version } : draft;
  };
}
