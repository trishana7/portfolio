// The island of Last One Standing, seen from above. No drawing in here.
import { seededRandom } from "@/lib/random";

export type Point = { x: number; y: number };

/** The map is a square this wide. */
export const MAP = 2400;
/** The sea around the island, and how round its corners are. */
export const SHORE = 110;
export const CORNER = 420;

export type House = { x: number; y: number; w: number; h: number; roof: number };
export type Wall = { x: number; y: number; w: number; h: number };
export type Round = { x: number; y: number; r: number };
export type Place = Round & { name: string };

export const places: Place[] = [
  { name: "Old Bazaar", x: 500, y: 520, r: 300 },
  { name: "Tea Garden", x: 1880, y: 500, r: 300 },
  { name: "Temple", x: 1200, y: 1180, r: 290 },
  { name: "Lake", x: 540, y: 1860, r: 320 },
  { name: "Fort", x: 1860, y: 1870, r: 310 },
  { name: "Pine Wood", x: 380, y: 1190, r: 240 },
  { name: "Riverside", x: 2030, y: 1190, r: 240 },
  { name: "Farm", x: 1200, y: 430, r: 250 },
  { name: "Marigold Field", x: 1210, y: 1990, r: 260 },
];

/** The pagoda in the middle. It is solid, like the houses. */
export const temple = { x: 1110, y: 1090, w: 180, h: 180 };

export const houses: House[] = [
  // Old Bazaar: two rows with a lane between them.
  { x: 290, y: 350, w: 130, h: 110, roof: 0 },
  { x: 455, y: 330, w: 110, h: 130, roof: 1 },
  { x: 605, y: 360, w: 140, h: 100, roof: 2 },
  { x: 280, y: 570, w: 120, h: 130, roof: 2 },
  { x: 450, y: 580, w: 150, h: 105, roof: 0 },
  { x: 650, y: 565, w: 105, h: 125, roof: 1 },
  // Tea Garden, Farm, Riverside.
  { x: 2030, y: 300, w: 130, h: 105, roof: 0 },
  { x: 1010, y: 330, w: 170, h: 110, roof: 0 },
  { x: 1290, y: 400, w: 115, h: 135, roof: 2 },
  { x: 1950, y: 1010, w: 120, h: 120, roof: 1 },
  { x: 2090, y: 1200, w: 110, h: 140, roof: 0 },
  { x: 1890, y: 1260, w: 140, h: 105, roof: 2 },
  // Lake and Fort.
  { x: 270, y: 1590, w: 130, h: 105, roof: 1 },
  { x: 800, y: 1960, w: 115, h: 130, roof: 0 },
  { x: 1790, y: 1800, w: 150, h: 130, roof: 2 },
  // On their own between the villages.
  { x: 830, y: 860, w: 125, h: 105, roof: 1 },
  { x: 1520, y: 1500, w: 130, h: 115, roof: 0 },
  { x: 1500, y: 800, w: 110, h: 120, roof: 2 },
];

export const walls: Wall[] = [
  // The fort has a gap in every side.
  { x: 1650, y: 1670, w: 150, h: 20 },
  { x: 1920, y: 1670, w: 150, h: 20 },
  { x: 1650, y: 2050, w: 150, h: 20 },
  { x: 1920, y: 2050, w: 150, h: 20 },
  { x: 1650, y: 1690, w: 20, h: 110 },
  { x: 1650, y: 1920, w: 20, h: 130 },
  { x: 2050, y: 1690, w: 20, h: 110 },
  { x: 2050, y: 1920, w: 20, h: 130 },
  // Low walls around the temple square.
  { x: 970, y: 950, w: 150, h: 18 },
  { x: 1280, y: 950, w: 150, h: 18 },
  { x: 970, y: 1400, w: 150, h: 18 },
  { x: 1280, y: 1400, w: 150, h: 18 },
  // Farm fence.
  { x: 1000, y: 580, w: 200, h: 14 },
];

