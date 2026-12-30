// The rules of Who Was the Killer. A story of four chapters, each with its own
// house, guests and killer. Every clue is true, and nobody lies.

import { seededRandom } from "@/lib/random";

/** After this many days the road opens, and the killer gets away. */
export const DAYS = 4;

export const chapters = [
  {
    house: "Moth House",
    host: "Mr. Rana",
    guests: 5,
    start: "A storm has closed the road, and Mr. Rana is dead. One of the guests did it.",
    end: "A letter in the killer’s pocket says: “Well done. Now go to Lake House.” Somebody is giving orders.",
  },
  {
    house: "Lake House",
    host: "Mrs. Thapa",
    guests: 6,
    start: "You are too late for Mrs. Thapa. The killer is still here.",
    end: "Another letter, in the same handwriting: “The Tea House is next.”",
  },
  {
    house: "The Tea House",
    host: "Old Mr. Lama",
    guests: 6,
    start: "Old Mr. Lama is dead, and snow has blocked the door.",
    end: "This letter was written on paper from Star Hotel. The writer must live there.",
  },
  {
    house: "Star Hotel",
    host: "The owner",
    guests: 7,
    start: "The owner is dead. The one who wrote the letters is among the guests.",
    end: "Every letter was written by the same hand, and now you know whose. The story is over.",
  },
];

/** Everyone who can be saved in the whole story: all the guests but the killers. */
export const MOST_SAVED = chapters.reduce((sum, { guests }) => sum + guests - 1, 0);

export const looks = {
  hair: ["black", "brown", "grey"],
  coat: ["red", "blue", "green"],
  wears: ["glasses", "a hat", "a scarf"],
} as const;
export type Look = keyof typeof looks;

type Person = {
  name: string;
  skin: string;
  /** How the hair is drawn. */
  cut: "long" | "short" | "bun" | "curly" | "bob" | "beard";
};
export type Guest = Person & { [L in Look]: (typeof looks)[L][number] };

// One for every place in the story, so nobody comes back in a later chapter.
const people: Person[] = [
  { name: "Maya", skin: "#e3a87f", cut: "long" },
  { name: "Dev", skin: "#c98a60", cut: "short" },
  { name: "Asha", skin: "#d99a70", cut: "bun" },
  { name: "Kiran", skin: "#b97a54", cut: "beard" },
  { name: "Tara", skin: "#f0bf9d", cut: "bob" },
  { name: "Nima", skin: "#dba37c", cut: "curly" },
  { name: "Ravi", skin: "#a86c48", cut: "short" },
  { name: "Leela", skin: "#c98a60", cut: "long" },
  { name: "Omar", skin: "#d99a70", cut: "beard" },
  { name: "Sita", skin: "#b97a54", cut: "bun" },
  { name: "Jonas", skin: "#f3c9aa", cut: "short" },
  { name: "Mei", skin: "#f0bf9d", cut: "bob" },
  { name: "Arjun", skin: "#b97a54", cut: "beard" },
  { name: "Ines", skin: "#e3a87f", cut: "curly" },
  { name: "Pema", skin: "#dba37c", cut: "bob" },
  { name: "Hugo", skin: "#f3c9aa", cut: "short" },
  { name: "Anju", skin: "#d99a70", cut: "long" },
  { name: "Karma", skin: "#c98a60", cut: "beard" },
  { name: "Rosa", skin: "#e3a87f", cut: "bun" },
  { name: "Tenzin", skin: "#dba37c", cut: "short" },
  { name: "Lina", skin: "#a86c48", cut: "curly" },
  { name: "Vikram", skin: "#a86c48", cut: "beard" },
  { name: "Ella", skin: "#f3c9aa", cut: "bob" },
  { name: "Sunil", skin: "#c98a60", cut: "short" },
];

export const roomNames = ["kitchen", "library", "bedroom", "music room", "bathroom", "garden room"] as const;
export type RoomName = (typeof roomNames)[number];

/** Where the player is in the story. The seed decides who the guests are. */
export type Story = { seed: number; chapter: number; saved: number };

