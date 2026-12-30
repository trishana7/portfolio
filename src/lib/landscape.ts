import { seededRandom } from "./random";

type Ridge = {
  seed: number;
  base: number;
  height: number;
  rough?: number;
  /** Flips the range left to right. */
  mirror?: boolean;
};

/**
 * The outline of a mountain range, from left to right. Both ends are at the
 * same height, so copies can sit side by side without a step.
 */
export function ridgePoints(
  width: number,
  { seed, base, height, rough = 0.54, mirror = false }: Ridge,
): [number, number][] {
  const random = seededRandom(seed);
  let line = [0.4, 0.4];
  let range = 1;
  while (line.length < 97) {
    const next: number[] = [];
    line.forEach((value, i) => {
      if (i > 0) next.push((line[i - 1] + value) / 2 + (random() - 0.5) * range);
      next.push(value);
    });
    line = next;
    range *= rough;
  }
  if (mirror) line.reverse();
  const low = Math.min(...line);
  const high = Math.max(...line);
  return line.map((value, i) => [
    Math.round((i / (line.length - 1)) * width),
    // Raising to a power flattens the valleys and keeps the peaks sharp.
    Math.round(base - ((value - low) / (high - low)) ** 1.35 * height),
  ]);
}

export function ridgePath(width: number, bottom: number, ridge: Ridge) {
  const line = ridgePoints(width, ridge).map(([x, y]) => `L${x} ${y}`);
  return `M0 ${bottom}${line.join("")}L${width} ${bottom}Z`;
}

type City = {
  seed: number;
  width: number;
  bottom: number;
  /** Lowest and highest roof, as y values. */
  roofs: [number, number];
  /** Leave a gap here for something drawn separately. */
  gap?: [number, number];
};

/** Flat-roofed blocks with water tanks and aerials, plus their lit windows. */
export function cityPaths({ seed, width, bottom, roofs, gap }: City) {
  const random = seededRandom(seed);
  let blocks = "";
  let windows = "";
  let x = 0;
  while (x < width) {
    const w = Math.min(30 + Math.round(random() * 44), width - x);
    const y = Math.round(roofs[0] + random() * (roofs[1] - roofs[0]));
    if (gap && x + w > gap[0] && x < gap[1]) {
      x = gap[1];
      continue;
    }
    blocks += `M${x} ${bottom}V${y}h${w}V${bottom}Z`;
    const roof = random();
    if (w > 36 && roof < 0.3) blocks += `M${x + 6} ${y}v-11h12v11Z`;
    else if (w > 36 && roof < 0.55) blocks += `M${x + w - 22} ${y}v-15h18v15Z`;
    else if (roof < 0.75) blocks += `M${x + 9} ${y}v-22h1.5v22Z`;
    for (let wy = y + 10; wy < bottom - 8; wy += 15) {
      for (let wx = x + 7; wx < x + w - 8; wx += 11) {
        if (random() < 0.24) windows += `M${wx} ${wy}h4v6h-4Z`;
      }
    }
    x += w;
  }
  return { blocks, windows };
}