/** Nobody can walk through the lake, but shots fly over it. */
export const lakes: Round[] = [
  { x: 520, y: 1850, r: 150 },
  { x: 620, y: 1910, r: 110 },
];

export const paths: Point[][] = [
  [{ x: 180, y: 515 }, { x: 860, y: 515 }, { x: 1200, y: 720 }, { x: 1200, y: 1500 }, { x: 1210, y: 2200 }],
  [{ x: 860, y: 515 }, { x: 1240, y: 300 }, { x: 1880, y: 500 }, { x: 2050, y: 880 }, { x: 1860, y: 1190 }, { x: 1200, y: 1180 }],
  [{ x: 1200, y: 1180 }, { x: 560, y: 1190 }, { x: 330, y: 1500 }, { x: 330, y: 1760 }],
  [{ x: 1860, y: 1190 }, { x: 1860, y: 2190 }],
];

function insideRect(p: Point, rect: Wall, gap: number) {
  const x = Math.max(rect.x, Math.min(rect.x + rect.w, p.x));
  const y = Math.max(rect.y, Math.min(rect.y + rect.h, p.y));
  return Math.hypot(p.x - x, p.y - y) < gap;
}

const nearRound = (p: Point, round: Round, gap: number) =>
  Math.hypot(p.x - round.x, p.y - round.y) < round.r + gap;

export const rects: Wall[] = [...houses, ...walls, temple];

/** The nearest spot on dry land, this far from the shore. */
export function toLand(x: number, y: number, gap: number): Point {
  const low = SHORE + gap;
  const high = MAP - low;
  const spot = { x: Math.max(low, Math.min(high, x)), y: Math.max(low, Math.min(high, y)) };
  const round = CORNER - gap;
  const cx = Math.max(SHORE + CORNER, Math.min(MAP - SHORE - CORNER, spot.x));
  const cy = Math.max(SHORE + CORNER, Math.min(MAP - SHORE - CORNER, spot.y));
  const away = Math.hypot(spot.x - cx, spot.y - cy);
  if (away <= round) return spot;
  return { x: cx + ((spot.x - cx) / away) * round, y: cy + ((spot.y - cy) / away) * round };
}

function scatter() {
  const random = seededRandom(47);
  const trees: Round[] = [];
  const rocks: Round[] = [];
  const bushes: Round[] = [];
  // Room enough between any two things for someone to walk through.
  const open = (p: Point, gap: number) => {
    const land = toLand(p.x, p.y, gap + 40);
    return (
      Math.hypot(land.x - p.x, land.y - p.y) < 1 &&
      !rects.some((rect) => insideRect(p, rect, gap + 40)) &&
      ![...lakes, ...trees, ...rocks, ...bushes].some((round) => nearRound(p, round, gap + 40))
    );
  };
  const put = (list: Round[], p: Point, r: number) => {
    if (open(p, r)) list.push({ ...p, r });
  };

  // Rows of tea to hide in.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 5; i++) put(bushes, { x: 1680 + i * 106, y: 440 + row * 108 }, 32);
  }
  // Pines, close together.
  for (let i = 0; i < 70; i++) {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random()) * 225;
    put(trees, { x: 390 + Math.cos(angle) * far, y: 1190 + Math.sin(angle) * far }, 15 + random() * 4);
  }
  for (const list of [trees, rocks, bushes]) {
    const count = list === trees ? 62 : 34;
    for (let i = 0; i < count; i++) {
      const p = { x: SHORE + random() * (MAP - SHORE * 2), y: SHORE + random() * (MAP - SHORE * 2) };
      const r = list === trees ? 14 + random() * 6 : list === rocks ? 18 + random() * 18 : 34 + random() * 12;
      put(list, p, r);
    }
  }
  const flowers = Array.from({ length: 190 }, () => {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random()) * 250;
    return { x: 1210 + Math.cos(angle) * far * 1.2, y: 1990 + Math.sin(angle) * far * 0.75, r: 4 + random() * 4 };
  }).filter((p) => !nearRound(p, { x: 1210, y: p.y, r: 0 }, 34));
  // Darker grass, so that you can see how fast you move.
  const patches = Array.from({ length: 150 }, () => ({
    x: SHORE + 60 + random() * (MAP - SHORE * 2 - 120),
    y: SHORE + 60 + random() * (MAP - SHORE * 2 - 120),
    r: 18 + random() * 44,
  })).filter(({ x, y, r }) => Math.hypot(toLand(x, y, r + 20).x - x, toLand(x, y, r + 20).y - y) < 1);
  return { trees, rocks, bushes, flowers, patches };
}

