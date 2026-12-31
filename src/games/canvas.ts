import { cityPaths, ridgePath } from "@/lib/landscape";
import { seededRandom } from "@/lib/random";
import { readPalette } from "@/lib/theme";

import { STICK, type Steering } from "./steer";

export type Ctx = CanvasRenderingContext2D;

export const MOON = "#fff0cf";
export const LAMP = "#ffd68a";
export const INK = "#4b2b33";

/** Mixes two colours such as "#ff8800" or "rgb(255, 136, 0)". */
export function mix(a: string, b: string, share: number) {
  const part = (color: string, i: number) =>
    color.startsWith("#") ? parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) : Number(color.match(/[\d.]+/g)?.[i]);
  const parts = [0, 1, 2].map((i) => Math.round(part(a, i) * (1 - share) + part(b, i) * share));
  return `rgb(${parts.join()})`;
}

export function disc(ctx: Ctx, color: string, x: number, y: number, r: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function box(
  ctx: Ctx,
  color: string,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number | number[] = 0,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

/** White text with a dark edge, to read on any background. */
export function drawLabel(ctx: Ctx, text: string, x: number, y: number) {
  ctx.strokeStyle = "rgba(30,14,26,.72)";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.fillStyle = "#ffffff";
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

/** Keys to press and what they do, in a dark box around this place. */
export function drawKeys(ctx: Ctx, { keys, text }: { keys: string[]; text: string }, middle: number, y: number, font: string) {
  ctx.font = `600 19px ${font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const caps = keys.map((name) => ({ name, wide: Math.max(34, ctx.measureText(name).width + 20) }));
  const wide = caps.reduce((sum, cap) => sum + cap.wide + 6, 0) + ctx.measureText(text).width + 38;
  let x = middle - wide / 2;
  box(ctx, "rgba(30,14,26,.78)", x, y - 27, wide, 54, 16);
  x += 14;
  for (const { name, wide: cap } of caps) {
    box(ctx, "#b9a3ab", x, y - 15, cap, 34, 8);
    box(ctx, "#fff6f1", x, y - 17, cap, 32, 8);
    ctx.fillStyle = "#2b1a22";
    ctx.textAlign = "center";
    ctx.fillText(name, x + cap / 2, y);
    x += cap + 6;
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x + 6, y);
}

/** Shows where the left thumb steers. */
export function drawStick(ctx: Ctx, { from, to }: NonNullable<Steering["stick"]>) {
  const away = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const far = Math.min(away, STICK) / away;
  ctx.globalAlpha = 0.25;
  disc(ctx, "#ffffff", from.x, from.y, 50);
  ctx.globalAlpha = 0.7;
  disc(ctx, "#ffffff", from.x + (to.x - from.x) * far, from.y + (to.y - from.y) * far, 22);
  ctx.globalAlpha = 1;
}

/** A sewing button, 11 in radius. */
export function drawButton(ctx: Ctx, color: string, turn: number) {
  ctx.rotate(turn);
  disc(ctx, "rgba(0,0,0,.25)", 0, 2, 11);
  disc(ctx, color, 0, 0, 11);
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.stroke();
  for (const x of [-2.6, 2.6]) {
    for (const y of [-2.6, 2.6]) disc(ctx, INK, x, y, 1.4);
  }
}

/** A ball of yarn. */
export function drawYarn(ctx: Ctx, color: string, spin: number, radius: number) {
  ctx.save();
  ctx.scale(radius / 15, radius / 15);
  disc(ctx, color, 0, 0, 15);
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(spin);
  ctx.lineWidth = 1.6;
  for (const [turn, stroke] of [
    [0, "rgba(0,0,0,.24)"],
    [1.1, "rgba(255,255,255,.4)"],
    [2.2, "rgba(0,0,0,.2)"],
  ] as const) {
    ctx.save();
    ctx.rotate(turn);
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    for (const bend of [-13, -8, -3]) {
      ctx.moveTo(-16, bend + 5);
      ctx.quadraticCurveTo(0, bend - 8, 16, bend + 5);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** The sky and hills: dusk while the lamp is on, night when it is off. */
export function getSky() {
  const color = readPalette();
  const night = (step: number) => color(`--night-${step}`);
  return document.documentElement.dataset.theme === "dark"
    ? {
        sky: [night(1), night(3), night(6)],
        ridges: [night(5), night(4), night(3)],
        ground: night(1),
      }
    : {
        sky: [night(5), night(7), color("--warm")],
        ridges: [night(7), night(6), night(5)],
        ground: night(3),
      };
}

export type Sky = ReturnType<typeof getSky>;

/** Fills the canvas with the sky and hangs the moon in it. */
export function drawSky(
  ctx: Ctx,
  { sky }: Sky,
  width: number,
  height: number,
  moon: { x: number; y: number },
) {
  const fade = ctx.createLinearGradient(0, 0, 0, height * 0.84);
  fade.addColorStop(0, sky[0]);
  fade.addColorStop(0.55, sky[1]);
  fade.addColorStop(1, sky[2]);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.14;
  disc(ctx, MOON, moon.x, moon.y, 62);
  ctx.globalAlpha = 1;
  disc(ctx, MOON, moon.x, moon.y, 38);
}

const VALLEY_WIDTH = 1600;
const STAR_FIELD = 760;
const random = seededRandom(8);
const stars = Array.from({ length: 90 }, () => ({
  x: random() * VALLEY_WIDTH,
  y: random() * STAR_FIELD,
  r: 0.8 + random() * 1.3,
}));

// Path2D only exists in the browser, so the shapes are made on the first frame.
let valley: { ridges: Path2D[]; blocks: Path2D; windows: Path2D } | undefined;

function getValley() {
  if (valley) return valley;
  const city = cityPaths({ seed: 21, width: VALLEY_WIDTH, bottom: 260, roofs: [150, 205] });
  valley = {
    ridges: [
      new Path2D(ridgePath(VALLEY_WIDTH, 700, { seed: 11, base: 190, height: 170 })),
      new Path2D(ridgePath(VALLEY_WIDTH, 700, { seed: 29, base: 205, height: 90 })),
    ],
    blocks: new Path2D(city.blocks),
    windows: new Path2D(city.windows),
  };
  return valley;
}

/** Stars, mountains and rooftops that sink out of view as the player climbs. */
export function drawValley(
  ctx: Ctx,
  colors: Sky,
  width: number,
  height: number,
  climbed: number,
) {
  const shapes = getValley();
  const left = (width - VALLEY_WIDTH) / 2;
  const drift = (climbed * 0.1) % STAR_FIELD;
  ctx.globalAlpha = Math.min(0.9, 0.35 + climbed / 5000);
  for (const { x, y, r } of stars) {
    disc(ctx, MOON, left + x, ((y + drift) % STAR_FIELD) - 20, r);
  }
  ctx.globalAlpha = 1;
  shapes.ridges.forEach((ridge, i) => {
    const y = height - 330 + climbed * (0.08 + i * 0.06);
    if (y > height) return;
    ctx.save();
    ctx.translate(left, y);
    ctx.fillStyle = colors.ridges[i];
    ctx.fill(ridge);
    ctx.restore();
  });
  const y = height - 250 + climbed * 0.3;
  if (y > height) return;
  ctx.save();
  ctx.translate(left, y);
  ctx.fillStyle = colors.ridges[2];
  ctx.fill(shapes.blocks);
  ctx.fillRect(0, 259, VALLEY_WIDTH, 200);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = LAMP;
  ctx.fill(shapes.windows);
  ctx.restore();
}
