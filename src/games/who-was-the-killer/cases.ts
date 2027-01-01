// The story of Who Was the Killer. Every chapter is one murder in one house.
// Everybody tells the truth but the killer, and a clue shows the lie. The stories are
// in their own files, and letters in green ink lead from one to the next.
import type { Place, RoomName } from "./house";
import type { Point } from "../walls";
import { lakeHouse } from "./stories/lake-house";
import { mothHouse } from "./stories/moth-house";
import { snowLodge } from "./stories/snow-lodge";
import { starHotel } from "./stories/star-hotel";
import { teaHouse } from "./stories/tea-house";

export type Look = {
  skin: string;
  /** How the hair is drawn. */
  cut: "long" | "short" | "bun" | "curly" | "bob" | "beard";
  hair: "black" | "brown" | "grey";
  coat: "red" | "blue" | "green" | "plum" | "sand";
  wears?: "glasses" | "a hat" | "a scarf";
};

export type Topic = "where" | "about";

export type Guest = Look & {
  id: string;
  name: string;
  /** Who they are to the victim. */
  job: string;
  room: RoomName;
  /** Where they stand in that room, and what they look at when you are not there. */
  at: Point;
  facing: Point;
  /** What they answer to each question, and what the notebook keeps of it. */
  where: { says: string; note: string };
  about: { says: string; note: string; reason?: string };
  /** What they say about something you show them. */
  shown: Record<string, string>;
  otherwise: string;
};

/** How something looks when you hold it. */
export type Model =
  | "watch" | "letter" | "torn" | "cups" | "knife" | "music" | "pills" | "note" | "candlestick"
  | "bell" | "boat" | "oar" | "button" | "cards" | "ticket" | "pan" | "book" | "bottle" | "clock" | "key" | "radio"
  | "compass" | "pillow" | "boots" | "trophy" | "axe" | "star" | "record" | "phone" | "photo" | "napkins" | "wine";

export type Thing = {
  id: string;
  model: Model;
  at: Place;
  /** What the button says. */
  look: string;
  title: string;
  text: string;
  /** What it tells you, in plain words. */
  means: string;
  /** It can kill. This is its name in the list of weapons. */
  weapon?: string;
  /** It shows a reason, from the list of reasons. */
  reason?: string;
  /** It is locked until you have found something else. Hint is for when you have that. */
  lock?: { needs: string; title: string; text: string; hint: string };
  /** The hour that a watch shows. */
  hour?: number;
  /** The colour it is written in, if it is not black. */
  ink?: string;
};

/**
 * Something that confirms what a guest said: another guest's answer, or a thing.
 * Somebody can be wrong without lying, and one of the things in until shows that.
 */
export type Fit = { guest: string; by: { guest: string } | { thing: string }; note: string; until?: string[] };

/**
 * A thing that cannot be true together with what a guest said. In the second step, it does not
 * fit the story they told after the first. Early is their answer if you show it before that.
 */
export type Clash = { guest: string; thing: string; note: string; now: string; step?: 1 | 2; early?: string };

/** What you see through the windows. */
export type Outside = "hills" | "lake" | "garden" | "snow" | "town";

export type Case = {
  house: string;
  victim: string;
  time: string;
  /** This colour is mixed into the walls. */
  tint: string;
  outside: Outside;
  /** Three rooms above the hall and three below it. */
  rooms: RoomName[];
  guests: Guest[];
  /** The first one is where the victim lies. */
  things: Thing[];
  reasons: Record<string, string>;
  fits: Fit[];
  clashes: Clash[];
  answer: { who: string; what: string; why: string };
  /** What happened, one page at a time. */
  truth: string[];
};

export const cases: Case[] = [mothHouse, lakeHouse, teaHouse, snowLodge, starHotel];
