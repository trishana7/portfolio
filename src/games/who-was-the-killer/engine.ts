// The rules of Who Was the Killer. No drawing and no browser APIs in here.
import type { Eye, Spot } from "../eye";
import { easeTurn, type Steering } from "../steer";
import type { Point, Round } from "../walls";
import { type Case, cases, type Clash, type Guest, type Thing, type Topic } from "./cases";
import { buildHouse, canSee, DEEP, getRoom, HALL, type House, keepOut, type Room, roomAt, spotOf, THICK, toHouse } from "./house";
import { type Notes, noNotes, type Progress } from "./progress";

export const WORLD_HEIGHT = 680;
export const EYES = 60;
/** How many stars the first right answer is worth. Every wrong one costs a star, down to one. */
export const MOST_STARS = 3;

const SPEED = 150;
const TURN_SPEED = 2.5;
const LOOK_UP = 0.6;
const LOOK_DOWN = -0.75;
/** How close you have to be, and how far to the side something may be. */
const REACH = 92;
const TALK_REACH = 112;
const SIDE = 0.75;

export type Target = { kind: "thing" | "guest"; id: string };

/** What is open over the game. */
export type Open =
  | { kind: "thing"; id: string }
  | { kind: "locked"; id: string }
  /** What they said last, and what it tells you. */
  | { kind: "talk"; id: string; says?: string; means?: string }
  | { kind: "book" }
  | { kind: "truth"; page: number };

export type Guess = { who: string; what: string; why: string };
/** Which parts of the last answer were right. */
export type Verdict = { who: boolean; what: boolean; why: boolean };

export type Person = Round & { guest: Guest; face: number; home: number };

export type GameEvent = "near" | "find" | "locked" | "talk" | "clash" | "wrong" | "right" | "change" | "over";

export type Game = {
  width: number;
  height: number;
  over: boolean;
  time: number;
  chapter: number;
  /** The most stars for each chapter that was solved. */
  stars: number[];
  /** What you know in the other chapters. */
  notes: Notes[];
  case: Case;
  house: House;
  me: Point;
  /** The way you look: around, where 0 is east, and up. */
  face: number;
  pitch: number;
  turning: number;
  push: Point;
  touch: boolean;
  stick?: Steering["stick"];
  people: Person[];
  places: { thing: Thing; at: Spot }[];
  near?: Target;
  open?: Open;
  found: string[];
  asked: string[];
  shown: string[];
  wrong: number;
  verdict?: Verdict;
  solved: boolean;
  /** What you have tried so far, for the hints. */
  tried: { walk: number; look: number };
  /** What happened since the last step because of a button. */
  queue: GameEvent[];
};

export type Controls = Steering & { use: boolean; book: boolean; touch: boolean };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const between = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const wayTo = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

export function createGame(width: number, height: number, saved: Progress): Game {
  const chapter = saved.chapter < cases.length ? saved.chapter : 0;
  const story = cases[chapter];
  const house = buildHouse(story);
  const notes = saved.notes[chapter] ?? noNotes;
  const things = new Set(story.things.map(({ id }) => id));
  const known = (list: string[]) =>
    list.filter((entry) => {
      const [guest, what] = entry.split(" ");
      return story.guests.some(({ id }) => id === guest) && (what === "where" || what === "about" || things.has(what));
    });
  return {
    width,
    height,
    over: false,
    time: 0,
    chapter,
    stars: saved.stars.slice(0, cases.length),
    notes: saved.notes,
    case: story,
    house,
    // Just inside the front door.
    me: { x: 44, y: DEEP + THICK + HALL / 2 },
    face: 0,
    pitch: 0,
    turning: 0,
    push: { x: 0, y: 0 },
    touch: false,
    people: story.guests.map((guest) => {
      const room = getRoom(house, guest.room);
      const at = toHouse(room, guest.at);
      const home = wayTo(at, toHouse(room, guest.facing));
      return { ...at, r: 13, guest, face: home, home };
    }),
    places: story.things.map((thing) => ({ thing, at: spotOf(house, thing.at) })),
    found: notes.found.filter((id) => things.has(id)),
    asked: known(notes.asked),
    shown: known(notes.shown),
    wrong: notes.wrong,
    solved: false,
    tried: { walk: 0, look: 0 },
    queue: [],
  };
}