export const { trees, rocks, bushes, flowers, patches } = scatter();

const solidRounds: Round[] = [...trees, ...rocks];
const walkRounds: Round[] = [...solidRounds, ...lakes];

export function isFree(x: number, y: number, gap: number) {
  const land = toLand(x, y, gap);
  return (
    Math.hypot(land.x - x, land.y - y) < 1 &&
    !rects.some((rect) => insideRect({ x, y }, rect, gap)) &&
    !walkRounds.some((round) => nearRound({ x, y }, round, gap))
  );
}

/** The closest place to here where someone can stand. */
export function freeSpot(x: number, y: number, gap = 24): Point {
  const start = toLand(x, y, gap);
  for (let far = 0; far < 600; far += 14) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const spot = { x: start.x + Math.cos(angle) * far, y: start.y + Math.sin(angle) * far };
      if (isFree(spot.x, spot.y, gap)) return spot;
    }
  }
  return start;
}

/** Pushes someone out of anything solid. Keeps x and y on the island. */
export function keepOut(spot: Point, r: number) {
  // Leaving one thing can push them into the next, so go around twice.
  pushOut(spot, r);
  pushOut(spot, r);
}

function pushOut(spot: Point, r: number) {
  for (const rect of rects) {
    const x = Math.max(rect.x, Math.min(rect.x + rect.w, spot.x));
    const y = Math.max(rect.y, Math.min(rect.y + rect.h, spot.y));
    const dx = spot.x - x;
    const dy = spot.y - y;
    const away = Math.hypot(dx, dy);
    if (away >= r) continue;
    if (away > 0) {
      spot.x = x + (dx / away) * r;
      spot.y = y + (dy / away) * r;
      continue;
    }
    // Right inside: leave by the nearest side.
    const sides = [spot.x - rect.x, rect.x + rect.w - spot.x, spot.y - rect.y, rect.y + rect.h - spot.y];
    const side = sides.indexOf(Math.min(...sides));
    if (side === 0) spot.x = rect.x - r;
    else if (side === 1) spot.x = rect.x + rect.w + r;
    else if (side === 2) spot.y = rect.y - r;
    else spot.y = rect.y + rect.h + r;
  }
  for (const round of walkRounds) {
    const dx = spot.x - round.x;
    const dy = spot.y - round.y;
    const away = Math.hypot(dx, dy) || 0.01;
    if (away >= r + round.r) continue;
    spot.x = round.x + (dx / away) * (r + round.r);
    spot.y = round.y + (dy / away) * (r + round.r);
  }
  const land = toLand(spot.x, spot.y, r);
  spot.x = land.x;
  spot.y = land.y;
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

function crossRect(from: Point, dx: number, dy: number, rect: Wall) {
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

/** How far along a line the first house or wall is. */
export function crossWall(from: Point, dx: number, dy: number) {
  let first = Infinity;
  for (const rect of rects) first = Math.min(first, crossRect(from, dx, dy, rect));
  return first;
}

/** How far a shot gets along a line before a house, wall, tree or rock stops it. */
export function crossSolid(from: Point, dx: number, dy: number) {
  let first = crossWall(from, dx, dy);
  for (const round of solidRounds) first = Math.min(first, crossRound(from, dx, dy, round));
  return first;
}

export function canSee(from: Point, to: Point) {
  return crossSolid(from, to.x - from.x, to.y - from.y) === Infinity;
}

export function inBush({ x, y }: Point) {
  return bushes.some((bush) => Math.hypot(bush.x - x, bush.y - y) < bush.r + 4);
}
