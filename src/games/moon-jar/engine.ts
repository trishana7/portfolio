// The rules of Moon Jar. No drawing and no browser APIs in here.
// Positions are measured from the top left corner inside the jar.

export const WORLD_HEIGHT = 640;
export const JAR = 320;
export const DEPTH = 400;
/** How far above the rim the next thing waits. */
export const HAND = -58;

/** From small to large. Two of a kind become one of the next kind. */
export const RADII = [15, 21, 29, 37, 47, 58, 70, 85, 101];
export const MOON = RADII.length - 1;
/** What joining two things into this kind is worth. */
const POINTS = [0, 2, 6, 12, 20, 30, 42, 56, 100];
const TWO_MOONS = 200;

/** Only the smallest kinds have to be dropped. */
const DROPPED_KINDS = 4;
const GRAVITY = 1500;
const STEP = 1 / 240;
const TOP_SPEED = 1100;
const KEY_SPEED = 330;
/** Seconds before the next thing is in hand. */
const RELOAD = 0.42;
const GROW_TIME = 0.14;
/** Seconds a thing may stick out of the jar. */
const PATIENCE = 1.3;
const END_TIME = 1.1;

export type Thing = {
  kind: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Smaller than its kind for a moment after two things have joined. */
  r: number;
  turn: number;
  age: number;
  /** Seconds it has been sticking out of the jar. */
  out: number;
};

export type Burst = { x: number; y: number; r: number; kind: number; age: number };

export type GameEvent = "drop" | "join" | "big" | "moon" | "full" | "over";

export type Game = {
  width: number;
  height: number;
  time: number;
  over: boolean;
  things: Thing[];
  /** Where the thing in hand is, and what comes after it. */
  aim: number;
  hand: number;
  next: number;
  /** Seconds until there is something in hand again. */
  reload: number;
  points: number;
  /** The largest kind made so far. */
  largest: number;
  bursts: Burst[];
  /** Seconds since the first moon was made. */
  moonAge?: number;
  /** Seconds since the jar was full. */
  full?: number;
  message?: { text: string; age: number };
  /** Time that has passed but is too short for a step. */
  rest: number;
  random: () => number;
};

export type Controls = {
  /** Where the mouse or finger points, or null for the keyboard. */
  x: number | null;
  direction: number;
  drop: boolean;
};

export function createGame(width: number, height: number, random = Math.random): Game {
  return {
    width,
    height,
    time: 0,
    over: false,
    things: [],
    aim: JAR / 2,
    hand: 0,
    next: Math.floor(random() * 2),
    reload: 0,
    points: 0,
    largest: 1,
    bursts: [],
    rest: 0,
    random,
  };
}

