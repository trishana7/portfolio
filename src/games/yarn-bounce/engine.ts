// The rules of Yarn Bounce. No drawing and no browser APIs in here.
// Heights go up: 0 is the desk, and the bookcase has no top.

export const WORLD_HEIGHT = 640;
/** The space between the two sides of the bookcase. */
export const COLUMN = 380;
export const BALL = 18;
export const DESK = 70;

const GRAVITY = 1250;
const BOUNCE = 640;
const SPRING = 1000;
const MAX_SPEED = 420;
/** How long the cat takes to catch a dropped ball. */
const CATCH_TIME = 1.3;

export type Shelf = {
  kind: "shelf" | "book" | "cushion";
  /** The middle of the shelf. */
  x: number;
  y: number;
  width: number;
  /** For shelves that slide: how far from home, and how fast. */
  slide?: { home: number; reach: number; pace: number; phase: number };
  /** Seconds since a loose book was knocked off. */
  falling?: number;
  color: number;
};

export type Button = { x: number; y: number; color: number };

export type GameEvent = "bounce" | "spring" | "book" | "button" | "drop" | "over";

export type Game = {
  width: number;
  height: number;
  time: number;
  over: boolean;
  ball: { x: number; y: number; vx: number; vy: number; spin: number };
  /** Seconds since the last bounce, for the squash. */
  landed: number;
  /** Where the ball has been, newest first. The loose end of the yarn. */
  trail: { x: number; y: number }[];
  sinceTrail: number;
  shelves: Shelf[];
  buttons: Button[];
  /** The height at the bottom of the screen. */
  camera: number;
  highest: number;
  found: number;
  /** Seconds since the ball dropped off the screen. */
  dropped?: number;
};

export function createGame(
  width: number,
  height: number,
  random: () => number = Math.random,
): Game {
  const game: Game = {
    width,
    height,
    time: 0,
    over: false,
    ball: { x: COLUMN / 2, y: DESK + BALL, vx: 0, vy: BOUNCE, spin: 0 },
    landed: 1,
    trail: [],
    sinceTrail: 0,
    shelves: [
      { kind: "shelf", x: COLUMN / 2, y: DESK, width: COLUMN, color: 0 },
    ],
    buttons: [],
    camera: 0,
    highest: DESK + BALL,
    found: 0,
  };
  build(game, random);
  return game;
}

export function score(game: Game) {
  return Math.floor((game.highest - DESK - BALL) / 10) + game.found * 25;
}

function between(low: number, high: number, random: () => number) {
  return low + random() * (high - low);
}

/**
 * Adds shelves above the screen. They get further apart and shorter. Each one
 * can be reached from the shelf below, so nobody gets stuck. Loose books are
 * extra steps in between.
 */
function build(game: Game, random: () => number) {
  while (true) {
    const below = game.shelves.findLast(({ kind }) => kind !== "book");
    if (!below || below.y > game.camera + game.height + 260) return;
    const hard = Math.min(below.y / 11000, 1);
    const home = below.slide?.home ?? below.x;
    const color = () => Math.floor(random() * 5);
    /** A place for a shelf of this width, near enough to the one below. */
    const place = (width: number) => {
      const edge = width / 2 + 6;
      return between(
        Math.max(edge, home - 190),
        Math.min(COLUMN - edge, home + 190),
        random,
      );
    };

    let gap = between(66 + 34 * hard, 96 + 36 * hard, random);
    if (below.y > 800 && random() < 0.16 + 0.2 * hard) {
      gap = Math.max(gap, 116);
      game.shelves.push({
        kind: "book",
        x: place(84),
        y: below.y + between(50, 64, random),
        width: 84,
        color: color(),
      });
    }

    const y = below.y + gap;
    const width = between(98 - 34 * hard, 124 - 40 * hard, random);
    const shelf: Shelf = { kind: "shelf", x: place(width), y, width, color: color() };
    const roll = random();
    if (y > 1500 && roll < 0.2 + 0.4 * hard) {
      const edge = width / 2 + 6;
      const reach = Math.min(70, shelf.x - edge, COLUMN - edge - shelf.x);
      if (reach > 15) {
        shelf.slide = {
          home: shelf.x,
          reach,
          pace: between(0.9, 1.4 + 0.6 * hard, random),
          phase: random() * 6,
        };
      }
    } else if (y > 350 && roll > 0.93) {
      shelf.kind = "cushion";
    }
    game.shelves.push(shelf);

    if (random() < 0.4) {
      game.buttons.push({
        x: between(24, COLUMN - 24, random),
        y: y + between(38, 74, random),
        color: color(),
      });
    }
  }
}