export type Clue =
  /** Something about the killer. */
  | { kind: "look"; look: Look; room: number }
  /** These guests were somewhere else. */
  | { kind: "alibi"; who: number[]; room: number | null }
  | { kind: "nothing"; room: number };

/** One chapter. Guests and rooms are numbers: their places in the lists. */
export type Case = {
  chapter: number;
  guests: Guest[];
  killer: number;
  rooms: RoomName[];
  /** The order in which the player finds out what the killer looks like. */
  order: Look[];
  /** Who each guest spent the evening with, if anyone. */
  partner: (number | null)[];
  day: number;
  /** Rooms where somebody was found. The killer left something in each. */
  scenes: number[];
  searched: number[];
  asked: number[];
  /** What has been done today. */
  today: { search: boolean; ask: boolean };
  clues: Clue[];
  dead: { who: number; room: number }[];
  /** Guests who were accused, but did not do it. */
  innocent: number[];
  /** The guest who was wrongly accused just before last night, if any. */
  wrong: number | null;
  phase: "day" | "morning" | "caught" | "escaped";
};

function shuffle<T>(list: readonly T[], random: () => number) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const pick = <T>(list: readonly T[], random: () => number) => list[Math.floor(random() * list.length)];
const numbers = (count: number) => Array.from({ length: count }, (_, i) => i);

export function createCase({ seed, chapter }: Story, random: () => number): Case {
  const count = chapters[chapter].guests;
  const before = chapters.slice(0, chapter).reduce((sum, { guests }) => sum + guests, 0);
  const cast = shuffle(people, seededRandom(seed)).slice(before, before + count);
  const killer = Math.floor(random() * count);
  const order = shuffle(Object.keys(looks) as Look[], random);

  let guests: Guest[];
  const fits = (known: number) =>
    guests.filter((guest) => order.slice(0, known).every((look) => guest[look] === guests[killer][look])).length;
  // Each thing the killer left behind narrows it down, and the third one settles it.
  do {
    guests = cast.map((person) => ({
      ...person,
      hair: pick(looks.hair, random),
      coat: pick(looks.coat, random),
      wears: pick(looks.wears, random),
    }));
  } while (fits(1) < 3 || fits(1) > count - 2 || fits(2) !== 2 || fits(3) !== 1);

  const others = shuffle(numbers(count).filter((who) => who !== killer), random);
  const partner: (number | null)[] = guests.map(() => null);
  for (let pair = 0; pair < Math.floor(others.length / 3); pair++) {
    const [a, b] = others.slice(pair * 2);
    partner[a] = b;
    partner[b] = a;
  }

  return {
    chapter,
    guests,
    killer,
    rooms: shuffle(roomNames, random),
    order,
    partner,
    day: 1,
    scenes: [Math.floor(random() * roomNames.length)],
    searched: [],
    asked: [],
    today: { search: false, ask: false },
    clues: [],
    dead: [],
    innocent: [],
    wrong: null,
    phase: "day",
  };
}

export const isDead = (game: Case, who: number) => game.dead.some((one) => one.who === who);

/** What is known about the killer. */
export function known(game: Case, look: Look) {
  return game.clues.some((clue) => clue.kind === "look" && clue.look === look) ? game.guests[game.killer][look] : null;
}

/** Why it cannot be this guest, or null if it still can. */
export function ruledOut(game: Case, who: number): string | null {
  const { guests, dead, innocent, clues, rooms } = game;
  const found = dead.find((one) => one.who === who);
  if (found) return `Found dead in the ${rooms[found.room]}`;
  if (innocent.includes(who)) return "Did not do it";
  for (const clue of clues) {
    if (clue.kind !== "alibi" || !clue.who.includes(who)) continue;
    const other = clue.who.find((one) => one !== who);
    return other === undefined ? "Was somewhere else" : `Was with ${guests[other].name}`;
  }
  for (const look of Object.keys(looks) as Look[]) {
    const value = known(game, look);
    if (!value || guests[who][look] === value) continue;
    return look === "wears" ? `Does not wear ${value}` : `Does not have ${look === "hair" ? `${value} hair` : `a ${value} coat`}`;
  }
  return null;
}

