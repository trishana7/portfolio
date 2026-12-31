import type { Input } from "./CanvasGame";

/** How far you turn for each pixel that the mouse or a finger moves. */
const MOUSE = 0.0023;
const FINGER = 0.0056;
/** How far a thumb has to go for full speed. */
export const STICK = 44;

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

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));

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
export function steer(input: Input, width: number): Steering {
  const { touch, x, moved, grabbed, fingers } = input;
  const result = steerByKeys(input);
  if (!touch) {
    // Browsers sometimes report one huge jump.
    result.lookX = clamp(moved.x, 260) * MOUSE;
    result.lookY = clamp(moved.y, 260) * MOUSE;
    // A free mouse stops at the side of the game, so keep turning there.
    const side = x === null || grabbed ? 0 : x / width - 0.5;
    if (Math.abs(side) > 0.36) result.turn += Math.sign(side) * Math.min(1, (Math.abs(side) - 0.36) * 8);
  }
  for (const { from, last, to } of fingers.values()) {
    if (from.x < width * 0.45) {
      result.stick = { from, to };
      result.across = clamp((to.x - from.x) / STICK, 1);
      result.ahead = clamp((from.y - to.y) / STICK, 1);
    } else {
      result.lookX += (to.x - last.x) * FINGER;
      result.lookY += (to.y - last.y) * FINGER;
    }
  }
  return result;
}