export function progressOf(game: Game): Progress {
  const { chapter, stars, found, asked, shown, wrong, solved } = game;
  const notes = cases.map((_, i) => game.notes[i] ?? noNotes);
  // A case that is closed starts with an empty notebook if you play it again.
  notes[chapter] = solved ? noNotes : { found, asked, shown, wrong };
  return { chapter: solved ? nextOf(chapter, stars) : chapter, stars, notes };
}

/** The case to play after this one: the next that is not solved yet, or else simply the next. */
export function nextOf(chapter: number, stars: number[]) {
  const order = cases.map((_, i) => (chapter + 1 + i) % cases.length);
  return order.find((i) => i !== chapter && !stars[i]) ?? order[0];
}

export function eyeOf({ me, face, pitch, width, height }: Game): Eye {
  // A phone held upright would otherwise see very little to the sides.
  return { ...me, z: EYES, face, pitch, angle: width < height ? 1.36 : 1.14 };
}

export const starsFor = (wrong: number) => Math.max(1, MOST_STARS - wrong);

/** All stars in the story so far. */
export function score({ stars }: Game) {
  return stars.reduce((sum, count) => sum + (count ?? 0), 0);
}

// What you know.

export const getThing = (story: Case, id: string) => story.things.find((thing) => thing.id === id)!;
export const getGuest = (story: Case, id: string) => story.guests.find((guest) => guest.id === id)!;

type Known = Pick<Game, "case" | "found" | "asked" | "shown">;

export function hasAsked({ asked }: Known, guest: string, topic: Topic) {
  return asked.includes(`${guest} ${topic}`);
}

export function hasShown({ shown }: Known, guest: string, thing: string) {
  return shown.includes(`${guest} ${thing}`);
}

/** What you have caught this guest at so far. The second story can only be wrong after the first one was. */
export function clashesOf(game: Known, guest: string) {
  const list: (Clash & { cleared: boolean })[] = [];
  if (!hasAsked(game, guest, "where")) return list;
  for (const step of [1, 2]) {
    const now = game.case.clashes.filter((clash) => clash.guest === guest && (clash.step ?? 1) === step);
    const shown = now.find(({ thing }) => hasShown(game, guest, thing));
    const clash = shown ?? now.find(({ thing }) => game.found.includes(thing));
    if (clash) list.push({ ...clash, cleared: Boolean(shown) });
    if (!shown) break;
  }
  return list;
}

/** What they still have to explain, if there is something. */
export function clashOf(game: Known, guest: string) {
  return clashesOf(game, guest).find(({ cleared }) => !cleared);
}

/** What confirms the answer of this guest, as far as you know. */
export function fitsOf(game: Known, guest: string) {
  if (!hasAsked(game, guest, "where")) return [];
  return game.case.fits.filter(
    ({ guest: who, by, until }) =>
      who === guest &&
      !until?.some((id) => game.found.includes(id)) &&
      ("guest" in by ? hasAsked(game, by.guest, "where") : game.found.includes(by.thing)),
  );
}

export function weaponsOf({ case: story, found }: Known) {
  return story.things.filter(({ id, weapon }) => weapon && found.includes(id));
}

/** The reasons you have heard or read about. */
export function reasonsOf(game: Known) {
  const { things, guests, reasons } = game.case;
  const known = new Set([
    ...things.filter(({ id }) => game.found.includes(id)).map(({ reason }) => reason),
    ...guests.filter(({ id }) => hasAsked(game, id, "about")).map(({ about }) => about.reason),
  ]);
  return Object.entries(reasons).filter(([id]) => known.has(id)).map(([id, text]) => ({ id, text }));
}

/** What to do now, in one line. */
export function hint(game: Known) {
  const { things, guests, victim } = game.case;
  const [first] = things;
  if (!game.found.includes(first.id) && "room" in first.at) return `Look at ${victim} in the ${first.at.room}`;
  const caught = guests.find(({ id }) => clashOf(game, id));
  if (caught) return `Something ${caught.name} said does not fit. Look in your notebook`;
  const opens = things.find(({ id, lock }) => lock && !game.found.includes(id) && game.found.includes(lock.needs));
  if (opens?.lock) return opens.lock.hint;
  const left = things.length - game.found.length;
  const quiet = guests.filter(({ id }) => !hasAsked(game, id, "where"));
  if (left && quiet.length) return "Search the rooms and talk to the guests";
  if (left) return left === 1 ? "One clue is still hidden. Search the rooms" : `${left} clues are still hidden. Search the rooms`;
  if (quiet.length) return `Ask ${quiet[0].name} about last night`;
  const silent = guests.find(({ id }) => !hasAsked(game, id, "about"));
  if (silent) return `Ask ${silent.name} about ${victim}`;
  return "You know enough. Name the killer in your notebook";
}

