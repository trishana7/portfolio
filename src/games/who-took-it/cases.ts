// Makes the cases of Who Took It. Everyone was in a room of their own. The
// thief was in the room that the thing was taken from, and is the only one who
// lies. Every case has exactly one answer.

export const MAX_GUESSES = 3;

export type Trait = "glasses" | "hat" | "scarf";

export type Person = {
  name: string;
  trait: Trait;
  skin: string;
  hair: string;
  /** How the hair is drawn. */
  cut: "long" | "short" | "bun" | "curly" | "bob" | "beard";
  coat: string;
};

export const people: Person[] = [
  { name: "Maya", trait: "glasses", skin: "#e3a87f", hair: "#2f2028", cut: "long", coat: "#b4566a" },
  { name: "Dev", trait: "glasses", skin: "#c98a60", hair: "#2a2226", cut: "short", coat: "#3f6478" },
  { name: "Asha", trait: "scarf", skin: "#d99a70", hair: "#5a3226", cut: "bun", coat: "#6d5a94" },
  { name: "Kiran", trait: "scarf", skin: "#b97a54", hair: "#33262b", cut: "beard", coat: "#55714f" },
  { name: "Tara", trait: "hat", skin: "#f0bf9d", hair: "#8a4a2c", cut: "bob", coat: "#c07b3a" },
  { name: "Nima", trait: "hat", skin: "#dba37c", hair: "#3b2a33", cut: "curly", coat: "#4d5178" },
];

export const roomNames = ["kitchen", "library", "bedroom", "music room", "bathroom", "garden room"] as const;
export type RoomName = (typeof roomNames)[number];

const things = ["pearl necklace", "gold teapot", "old violin", "ruby ring", "silver bell", "moon vase"] as const;
export type Thing = (typeof things)[number];

/** People and rooms are numbers here: their places in the lists of the case. */
export type Claim =
  | { kind: "in"; who: number; room: number }
  | { kind: "not-in"; who: number; room: number }
  | { kind: "floor"; who: number; up: boolean }
  | { kind: "beside"; who: number; other: number }
  | { kind: "above"; who: number; other: number }
  | { kind: "empty"; room: number }
  | { kind: "used"; room: number }
  | { kind: "trait"; trait: Trait; room: number };

export type Case = {
  thing: Thing;
  people: Person[];
  /** From left to right, upstairs first. */
  rooms: RoomName[];
  columns: number;
  /** The room that the thing was taken from. */
  scene: number;
  /** What each person says. */
  claims: Claim[];
  /** What there is to find in the house. This is always true. */
  clues: Claim[];
  thief: number;
  /** The room each person was really in. */
  truth: number[];
};

/** How many people and columns of rooms the cases have, one after another. */
const sizes = [
  { people: 3, columns: 2, clues: 2 },
  { people: 4, columns: 2, clues: 2 },
  { people: 4, columns: 3, clues: 3 },
  { people: 5, columns: 3, clues: 3 },
];

type House = Pick<Case, "people" | "columns">;

/** Whether something is true when everyone is in these rooms. */
export function holds(claim: Claim, at: number[], { people: cast, columns }: House) {
  switch (claim.kind) {
    case "in":
      return at[claim.who] === claim.room;
    case "not-in":
      return at[claim.who] !== claim.room;
    case "floor":
      return at[claim.who] < columns === claim.up;
    case "beside": {
      const a = at[claim.who];
      const b = at[claim.other];
      return Math.abs(a - b) === 1 && a < columns === b < columns;
    }
    case "above":
      return at[claim.who] + columns === at[claim.other];
    case "empty":
      return !at.includes(claim.room);
    case "used":
      return at.includes(claim.room);
    case "trait": {
      const who = at.indexOf(claim.room);
      return who >= 0 && cast[who].trait === claim.trait;
    }
  }
}

/** Every way to put this many people in rooms of their own. */
function allPlaces(count: number, rooms: number): number[][] {
  if (count === 0) return [[]];
  return allPlaces(count - 1, rooms).flatMap((start) =>
    Array.from({ length: rooms }, (_, room) => room)
      .filter((room) => !start.includes(room))
      .map((room) => [...start, room]),
  );
}

type Puzzle = Pick<Case, "people" | "columns" | "scene" | "claims" | "clues">;

/** Everything that could have happened, given what is known. */
export function answers(puzzle: Puzzle) {
  const { people: cast, columns, scene, claims, clues } = puzzle;
  return allPlaces(cast.length, columns * 2).filter((at) => {
    const thief = at.indexOf(scene);
    return (
      thief >= 0 &&
      claims.every((claim, who) => holds(claim, at, puzzle) === (who !== thief)) &&
      clues.every((clue) => holds(clue, at, puzzle))
    );
  });
}

function shuffle<T>(list: readonly T[], random: () => number) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const order = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Something this person could say that is true, or not, as wanted. */
function pickClaim(who: number, at: number[], house: House, wanted: boolean, scene: number, random: () => number) {
  const others = order(at.length).filter((other) => other !== who);
  const rooms = order(house.columns * 2);
  const about: Claim[] = [
    ...others.flatMap((other): Claim[] => [
      { kind: "beside", who, other },
      { kind: "above", who, other },
      { kind: "above", who: other, other: who },
    ]),
    ...others.flatMap((other): Claim[] => [
      { kind: "floor", who: other, up: true },
      { kind: "floor", who: other, up: false },
    ]),
  ];
  const plain: Claim[] = [
    ...rooms.map((room): Claim => ({ kind: "in", who, room })),
    ...others.flatMap((other) => rooms.map((room): Claim => ({ kind: "in", who: other, room }))),
    { kind: "floor", who, up: true },
    { kind: "floor", who, up: false },
  ];
  const fits = (claim: Claim) =>
    holds(claim, at, house) === wanted &&
    // Nobody would say that they were at the scene.
    !(claim.kind === "in" && claim.who === who && claim.room === scene);
  const list = shuffle(random() < 0.55 ? about : plain, random).filter(fits);
  return list[0] ?? shuffle([...about, ...plain], random).find(fits);
}

