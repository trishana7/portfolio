import { ridgePath } from "@/lib/landscape";
import { mothWing } from "@/lib/moth";
import { readPalette } from "@/lib/theme";

import { type Ctx, disc, drawSky, getSky } from "../canvas";
import { type Game, GROUND, type Item, WORLD_HEIGHT } from "./engine";

const INK = "#2e2038";
const TERRACOTTA = "#d9764f";
const LIGHTS = ["#ffd68a", "#f0a3bd", "#c9a7dc", "#a9cfae", "#f3a683"];

/** The colours of the garden, from the theme the visitor picked. */
export function getScenery() {
  const color = readPalette();
  const lampOff = document.documentElement.dataset.theme === "dark";
  const night = (step: number) => color(`--night-${step}`);
  return {
    ...getSky(),
    bat: lampOff ? color("--soft") : night(2),
    cloud: lampOff ? night(7) : night(4),
    rain: color("--soft"),
  };
}

type Scenery = ReturnType<typeof getScenery>;

const RANGE_WIDTH = 1100;
const GARDEN_WIDTH = 860;
const ranges = [
  { seed: 11, base: 372, height: 190, pace: 0.05 },
  { seed: 29, base: 388, height: 120, pace: 0.12 },
  { seed: 5, base: 408, height: 80, pace: 0.26 },
];
// One unit wider than its strip, so that neighbours overlap without a seam.
const hedge = ridgePath(GARDEN_WIDTH + 1, WORLD_HEIGHT, {
  seed: 19,
  base: 446,
  height: 30,
  rough: 0.75,
});
// Tall flowers along the hedge, as x, top of the stem and colour.
const flowers: [number, number, string][] = [
  [48, 418, "#d9764f"], [70, 428, "#f0a3bd"], [176, 414, "#c9a7dc"],
  [262, 426, "#fff0dc"], [284, 416, "#d9764f"], [396, 422, "#f0a3bd"],
  [488, 415, "#fff0dc"], [512, 428, "#c9a7dc"], [604, 420, "#d9764f"],
  [700, 416, "#f0a3bd"], [724, 427, "#fff0dc"], [806, 419, "#c9a7dc"],
];

// Path2D only exists in the browser, so the shapes are made on the first frame.
let shapes:
  | { ranges: Path2D[]; hedge: Path2D; fore: Path2D; edge: Path2D; hind: Path2D }
  | undefined;

function getShapes() {
  shapes ??= {
    ranges: ranges.map((range) => new Path2D(ridgePath(RANGE_WIDTH + 1, WORLD_HEIGHT, range))),
    hedge: new Path2D(hedge),
    fore: new Path2D(mothWing.fore),
    edge: new Path2D(mothWing.edge),
    hind: new Path2D(mothWing.hind),
  };
  return shapes;
}

function shape(ctx: Ctx, color: string, points: number[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

/** Draws a strip again and again so that it covers the whole width. */
function repeat(ctx: Ctx, width: number, size: number, offset: number, tile: () => void) {
  for (let x = -(offset % size); x < width; x += size) {
    ctx.save();
    ctx.translate(x, 0);
    tile();
    ctx.restore();
  }
}

function blossom(ctx: Ctx, color: string, size: number, petals: number) {
  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * Math.PI * 2 - Math.PI / 2;
    disc(ctx, color, Math.cos(angle) * size, Math.sin(angle) * size, size * 0.72);
  }
  disc(ctx, "#ffd68a", 0, 0, size * 0.6);
}

function drawScenery(ctx: Ctx, game: Game, p: Scenery) {
  const { width, distance } = game;
  const outlines = getShapes();
  drawSky(ctx, p, width, WORLD_HEIGHT, { x: width * 0.8, y: 120 });

  outlines.ranges.forEach((outline, i) => {
    repeat(ctx, width, RANGE_WIDTH, distance * ranges[i].pace, () => {
      ctx.fillStyle = p.ridges[i];
      ctx.fill(outline);
    });
  });
  repeat(ctx, width, GARDEN_WIDTH, distance, () => {
    ctx.fillStyle = p.ground;
    ctx.fill(outlines.hedge);
    ctx.strokeStyle = p.ground;
    ctx.lineWidth = 2.5;
    for (const [x, y, color] of flowers) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 5, y + 20, x, WORLD_HEIGHT);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      blossom(ctx, color, 5, 5);
      ctx.restore();
    }
  });
}

