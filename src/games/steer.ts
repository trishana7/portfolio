import type { Input } from "./CanvasGame";

/** How far you turn for each pixel that the mouse or a finger moves. */
const MOUSE = 0.0022;
const FINGER = 0.0046;
/** Up and down needs a steadier hand than around. */
const UP_DOWN = 0.85;
/** A quick swipe turns you this much further than a slow one. It counts as quick from here, in pixels a second. */
const SWIPE = 0.7;
const QUICK = 1100;
/** How far a thumb has to go for full speed, and how much of that does nothing. */
export const STICK = 44;
const STILL = 0.12;

type Spot = { x: number; y: number };

export type Steering = {
  /** Which way to walk, each from -1 to 1. */
  ahead: number;
  across: number;
  /** The keys that turn, from -1 to 1. */
  turn: number;
  /** How far the mouse or a finger turned you, in radians. */
  lookX: number;
  lookY: number;
  /** The left thumb: where it went down, and where it is now. */
  stick?: { from: Spot; to: Spot };
};

/** Turning with keys starts softly, so that a short press turns you only a little. It stops at once. */
export function easeTurn(now: number, wanted: number, dt: number) {
  return now + (wanted - now) * Math.min(1, dt * (wanted * now >= 0 && wanted ? 6 : 22));
}

/** Only the keys: W, A, S, D and the arrows. */
export function steerByKeys({ keys }: Input): Steering {
  const held = (...names: string[]) => Number(names.some((name) => keys.has(name)));
  return {
    ahead: held("ArrowUp", "w", "W") - held("ArrowDown", "s", "S"),
    across: held("d", "D") - held("a", "A"),
    turn: held("ArrowRight") - held("ArrowLeft"),
    lookX: 0,
    lookY: 0,
  };
}

/** Walking and looking in a 3D game, with keys and mouse or with two thumbs. */
export function steer(input: Input, width: number, dt: number): Steering {
  const { touch, x, moved, grabbed, fingers, lookSpeed } = input;
  const result = steerByKeys(input);
  if (!touch) {
    result.lookX = moved.x * MOUSE;
    result.lookY = moved.y * MOUSE;
    // A free mouse stops at the side of the game, so keep turning there.
    const side = x === null || grabbed ? 0 : x / width - 0.5;
    if (Math.abs(side) > 0.36) result.turn += Math.sign(side) * Math.min(1, (Math.abs(side) - 0.36) * 8);
  }
  for (const { from, to, moved: swipe } of fingers.values()) {
    if (from.x < width * 0.45) {
      const [across, down] = [to.x - from.x, to.y - from.y];
      const far = Math.hypot(across, down) || 1;
      const push = Math.max(0, Math.min(1, (far / STICK - STILL) / (1 - STILL)));
      result.stick = { from, to };
      result.across = (across / far) * push;
      result.ahead = (-down / far) * push;
    } else {
      const quick = Math.min(1, Math.hypot(swipe.x, swipe.y) / Math.max(dt, 0.001) / QUICK);
      const turned = FINGER * (1 + SWIPE * quick);
      result.lookX += swipe.x * turned;
      result.lookY += swipe.y * turned;
    }
  }
  result.turn *= lookSpeed;
  result.lookX *= lookSpeed;
  result.lookY *= lookSpeed * UP_DOWN;
  return result;
}
