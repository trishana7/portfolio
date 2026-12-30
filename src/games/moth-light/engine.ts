// The rules of Moth Light. No drawing and no browser APIs in here.

/** The world is always this tall; its width follows the shape of the screen. */
export const WORLD_HEIGHT = 480;
export const GROUND = 408;
export const MAX_LIVES = 3;

const CEILING = 34;
const MOTH_RADIUS = 19;
const SPAWN_MARGIN = 70;

type Position = { x: number; y: number };

export type Item = Position &
  (
    | { kind: "firefly" }
    | { kind: "skill"; name: string; color: number }
    | { kind: "bloom" }
    | { kind: "bat"; baseY: number; phase: number }
    | { kind: "rain" }
  );

export type GameEvent = "firefly" | "skill" | "bloom" | "hit" | "complete" | "over";

export type Game = {
  width: number;
  height: number;
  time: number;
  distance: number;
  bonus: number;
  lives: number;
  over: boolean;
  moth: Position & { vy: number };
  tail: Position[];
  /** Seconds left in which the moth cannot be hurt. */
  safeFor: number;
  items: Item[];
  nextSpawnIn: number;
  sinceSkill: number;
  /** Skills still to catch. One that flies past goes to the back of the line. */
  waiting: string[];
  caught: string[];
  total: number;
  popups: (Position & { text: string; age: number })[];
};

const radius: Record<Item["kind"], number> = {
  firefly: 13,
  skill: 24,
  bloom: 18,
  bat: 15,
  rain: 32,
};

function shuffle<T>(list: T[], random: () => number) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function mothX(width: number) {
  return Math.min(width * 0.28, 210);
}

export function createGame(
  skills: string[],
  width: number,
  random: () => number = Math.random,
): Game {
  const moth = { x: mothX(width), y: 190, vy: 0 };
  return {
    width,
    height: WORLD_HEIGHT,
    time: 0,
    distance: 0,
    bonus: 0,
    lives: MAX_LIVES,
    over: false,
    moth,
    tail: Array.from({ length: 5 }, (_, i) => ({
      x: moth.x - i * 11,
      y: moth.y + 34 + i * 4,
    })),
    safeFor: 1.5,
    items: [],
    nextSpawnIn: 120,
    sinceSkill: 0,
    waiting: shuffle(skills, random),
    caught: [],
    total: skills.length,
    popups: [],
  };
}

export function score(game: Game) {
  return Math.floor(game.distance / 10) + game.bonus;
}

export function speed(game: Game) {
  return 185 + Math.min(game.distance / 90, 190);
}

function spawn(game: Game, random: () => number) {
  const x = game.width + SPAWN_MARGIN;
  const y = 70 + random() * (GROUND - 150);
  // Gaps grow with speed, so there is always about the same time to react.
  const gap = speed(game) * (0.95 + random() * 0.35);
  game.nextSpawnIn = gap;

  if (game.sinceSkill >= 3 && game.waiting.length > 0) {
    const name = game.waiting.shift()!;
    const color = game.total - game.waiting.length;
    game.items.push({ kind: "skill", x, y, name, color });
    game.sinceSkill = 0;
    return;
  }
  game.sinceSkill += 1;

  const roll = random();
  if (roll < 0.09 && game.lives < MAX_LIVES) {
    game.items.push({ kind: "bloom", x, y });
  } else if (roll < 0.4) {
    const rise = random() * 60 - 30;
    for (let i = 0; i < 5; i++) {
      game.items.push({
        kind: "firefly",
        x: x + i * 34,
        y: y + Math.sin((i / 4) * Math.PI) * rise,
      });
    }
    game.nextSpawnIn += 130;
  } else {
    // Many hazards aim at the moth, so no height is safe to sit at.
    const aimed = random() < 0.45;
    const hazardY = Math.max(50, Math.min(aimed ? game.moth.y : y, GROUND - 130));
    if (roll < 0.76) {
      game.items.push({
        kind: "bat",
        x,
        y: hazardY,
        baseY: hazardY,
        phase: random() * 6,
      });
    } else {
      game.items.push({ kind: "rain", x, y: hazardY });
    }
  }
}