function drawMoth(ctx: Ctx, game: Game) {
  const { moth, tail } = game;
  const { fore, edge, hind } = getShapes();

  // A string of lights, with one bulb lit for each skill caught so far.
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255,240,220,.75)";
  ctx.beginPath();
  for (const { x, y } of tail) ctx.lineTo(x, y);
  ctx.stroke();
  game.caught.forEach((name, i) => {
    const { x, y } = tail[i + 3];
    const color = LIGHTS[i % LIGHTS.length];
    ctx.globalAlpha = 0.28;
    disc(ctx, color, x, y + 3, 10);
    ctx.globalAlpha = 1;
    disc(ctx, color, x, y + 3, 4.5);
  });

  // Blink while the moth is safe after a hit.
  const blinking = game.safeFor > 0 && game.time > 1.5 && !game.over;
  if (blinking && Math.floor(game.time * 12) % 2) return;

  ctx.save();
  ctx.translate(moth.x, moth.y);
  ctx.globalAlpha = 0.13;
  disc(ctx, "#fff0cf", 0, 0, 46);
  ctx.globalAlpha = 1;
  // The outlines point up, so turn them to face the way the moth is flying.
  ctx.rotate(Math.PI / 2 - 0.25 + moth.vy * 0.0013);
  ctx.scale(0.62, 0.62);
  const flap = 0.7 + Math.sin(game.time * (moth.vy < 0 ? 26 : 13)) * 0.3;
  for (const side of [1, -1]) {
    ctx.save();
    ctx.scale(side * flap, 1);
    ctx.fillStyle = "#a9cfae";
    ctx.fill(hind);
    ctx.fillStyle = "#c9e6c6";
    ctx.fill(fore);
    ctx.strokeStyle = "#a4577a";
    ctx.lineWidth = 3.5;
    ctx.stroke(edge);
    disc(ctx, TERRACOTTA, 30, -19, 4.5);
    disc(ctx, TERRACOTTA, 19, 18, 3.5);
    ctx.restore();
  }
  ctx.fillStyle = "#fff4e3";
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.5, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawItem(ctx: Ctx, item: Item, time: number, font: string, p: Scenery) {
  ctx.save();
  ctx.translate(item.x, item.y);
  switch (item.kind) {
    case "firefly": {
      const glow = 0.75 + Math.sin(time * 5 + item.x * 0.03) * 0.25;
      ctx.globalAlpha = 0.22 * glow;
      disc(ctx, "#ffe39a", 0, 0, 15);
      ctx.globalAlpha = 0.4 * glow;
      disc(ctx, "#ffe39a", 0, 0, 9);
      ctx.globalAlpha = 1;
      disc(ctx, "#fff3c8", 0, 0, 4.5);
      break;
    }
    case "skill": {
      ctx.font = `600 15px ${font}`;
      const half = ctx.measureText(item.name).width / 2 + 14;
      ctx.fillStyle = "#fff8ef";
      ctx.beginPath();
      ctx.roundRect(-half, -16, half * 2, 32, 10);
      ctx.fill();
      ctx.strokeStyle = LIGHTS[(item.color - 1) % LIGHTS.length];
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.name, 0, 1);
      break;
    }
    case "bloom": {
      ctx.globalAlpha = 0.2;
      disc(ctx, "#ffffff", 0, 0, 27);
      ctx.globalAlpha = 1;
      ctx.rotate(Math.sin(time * 2) * 0.2);
      blossom(ctx, "#ffffff", 10.5, 5);
      break;
    }
    case "bat": {
      const beat = Math.sin(time * 11 + item.phase) * 9;
      ctx.fillStyle = p.bat;
      for (const side of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(side * 12, -14 - beat, side * 30, -8 - beat);
        ctx.quadraticCurveTo(side * 25, 0 - beat * 0.4, side * 25, 8 - beat * 0.6);
        ctx.quadraticCurveTo(side * 18, 1, side * 14, 8);
        ctx.quadraticCurveTo(side * 8, 2, 0, 9);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      shape(ctx, p.bat, [-6, -6, -6, -16, -1, -9]);
      shape(ctx, p.bat, [6, -6, 6, -16, 1, -9]);
      break;
    }
    case "rain": {
      ctx.strokeStyle = p.rain;
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const x of [-24, -8, 8, 24]) {
        const fall = (time * 60 + x * 3 + 90) % 18;
        ctx.moveTo(x, 24 + fall);
        ctx.lineTo(x - 3, 33 + fall);
      }
      ctx.stroke();
      ctx.fillStyle = p.cloud;
      ctx.beginPath();
      ctx.moveTo(-40, 20);
      ctx.bezierCurveTo(-54, 2, -34, -10, -24, -6);
      ctx.bezierCurveTo(-18, -30, 14, -32, 20, -10);
      ctx.bezierCurveTo(38, -16, 52, 4, 40, 20);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

export function drawGame(ctx: Ctx, game: Game, p: Scenery, font: string) {
  drawScenery(ctx, game, p);
  for (const item of game.items) drawItem(ctx, item, game.time, font, p);
  drawMoth(ctx, game);

  ctx.font = `600 17px ${font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  for (const { x, y, text, age } of game.popups) {
    ctx.globalAlpha = Math.min(1, (1.5 - age) * 2);
    const left = Math.max(8, Math.min(x, game.width - ctx.measureText(text).width - 8));
    ctx.fillText(text, left, Math.min(y, GROUND));
  }
  ctx.globalAlpha = 1;
}