/** Where the player is steering: a direction, or a place to go to. */
export type Steer = { direction: number; x: number | null };

/** Moves the game forward by dt seconds and returns what happened. */
export function step(
  game: Game,
  dt: number,
  steer: Steer,
  random: () => number = Math.random,
): GameEvent[] {
  if (game.over) return [];
  const events: GameEvent[] = [];
  const { ball } = game;
  game.time += dt;
  game.landed += dt;

  if (game.dropped !== undefined) {
    game.dropped += dt;
    if (game.dropped >= CATCH_TIME) {
      game.over = true;
      events.push("over");
    }
    return events;
  }

  for (const shelf of game.shelves) {
    if (shelf.slide) {
      const { home, reach, pace, phase } = shelf.slide;
      shelf.x = home + Math.sin(game.time * pace + phase) * reach;
    }
    if (shelf.falling !== undefined) {
      shelf.falling += dt;
      shelf.y -= shelf.falling * 620 * dt;
    }
  }

  const wanted =
    steer.x === null
      ? steer.direction * MAX_SPEED
      : Math.max(-MAX_SPEED, Math.min(MAX_SPEED, (steer.x - ball.x) * 9));
  ball.vx += (wanted - ball.vx) * Math.min(1, dt * 11);
  ball.x += ball.vx * dt;
  if (ball.x < BALL || ball.x > COLUMN - BALL) {
    ball.x = Math.max(BALL, Math.min(COLUMN - BALL, ball.x));
    ball.vx *= -0.35;
  }
  ball.spin += (ball.vx / BALL) * dt;

  const feet = ball.y - BALL;
  // Exact for any frame rate, so every screen gets the same bounce.
  ball.y += ball.vy * dt - (GRAVITY * dt * dt) / 2;
  ball.vy -= GRAVITY * dt;

  if (ball.vy < 0) {
    // The highest shelf passed in this step, so that none is skipped.
    const landing = game.shelves.findLast(
      (shelf) =>
        shelf.falling === undefined &&
        feet >= shelf.y - 1 &&
        ball.y - BALL <= shelf.y &&
        Math.abs(ball.x - shelf.x) < shelf.width / 2 + BALL * 0.6,
    );
    if (landing) {
      ball.y = landing.y + BALL;
      ball.vy = landing.kind === "cushion" ? SPRING : BOUNCE;
      game.landed = 0;
      if (landing.kind === "book") {
        landing.falling = 0;
        events.push("book");
      } else {
        events.push(landing.kind === "cushion" ? "spring" : "bounce");
      }
    }
  }

  game.buttons = game.buttons.filter((button) => {
    if (button.y < game.camera - 20) return false;
    if (Math.hypot(button.x - ball.x, button.y - ball.y) > BALL + 13) return true;
    game.found += 1;
    events.push("button");
    return false;
  });

  game.sinceTrail += dt;
  if (game.sinceTrail > 0.028) {
    game.sinceTrail = 0;
    game.trail.unshift({ x: ball.x, y: ball.y });
    game.trail.length = Math.min(game.trail.length, 16);
  }

  game.highest = Math.max(game.highest, ball.y);
  game.camera = Math.max(game.camera, ball.y - game.height * 0.5);
  game.shelves = game.shelves.filter(({ y }) => y > game.camera - 40);
  build(game, random);

  if (ball.y < game.camera - 60) {
    game.dropped = 0;
    events.push("drop");
  }
  return events;
}