function moveTail(game: Game, drift: number, dt: number) {
  const length = 5 + game.caught.length;
  const { tail, moth } = game;
  while (tail.length < length) tail.push({ ...tail[tail.length - 1] });
  tail[0] = { x: moth.x - 8, y: moth.y + 32 };
  for (let i = 1; i < tail.length; i++) {
    const before = tail[i - 1];
    const x = tail[i].x - drift * 0.6 - before.x;
    const y =
      tail[i].y + 46 * dt + Math.sin(game.time * 6 - i * 0.8) * 0.7 - before.y;
    const distance = Math.hypot(x, y) || 1;
    tail[i] = {
      x: before.x + (x / distance) * 13,
      y: before.y + (y / distance) * 13,
    };
  }
}

/** Moves the game forward by dt seconds and returns what happened. */
export function step(
  game: Game,
  dt: number,
  climbing: boolean,
  random: () => number = Math.random,
): GameEvent[] {
  if (game.over) return [];
  const events: GameEvent[] = [];
  const { moth } = game;
  const drift = speed(game) * dt;

  game.time += dt;
  game.distance += drift;
  game.safeFor = Math.max(0, game.safeFor - dt);

  moth.vy += (climbing ? -980 : 700) * dt;
  moth.vy = Math.max(-270, Math.min(290, moth.vy));
  moth.y += moth.vy * dt;
  if (moth.y < CEILING) {
    moth.y = CEILING;
    moth.vy = Math.max(0, moth.vy);
  }

  function hurt() {
    if (game.safeFor > 0) return;
    game.lives -= 1;
    game.safeFor = 1.8;
    events.push("hit");
    if (game.lives === 0) {
      game.over = true;
      events.push("over");
    }
  }

  // The hedges cost a life, then bounce the moth back up.
  if (moth.y > GROUND - MOTH_RADIUS) {
    moth.y = GROUND - MOTH_RADIUS;
    moth.vy = -290;
    hurt();
  }

  moveTail(game, drift, dt);

  game.nextSpawnIn -= drift;
  if (game.nextSpawnIn <= 0) spawn(game, random);

  game.items = game.items.filter((item) => {
    item.x -= drift;
    if (item.kind === "bat") {
      item.x -= 45 * dt;
      item.y = item.baseY + Math.sin(game.time * 2.6 + item.phase) * 26;
    }
    if (item.x < -SPAWN_MARGIN) {
      if (item.kind === "skill") game.waiting.push(item.name);
      return false;
    }

    const reach = radius[item.kind] + MOTH_RADIUS;
    if (Math.hypot(item.x - moth.x, item.y - moth.y) > reach) return true;

    if (item.kind === "bat" || item.kind === "rain") {
      hurt();
      return true;
    }

    const { x, y } = item;
    if (item.kind === "firefly") {
      game.bonus += 10;
      events.push("firefly");
    } else if (item.kind === "bloom") {
      game.bonus += 50;
      game.lives = Math.min(MAX_LIVES, game.lives + 1);
      game.popups.push({ x, y, text: "Moonflower! Extra moth", age: 0 });
      events.push("bloom");
    } else {
      game.bonus += 100;
      game.caught.push(item.name);
      game.popups.push({ x, y, text: `+100 ${item.name}`, age: 0 });
      events.push("skill");
      if (game.caught.length === game.total) {
        game.bonus += 1000;
        game.popups.push({
          x: moth.x,
          y: moth.y - 50,
          text: "Every skill! +1000",
          age: 0,
        });
        events.push("complete");
      }
    }
    return false;
  });

  for (const popup of game.popups) {
    popup.age += dt;
    popup.y -= 34 * dt;
  }
  game.popups = game.popups.filter(({ age }) => age < 1.5);

  return events;
}