/** Whether a guest has something new to say. */
export function hasNews(game: Known, guest: string) {
  return !hasAsked(game, guest, "where") || !hasAsked(game, guest, "about") || clashOf(game, guest) !== undefined;
}

/** Rooms where something is still hidden. */
export function unsearched({ house, places, found }: Game): Room[] {
  const left = places.filter(({ thing }) => !found.includes(thing.id));
  return house.rooms.filter((room) => left.some(({ at }) => roomAt(house, at) === room));
}

// What you do. The buttons call these, and the next step tells what happened.

export function openTarget(game: Game, target: Target | undefined = game.near) {
  if (!target || game.open) return;
  game.near = undefined;
  if (target.kind === "guest") {
    game.open = { kind: "talk", id: target.id };
    game.queue.push("talk");
    return;
  }
  const { lock } = getThing(game.case, target.id);
  if (lock && !game.found.includes(lock.needs)) {
    game.open = { kind: "locked", id: target.id };
    game.queue.push("locked");
    return;
  }
  const before = game.case.guests.filter(({ id }) => clashOf(game, id)).length;
  game.found.push(target.id);
  game.open = { kind: "thing", id: target.id };
  const after = game.case.guests.filter(({ id }) => clashOf(game, id)).length;
  game.queue.push("find", ...(after > before ? (["clash"] as const) : []));
}

export function openBook(game: Game) {
  if (game.open) return;
  game.open = { kind: "book" };
  game.queue.push("change");
}

export function close(game: Game) {
  // The truth is read to the end.
  if (!game.open || game.open.kind === "truth") return;
  game.open = undefined;
  game.queue.push("change");
}

export function ask(game: Game, id: string, topic: Topic) {
  const entry = `${id} ${topic}`;
  if (!game.asked.includes(entry)) game.asked.push(entry);
  const guest = getGuest(game.case, id);
  const clashes = topic === "where" ? clashesOf(game, id) : [];
  const wrong = clashes.find(({ cleared }) => !cleared);
  // Who had to admit something does not tell the old story again.
  const told = clashes.filter(({ cleared }) => cleared).at(-1);
  const says = told ? guest.shown[told.thing] : guest[topic].says;
  const fits = topic === "where" ? fitsOf(game, id).map(({ note }) => note).join(". ") : undefined;
  game.open = { kind: "talk", id, says, means: wrong?.note ?? told?.now ?? fits };
  game.queue.push("talk", ...(wrong ? (["clash"] as const) : []));
}

export function show(game: Game, id: string, thing: string) {
  const entry = `${id} ${thing}`;
  const guest = getGuest(game.case, id);
  const clash = game.case.clashes.find((one) => one.guest === id && one.thing === thing);
  // Without the lie there is nothing to admit yet, so ask first.
  if (clash && !hasAsked(game, id, "where")) {
    ask(game, id, "where");
    return;
  }
  // Their second story comes after the first one.
  if (clash?.step === 2 && !clashesOf(game, id)[0]?.cleared) {
    game.open = { kind: "talk", id, says: clash.early ?? guest.otherwise };
    game.queue.push("talk");
    return;
  }
  if (!game.shown.includes(entry)) game.shown.push(entry);
  game.open = { kind: "talk", id, says: guest.shown[thing] ?? guest.otherwise, means: clash?.now };
  game.queue.push("talk");
}

export function accuse(game: Game, { who, what, why }: Guess) {
  const { answer } = game.case;
  const verdict = { who: who === answer.who, what: what === answer.what, why: why === answer.why };
  game.verdict = verdict;
  if (!verdict.who || !verdict.what || !verdict.why) {
    game.wrong += 1;
    game.queue.push("wrong");
    return;
  }
  game.solved = true;
  game.stars = [...game.stars];
  game.stars[game.chapter] = Math.max(game.stars[game.chapter] ?? 0, starsFor(game.wrong));
  // The killer stands in front of you while you hear the truth.
  const killer = game.people.find(({ guest }) => guest.id === answer.who)!;
  const { me } = game;
  const room = roomAt(game.house, killer);
  const way = wayTo(killer, { x: room.x + room.w / 2, y: room.y + room.h / 2 });
  me.x = killer.x + Math.cos(way) * 84;
  me.y = killer.y + Math.sin(way) * 84;
  keepOut(game.house, game.people, me);
  game.face = wayTo(me, killer);
  game.open = { kind: "truth", page: 0 };
  game.queue.push("right");
}

