// Where a 3D game looks from, and where things then are on the screen. It is
// plain arithmetic, so the rules can use it too.
import type { Point } from "./walls";

/** z is the height above the ground. */
export type Spot = Point & { z: number };
export type Eye = Spot & {
  /** The way it looks: around, where 0 is east, and up. */
  face: number;
  pitch: number;
  /** How much it sees from top to bottom, in radians. */
  angle: number;
};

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