export function score(game: Game) {
  return game.points;
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

/** Where something of this size would come to rest if it fell from here. */
export function landing(game: Game, x: number, r: number) {
  let y = DEPTH - r;
  for (const thing of game.things) {
    const reach = r + thing.r;
    const across = Math.abs(thing.x - x);
    if (across < reach) y = Math.min(y, thing.y - Math.sqrt(reach ** 2 - across ** 2));
  }
  return y;
}

function join(game: Game, a: Thing, b: Thing): GameEvent {
  const kind = a.kind + 1;
  const x = (a.x + b.x) / 2;
  const y = (a.y + b.y) / 2;
  game.things = game.things.filter((thing) => thing !== a && thing !== b);
  game.bursts.push({ x, y, r: RADII[Math.min(kind, MOON)], kind: Math.min(kind, MOON), age: 0 });
  if (kind > MOON) {
    game.points += TWO_MOONS;
    game.message = { text: "Two moons, 200 points", age: 0 };
    return "moon";
  }
  game.things.push({
    kind,
    x,
    y,
    vx: (a.vx + b.vx) / 2,
    vy: (a.vy + b.vy) / 2,
    r: a.r * 0.7,
    turn: a.turn,
    age: 0,
    out: 0,
  });
  game.points += POINTS[kind];
  game.largest = Math.max(game.largest, kind);
  if (kind < MOON) return kind > 4 ? "big" : "join";
  game.moonAge ??= 0;
  game.message = { text: "You made a moon", age: 0 };
  return "moon";
}

/** One small step of falling, touching and joining. */
function settle(game: Game): GameEvent[] {
  const { things } = game;
  const pairs: [Thing, Thing][] = [];
  const before = things.map(({ x, y }) => ({ x, y }));
  const touching = new Set<Thing>();
  for (const thing of things) {
    const full = RADII[thing.kind];
    thing.age += STEP;
    thing.r = Math.min(full, thing.r + (full * STEP) / GROW_TIME);
    thing.vy += GRAVITY * STEP;
    thing.x += thing.vx * STEP;
    thing.y += thing.vy * STEP;
  }

  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < things.length; i++) {
      const a = things[i];
      for (let j = i + 1; j < things.length; j++) {
        const b = things[j];
        const reach = a.r + b.r;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) >= reach || Math.abs(dy) >= reach) continue;
        const distance = Math.hypot(dx, dy) || 0.01;
        if (distance >= reach) continue;
        touching.add(a).add(b);
        if (round === 0 && a.kind === b.kind) pairs.push([a, b]);
        // Large things push small things aside, not the other way round.
        const share = b.r ** 2 / (a.r ** 2 + b.r ** 2);
        const push = (reach - distance) / distance;
        a.x -= dx * push * share;
        a.y -= dy * push * share;
        b.x += dx * push * (1 - share);
        b.y += dy * push * (1 - share);
      }
    }
    for (const thing of things) {
      thing.x = clamp(thing.x, thing.r, JAR - thing.r);
      if (thing.y > DEPTH - thing.r) {
        thing.y = DEPTH - thing.r;
        touching.add(thing);
      }
    }
  }

  things.forEach((thing, i) => {
    const rub = touching.has(thing) ? 1 - 5 * STEP : 1;
    thing.vx = clamp((thing.x - before[i].x) / STEP, -TOP_SPEED, TOP_SPEED) * rub;
    thing.vy = clamp((thing.y - before[i].y) / STEP, -TOP_SPEED / 3, TOP_SPEED);
    thing.turn += (thing.x - before[i].x) / thing.r;
    const outside = thing.y - thing.r < 0 && thing.age > 0.8;
    thing.out = outside ? thing.out + STEP : 0;
  });

  const joined = new Set<Thing>();
  const events: GameEvent[] = [];
  for (const [a, b] of pairs) {
    if (joined.has(a) || joined.has(b)) continue;
    joined.add(a).add(b);
    events.push(join(game, a, b));
  }
  return events;
}

/** Moves the game forward by dt seconds and returns what happened. */
export function step(game: Game, dt: number, { x: pointer, direction, drop }: Controls): GameEvent[] {
  if (game.over) return [];
  const events: GameEvent[] = [];
  game.time += dt;
  game.reload = Math.max(0, game.reload - dt);
  if (game.moonAge !== undefined) game.moonAge += dt;

  const r = RADII[game.hand];
  game.aim = clamp((pointer ?? game.aim) + direction * KEY_SPEED * dt, r, JAR - r);
  if (game.full !== undefined) {
    game.full += dt;
    if (game.full > END_TIME) {
      game.over = true;
      return ["over"];
    }
  } else if (drop && !game.reload) {
    // Nobody's hand is perfectly steady, so nothing balances in a neat column.
    const x = clamp(game.aim + (game.random() - 0.5) * 3, r, JAR - r);
    game.things.push({ kind: game.hand, x, y: HAND, vx: 0, vy: 0, r, turn: 0, age: 0, out: 0 });
    game.hand = game.next;
    game.next = Math.floor(game.random() * DROPPED_KINDS);
    game.reload = RELOAD;
    events.push("drop");
  }

  if (game.full === undefined) {
    game.rest += dt;
    while (game.rest >= STEP) {
      game.rest -= STEP;
      events.push(...settle(game));
    }
    if (game.things.some(({ out }) => out > PATIENCE)) {
      game.full = 0;
      events.push("full");
    }
  }

  for (const burst of game.bursts) burst.age += dt;
  game.bursts = game.bursts.filter(({ age }) => age < 0.5);
  if (game.message) {
    game.message.age += dt;
    if (game.message.age > 2) game.message = undefined;
  }
  return events;
}