/** Everyone who could still be the killer. */
export const suspects = (game: Case) => numbers(game.guests.length).filter((who) => !ruledOut(game, who));

/** The guests who are alive, without the killer. */
export const alive = (game: Case) =>
  numbers(game.guests.length).filter((who) => who !== game.killer && !isDead(game, who));

/** The player looks around in a room: once a day. */
export function search(game: Case, room: number, random: () => number): Case {
  if (game.phase !== "day" || game.today.search || game.searched.includes(room)) return game;
  const next = game.order.find((look) => !known(game, look));
  let clue: Clue = { kind: "nothing", room };
  if (game.scenes.includes(room) && next) {
    clue = { kind: "look", look: next, room };
  } else {
    // Something that clears a guest who is still under suspicion.
    const who = pick(suspects(game).filter((one) => one !== game.killer), random);
    if (who !== undefined) {
      const other = game.partner[who];
      clue = { kind: "alibi", who: other === null ? [who] : [who, other], room };
    }
  }
  return {
    ...game,
    searched: [...game.searched, room],
    today: { ...game.today, search: true },
    clues: [...game.clues, clue],
  };
}

/** The player asks a guest about the evening: once a day. */
export function ask(game: Case, who: number): Case {
  if (game.phase !== "day" || game.today.ask || game.asked.includes(who) || isDead(game, who)) return game;
  const other = game.partner[who];
  return {
    ...game,
    asked: [...game.asked, who],
    today: { ...game.today, ask: true },
    clues: other === null ? game.clues : [...game.clues, { kind: "alibi", who: [who, other], room: null }],
  };
}

/** Night falls. Another guest is found in the morning, unless it was the last day. */
export function sleep(game: Case, random: () => number, wrong: number | null = null): Case {
  if (game.phase !== "day") return game;
  if (game.day === DAYS) return { ...game, wrong, phase: "escaped" };
  const who = pick(alive(game), random);
  const unseen = numbers(game.rooms.length).filter((room) => !game.searched.includes(room));
  const fresh = unseen.filter((room) => !game.scenes.includes(room));
  const room = pick(fresh.length ? fresh : unseen, random);
  return {
    ...game,
    day: game.day + 1,
    scenes: [...game.scenes, room],
    today: { search: false, ask: false },
    dead: [...game.dead, { who, room }],
    wrong,
    phase: "morning",
  };
}

/** Naming the wrong guest costs the rest of the day. */
export function accuse(game: Case, who: number, random: () => number): Case {
  if (game.phase !== "day" || ruledOut(game, who)) return game;
  if (who === game.killer) return { ...game, phase: "caught" };
  return sleep({ ...game, innocent: [...game.innocent, who] }, random, who);
}

const traces: Record<Guest[Look], string> = {
  black: "A black hair on the chair.",
  brown: "A brown hair on the chair.",
  grey: "A grey hair on the chair.",
  red: "A red thread on the door.",
  blue: "A blue thread on the door.",
  green: "A green thread on the door.",
  glasses: "A small round lens on the floor.",
  "a hat": "A feather from a hat.",
  "a scarf": "A tassel from a scarf.",
};

/** What was found or heard, and what it means. */
export function clueText(game: Case, clue: Clue): { found: string; means: string } {
  const { guests, killer } = game;
  if (clue.kind === "nothing") return { found: "Everything is in its place.", means: "Nothing new here." };
  if (clue.kind === "look") {
    const value = guests[killer][clue.look];
    const means = { hair: `has ${value} hair`, coat: `has a ${value} coat`, wears: `wears ${value}` }[clue.look];
    return { found: traces[value], means: `The killer ${means}.` };
  }
  const [a, b] = clue.who.map((who) => guests[who].name);
  if (!b) return { found: `A letter that ${a} was writing here all evening.`, means: `It was not ${a}.` };
  return {
    found: clue.room === null ? `${a} and ${b} were together all evening.` : `Two cups of tea. ${a} and ${b} sat here all evening.`,
    means: `It was not ${a} or ${b}.`,
  };
}
