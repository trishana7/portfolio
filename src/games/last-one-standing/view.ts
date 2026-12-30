// Where the camera of Last One Standing is and what it looks at. It is plain
// arithmetic, so the rules can use it too: you hit what is in the crosshair.
import { BODY, DROP_TIME, type Fighter, type Game, guns } from "./engine";
import { canSee, crossRound, crossSolid, crossWall, inBush, type Point } from "./map";

/** Heights above the ground. */
export const EYES = 60;
export const GUN = 46;
export const TALL = 72;
export const CHEST = 42;
/** On the screen, the crosshair may be this far from someone and still hit. */
const HELP = 38;

/** How far behind you, and how far to your right, the camera is. */
const BEHIND = 112;
const BESIDE = 25;
const ABOVE = 15;
const FAR = 1300;
const SKY = 760;

export type Spot = Point & { z: number };
export type Eye = Spot & {
  /** The way it looks: around, where 0 is east, and up. */
  face: number;
  pitch: number;
  /** How much it sees from top to bottom, in radians. */
  angle: number;
  /** How far it is from you. */
  away: number;
};

/** How high you still are on your parachute. */
export function fallHeight(game: Game) {
  const left = Math.max(0, 1 - game.dropped / DROP_TIME);
  return SKY * left ** 1.35;
}

/** From you to the camera, if nothing is in the way. */
function backwards({ fighters: [{ face }], pitch }: Game, far: number) {
  const flat = far * Math.cos(pitch);
  return {
    x: -Math.cos(face) * flat - Math.sin(face) * BESIDE,
    y: -Math.sin(face) * flat + Math.cos(face) * BESIDE,
  };
}

function shareOf(free: number, long: number) {
  return free === Infinity ? 1 : Math.max(0.08, free - 12 / long);
}

/** How much of its way back the camera can go, from 0 to 1. */
export function roomBehind(game: Game) {
  const { x, y } = backwards(game, BEHIND);
  return shareOf(crossSolid(game.fighters[0], x, y), Math.hypot(x, y));
}

export function eyeOf(game: Game): Eye {
  const { pitch, width, height, close } = game;
  const [me] = game.fighters;
  const high = fallHeight(game);
  const ahead = { x: Math.cos(me.face), y: Math.sin(me.face) };
  // A phone held upright would otherwise see very little to the sides.
  const angle = width < height ? 1.24 : 1.02;
  if (close && !high) {
    return { x: me.x + ahead.x * 5, y: me.y + ahead.y * 5, z: EYES + 1, face: me.face, pitch, angle, away: 0 };
  }
  const far = BEHIND + high * 0.16;
  const { x, y } = backwards(game, far);
  const long = Math.hypot(x, y);
  // Come closer rather than look through a wall.
  const share = high ? 1 : Math.min(game.back, shareOf(crossWall(me, x, y), long));
  const z = Math.max(12, EYES + ABOVE - Math.sin(pitch) * far * share) + high;
  return { x: me.x + x * share, y: me.y + y * share, z, face: me.face, pitch, angle, away: long * share };
}

/** They hide in a bush, and have not given themselves away by shooting. */
export function isHidden(fighter: Fighter) {
  return fighter.shot > 1.2 && inBush(fighter);
}

/** The rival closest to the crosshair, if one is near enough to it. */
function rivalNearAim(game: Game, eye: Eye) {
  const { fighters, width, height } = game;
  const [me] = fighters;
  let best: Fighter | undefined;
  let least = HELP;
  for (const rival of fighters) {
    if (rival.id === 0 || rival.out || isHidden(rival)) continue;
    if (Math.hypot(rival.x - me.x, rival.y - me.y) > guns[me.gun].reach * 0.95) continue;
    const at = toScreen(eye, { x: rival.x, y: rival.y, z: CHEST }, width, height);
    if (!at) continue;
    const across = Math.max(0, Math.abs(at.x - width / 2) - BODY * at.size);
    const down = Math.max(0, Math.abs(at.y - height / 2) - (TALL / 2) * at.size);
    const off = Math.hypot(across, down);
    if (off < least && canSee(me, rival)) {
      least = off;
      best = rival;
    }
  }
  return best;
}

/** What is in the middle of the screen, and which rival, if any. */
export function aimOf(game: Game, eye: Eye): Spot & { rival?: number } {
  const near = rivalNearAim(game, eye);
  if (near) return { x: near.x, y: near.y, z: CHEST, rival: near.id };
  const flat = Math.cos(eye.pitch);
  const dx = Math.cos(eye.face) * flat;
  const dy = Math.sin(eye.face) * flat;
  const dz = Math.sin(eye.pitch);
  // Nothing between the camera and you counts.
  const start = eye.away + BODY;
  const from = { x: eye.x + dx * start, y: eye.y + dy * start };
  const long = FAR - start;
  let first = long;
  const wall = crossSolid(from, dx * long, dy * long) * long;
  if (wall > 30 && wall < first) first = wall;
  if (dz < 0) first = Math.min(first, Math.max(20, eye.z / -dz - start));
  for (const { id, out, x, y } of game.fighters) {
    if (id === 0 || out) continue;
    const at = crossRound(from, dx * long, dy * long, { x, y, r: BODY + 6 }) * long;
    const z = eye.z + dz * (start + at);
    if (at < first && z > 0 && z < TALL + 6) {
      first = at + BODY;
    }
  }
  const along = start + first;
  return { x: eye.x + dx * along, y: eye.y + dy * along, z: eye.z + dz * along };
}

/** Where something is on the screen, or nothing if it is behind the camera. */
export function toScreen(eye: Eye, spot: Spot, width: number, height: number) {
  const x = spot.x - eye.x;
  const y = spot.y - eye.y;
  const z = spot.z - eye.z;
  const cos = Math.cos(eye.face);
  const sin = Math.sin(eye.face);
  const flat = x * cos + y * sin;
  const depth = flat * Math.cos(eye.pitch) + z * Math.sin(eye.pitch);
  if (depth < 8) return undefined;
  const size = height / 2 / Math.tan(eye.angle / 2) / depth;
  return {
    x: width / 2 + (y * cos - x * sin) * size,
    y: height / 2 - (z * Math.cos(eye.pitch) - flat * Math.sin(eye.pitch)) * size,
    size,
    depth,
  };
}