function pickClues(puzzle: Puzzle, at: number[], most: number, random: () => number) {
  const { people: cast, columns, scene } = puzzle;
  const rooms = order(columns * 2).filter((room) => room !== scene);
  const count = (trait: Trait) => cast.filter((person) => person.trait === trait).length;
  const options = shuffle<Claim>(
    [
      ...rooms.map((room): Claim => ({ kind: at.includes(room) ? "used" : "empty", room })),
      ...cast.map(({ trait }, who): Claim => ({ kind: "trait", trait, room: at[who] })),
      ...cast.map((_, who): Claim => ({ kind: "not-in", who, room: rooms[Math.floor(random() * rooms.length)] })),
    ],
    random,
  ).filter(
    (clue) =>
      holds(clue, at, puzzle) &&
      // This would give the thief away by itself.
      !(clue.kind === "trait" && clue.room === scene && count(clue.trait) === 1),
  );

  let clues: Claim[] = [];
  let left = answers(puzzle).length;
  while (left > 1 && clues.length < most) {
    let best: Claim | undefined;
    for (const clue of options) {
      if (clues.some((other) => "room" in other && "room" in clue && other.room === clue.room)) continue;
      const now = answers({ ...puzzle, clues: [...clues, clue] }).length;
      if (now >= left) continue;
      left = now;
      best = clue;
    }
    if (!best) return undefined;
    clues = [...clues, best];
  }
  if (left !== 1) return undefined;
  // Leave out anything that turned out not to be needed.
  for (const clue of clues) {
    const fewer = clues.filter((other) => other !== clue);
    if (answers({ ...puzzle, clues: fewer }).length === 1) clues = fewer;
  }
  return clues;
}

/** A new case. Later cases have more people and more rooms. */
export function createCase(number: number, random: () => number): Case {
  const size = sizes[Math.min(number, sizes.length - 1)];
  const { columns } = size;
  for (;;) {
    const cast = shuffle(people, random).slice(0, size.people);
    const rooms = shuffle(roomNames, random).slice(0, columns * 2);
    const truth = shuffle(order(columns * 2), random).slice(0, size.people);
    const thief = Math.floor(random() * size.people);
    const scene = truth[thief];
    const house = { people: cast, columns };
    const claims = cast.map((_, who) => pickClaim(who, truth, house, who !== thief, scene, random));
    if (!claims.every((claim) => claim !== undefined)) continue;
    // The same thing said twice is no help.
    if (new Set(claims.map((claim) => JSON.stringify(claim))).size < claims.length) continue;
    const puzzle = { ...house, scene, claims, clues: [] };
    // The words alone must not give it away, or nobody would search the house.
    if (new Set(answers(puzzle).map((at) => at.indexOf(scene))).size < 2) continue;
    const clues = pickClues(puzzle, truth, size.clues, random);
    // At least one thing to find in every house.
    if (!clues?.length) continue;
    return {
      ...house,
      thing: things[Math.floor(random() * things.length)],
      rooms,
      scene,
      claims,
      clues,
      thief,
      truth,
    };
  }
}

const traits: Record<Trait, { found: string; worn: string }> = {
  glasses: { found: "A smudged lens cloth", worn: "glasses" },
  hat: { found: "A feather from a hat", worn: "a hat" },
  scarf: { found: "A thread of wool", worn: "a scarf" },
};

/** What someone says, in their own words. */
export function speech(claim: Claim, speaker: number, { people: cast, rooms }: Case) {
  const name = (who: number) => cast[who].name;
  const mine = "who" in claim && claim.who === speaker;
  switch (claim.kind) {
    case "in":
      return `${mine ? "I" : name(claim.who)} was in the ${rooms[claim.room]}.`;
    case "floor":
      return `${mine ? "I" : name(claim.who)} was ${claim.up ? "upstairs" : "downstairs"}.`;
    case "beside":
      return `I was in the room next to ${name(claim.other)}.`;
    case "above":
      return mine ? `I was right above ${name(claim.other)}.` : `I was right below ${name(claim.who)}.`;
    default:
      return clueText(claim, { people: cast, rooms });
  }
}

/** What was found, and what it means. */
export function clueText(clue: Claim, { people: cast, rooms }: Pick<Case, "people" | "rooms">) {
  switch (clue.kind) {
    case "empty":
      return `Dust on the floor. Nobody was in the ${rooms[clue.room]}.`;
    case "used":
      return `A warm cup of tea. Somebody was in the ${rooms[clue.room]}.`;
    case "trait":
      return `${traits[clue.trait].found}. Someone with ${traits[clue.trait].worn} was in the ${rooms[clue.room]}.`;
    case "not-in":
      return `Footprints that do not fit. ${cast[clue.who].name} was not in the ${rooms[clue.room]}.`;
    default:
      return "";
  }
}

/** The room that a clue is found in. */
export function clueRoom(clue: Claim) {
  return "room" in clue ? clue.room : -1;
}
