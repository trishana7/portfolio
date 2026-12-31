// Plain arithmetic for games in which people walk around things. It looks from
// above: x goes right and y goes down.

export type Point = { x: number; y: number };
export type Wall = { x: number; y: number; w: number; h: number };
export type Round = { x: number; y: number; r: number };

/** Whether a point is in a rectangle, or closer to it than this gap. */
export function insideRect(p: Point, rect: Wall, gap: number) {
  const x = Math.max(rect.x, Math.min(rect.x + rect.w, p.x));
  const y = Math.max(rect.y, Math.min(rect.y + rect.h, p.y));
  return Math.hypot(p.x - x, p.y - y) < gap;
}

/** Pushes someone who is this wide out of a rectangle. */
export function leaveRect(spot: Point, rect: Wall, r: number) {
  const x = Math.max(rect.x, Math.min(rect.x + rect.w, spot.x));
  const y = Math.max(rect.y, Math.min(rect.y + rect.h, spot.y));
  const dx = spot.x - x;
  const dy = spot.y - y;
  const away = Math.hypot(dx, dy);
  if (away >= r) return;
  if (away > 0) {
    spot.x = x + (dx / away) * r;
    spot.y = y + (dy / away) * r;
    return;
  }
  // Right inside: leave by the nearest side.
  const sides = [spot.x - rect.x, rect.x + rect.w - spot.x, spot.y - rect.y, rect.y + rect.h - spot.y];
  const side = sides.indexOf(Math.min(...sides));
  if (side === 0) spot.x = rect.x - r;
  else if (side === 1) spot.x = rect.x + rect.w + r;
  else if (side === 2) spot.y = rect.y - r;
  else spot.y = rect.y + rect.h + r;
}

/** Pushes someone who is this wide out of a circle. */
export function leaveRound(spot: Point, round: Round, r: number) {
  const dx = spot.x - round.x;
  const dy = spot.y - round.y;
  const away = Math.hypot(dx, dy) || 0.01;
  if (away >= r + round.r) return;
  spot.x = round.x + (dx / away) * (r + round.r);
  spot.y = round.y + (dy / away) * (r + round.r);
}

/** How far along a line it first enters a circle, from 0 to 1, or Infinity. */
export function crossRound(from: Point, dx: number, dy: number, round: Round) {
  const fx = from.x - round.x;
  const fy = from.y - round.y;
  const a = dx * dx + dy * dy;
  const b = fx * dx + fy * dy;
  const c = fx * fx + fy * fy - round.r * round.r;
  if (c <= 0) return 0;
  const root = b * b - a * c;
  if (a === 0 || root < 0) return Infinity;
  const t = (-b - Math.sqrt(root)) / a;
  return t >= 0 && t <= 1 ? t : Infinity;
}

/** The same for a rectangle. */
export function crossRect(from: Point, dx: number, dy: number, rect: Wall) {
  let enter = 0;
  let leave = 1;
  for (const [start, step, low, high] of [
    [from.x, dx, rect.x, rect.x + rect.w],
    [from.y, dy, rect.y, rect.y + rect.h],
  ]) {
    if (step === 0) {
      if (start < low || start > high) return Infinity;
      continue;
    }
    const a = (low - start) / step;
    const b = (high - start) / step;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter <= leave ? enter : Infinity;
}