export function turnPage(game: Game) {
  if (game.open?.kind !== "truth") return;
  if (game.open.page < game.case.truth.length - 1) {
    game.open = { kind: "truth", page: game.open.page + 1 };
    game.queue.push("change");
    return;
  }
  game.over = true;
  game.queue.push("over");
}

/** Forgets everything in this chapter. */
export function startAgain(game: Game) {
  const { width, height, chapter, stars } = game;
  const notes = [...game.notes];
  notes[chapter] = noNotes;
  const fresh = createGame(width, height, { chapter, stars, notes });
  Object.assign(game, fresh, { open: undefined, near: undefined, verdict: undefined, queue: ["change"] });
}

// Every frame.

/** What the use button is for right now: the closest thing or guest in front of you. */
function findNear(game: Game): Target | undefined {
  const { me, face, house, found } = game;
  let best: Target | undefined;
  let least = Infinity;
  const consider = (at: Point, reach: number, target: Target) => {
    const away = Math.hypot(at.x - me.x, at.y - me.y);
    const off = Math.abs(between(wayTo(me, at), face));
    // Right in front of your feet, the side does not matter much.
    if (away > reach || off > SIDE + Math.max(0, 40 - away) * 0.03) return;
    const cost = away + off * 70;
    if (cost < least && canSee(house, me, at)) {
      least = cost;
      best = target;
    }
  };
  for (const { thing, at } of game.places) if (!found.includes(thing.id)) consider(at, REACH, { kind: "thing", id: thing.id });
  for (const person of game.people) consider(person, TALK_REACH, { kind: "guest", id: person.guest.id });
  return best;
}

function turnPeople(game: Game, dt: number) {
  const { me, open, house } = game;
  for (const person of game.people) {
    const close = Math.hypot(person.x - me.x, person.y - me.y) < 150 && canSee(house, person, me);
    const talking = open?.kind === "talk" && open.id === person.guest.id;
    const goal = close || talking ? wayTo(person, me) : person.home;
    person.face += between(goal, person.face) * Math.min(1, dt * (talking ? 7 : 3.5));
  }
}

/** Turns you to whoever you talk to, and to what you look at. */
function turnToOpen(game: Game, dt: number) {
  const { open, me } = game;
  if (open?.kind !== "talk" && open?.kind !== "truth") return;
  const id = open.kind === "talk" ? open.id : game.case.answer.who;
  const person = game.people.find(({ guest }) => guest.id === id);
  if (!person) return;
  const soft = Math.min(1, dt * 7);
  game.face += between(wayTo(me, person), game.face) * soft;
  // Low enough that their face is above the panel, which is taller on a phone.
  game.pitch += ((game.width < game.height ? -0.42 : -0.24) - game.pitch) * soft;
}

/** Moves the game forward by dt seconds and returns what happened. */
export function step(game: Game, dt: number, controls: Controls): GameEvent[] {
  if (game.over) return [];
  game.time += dt;
  game.touch = controls.touch;
  game.stick = game.open ? undefined : controls.stick;
  turnPeople(game, dt);
  if (game.open) {
    game.push = { x: 0, y: 0 };
    game.turning = 0;
    turnToOpen(game, dt);
    return game.queue.splice(0);
  }

  const { me, push, tried } = game;
  game.turning = easeTurn(game.turning, controls.turn, dt);
  const turned = game.turning * TURN_SPEED * dt + controls.lookX;
  game.face += turned;
  game.pitch = clamp(game.pitch - controls.lookY, LOOK_DOWN, LOOK_UP);
  tried.look += Math.abs(turned);

  const soft = Math.min(1, dt * 12);
  push.x += (controls.across - push.x) * soft;
  push.y += (controls.ahead - push.y) * soft;
  const long = Math.max(1, Math.hypot(push.x, push.y));
  const cos = Math.cos(game.face);
  const sin = Math.sin(game.face);
  const before = { ...me };
  me.x += ((cos * push.y - sin * push.x) / long) * SPEED * dt;
  me.y += ((sin * push.y + cos * push.x) / long) * SPEED * dt;
  keepOut(game.house, game.people, me);
  tried.walk += Math.hypot(me.x - before.x, me.y - before.y);

  const near = findNear(game);
  if (near?.id !== game.near?.id || near?.kind !== game.near?.kind) {
    game.near = near;
    game.queue.push("near");
  }
  if (controls.book) openBook(game);
  else if (controls.use) openTarget(game);
  return game.queue.splice(0);
}
