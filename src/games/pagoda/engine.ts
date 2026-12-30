// The rules of Pagoda. No drawing and no browser APIs in here.
// Across, 0 is the middle of the tower.

export const WORLD_HEIGHT = 640;
/** The width of the first floor. Later floors are never wider. */
export const BASE_WIDTH = 210;
export const FLOOR_HEIGHT = 46;
/** The top of the stone steps that the tower stands on. */
export const STEPS_HEIGHT = 96;

/** Anything narrower than this is too thin to stand. */
const THINNEST = 8;
const PERFECT_ROW = 3;
const FALL_TIME = 1.1;

/** One floor, by its middle and its width. */
export type Floor = { x: number; width: number };

export type Piece = Floor & {
  /** Which floor it fell from, counted from 0. */
  level: number;
  /** -1 falls to the left, 1 to the right. */
  side: number;
  age: number;
};

export type GameEvent = "floor" | "perfect" | "wider" | "miss" | "over";

export type Game = {
  width: number;
  height: number;
  time: number;
  over: boolean;
  floors: Floor[];
  /** The floor on its way across, and the way it is going. */
  next: Floor & { direction: number };
  /** Perfect floors in a row. */
  streak: number;
  pieces: Piece[];
  /** Seconds since the last floor was put down. */
  placed: number;
  /** Seconds since a floor missed the tower. */
  missed?: number;
  /** How far the view has moved up. */
  camera: number;
  message?: { text: string; age: number };
};

export function speed(floors: number) {
  return 165 + Math.min(floors * 7, 250);
}

/** How close to the middle counts as perfect. */
export function slack(floors: number) {
  return 4 + speed(floors) * 0.011;
}

/** How far to each side the next floor travels. */
export function reach(width: number) {
  return Math.min(width / 2 - 20, 250);
}

export function createGame(width: number, height: number): Game {
  return {
    width,
    height,
    time: 0,
    over: false,
    floors: [],
    next: { x: -reach(width), width: BASE_WIDTH, direction: 1 },
    streak: 0,
    pieces: [],
    placed: 1,
    camera: 0,
  };
}

export function score(game: Game) {
  return game.floors.length;
}

function drop(game: Game): GameEvent[] {
  const { floors, next } = game;
  const below = floors[floors.length - 1] ?? { x: 0, width: BASE_WIDTH };
  const level = floors.length;
  const off = next.x - below.x;
  const side = off < 0 ? -1 : 1;
  const events: GameEvent[] = ["floor"];
  let floor: Floor;

  if (Math.abs(off) <= slack(level)) {
    floor = { x: below.x, width: next.width };
    game.streak += 1;
    events[0] = "perfect";
    game.message = { text: "Perfect", age: 0 };
    if (game.streak >= PERFECT_ROW && floor.width < BASE_WIDTH) {
      floor.width = Math.min(BASE_WIDTH, floor.width + 14);
      events[0] = "wider";
      game.message = { text: `${game.streak} in a row, wider floor`, age: 0 };
    }
  } else {
    const left = Math.max(next.x - next.width / 2, below.x - below.width / 2);
    const right = Math.min(next.x + next.width / 2, below.x + below.width / 2);
    game.streak = 0;
    if (right - left < THINNEST) {
      game.pieces.push({ x: next.x, width: next.width, level, side, age: 0 });
      game.missed = 0;
      return ["miss"];
    }
    floor = { x: (left + right) / 2, width: right - left };
    const cut = next.width - floor.width;
    game.pieces.push({
      x: side < 0 ? left - cut / 2 : right + cut / 2,
      width: cut,
      level,
      side,
      age: 0,
    });
  }

  floors.push(floor);
  game.placed = 0;
  // The next floor comes from the other side.
  const direction = level % 2 ? 1 : -1;
  game.next = { x: -direction * reach(game.width), width: floor.width, direction };
  return events;
}

/** Moves the game forward by dt seconds and returns what happened. */
export function step(game: Game, dt: number, drops: boolean): GameEvent[] {
  if (game.over) return [];
  const events: GameEvent[] = [];
  const { next } = game;
  game.time += dt;
  game.placed += dt;

  if (game.missed !== undefined) {
    game.missed += dt;
    if (game.missed >= FALL_TIME) {
      game.over = true;
      events.push("over");
    }
  } else if (drops) {
    events.push(...drop(game));
  } else {
    const edge = reach(game.width);
    next.x += next.direction * speed(game.floors.length) * dt;
    if (Math.abs(next.x) > edge) {
      next.x = Math.sign(next.x) * edge;
      next.direction = -Math.sign(next.x);
    }
  }

  for (const piece of game.pieces) piece.age += dt;
  game.pieces = game.pieces.filter(({ age }) => age < 1.6);
  if (game.message) {
    game.message.age += dt;
    if (game.message.age > 1.2) game.message = undefined;
  }

  // Keep the top of the tower a little below the middle of the screen.
  const top = STEPS_HEIGHT + game.floors.length * FLOOR_HEIGHT;
  const wanted = Math.max(0, top - game.height * 0.42);
  game.camera += (wanted - game.camera) * Math.min(1, dt * 5);
  return events;
}
