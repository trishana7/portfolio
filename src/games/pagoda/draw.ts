import { readPalette } from "@/lib/theme";

import { box, type Ctx, drawSky, drawValley, getSky, LAMP } from "../canvas";
import { BASE_WIDTH, FLOOR_HEIGHT, type Game, STEPS_HEIGHT } from "./engine";

const GOLD = "#f2c15f";
const ROOF = 19;

/** The colours of the tower, from the theme the visitor picked. */
export function getScenery() {
  const color = readPalette();
  return {
    ...getSky(),
    wall: color("--wood"),
    beam: color("--wood-edge"),
    roof: color("--paint"),
    trim: color("--cream"),
  };
}

type Scenery = ReturnType<typeof getScenery>;

/** One floor and its roof. 0,0 is the middle of its bottom edge. */
function drawFloor(ctx: Ctx, p: Scenery, width: number) {
  const half = width / 2;
  const wall = Math.max(half - 7, half * 0.7);
  const eaves = -FLOOR_HEIGHT + ROOF;
  box(ctx, p.wall, -wall, eaves, wall * 2, -eaves);
  box(ctx, p.beam, -wall, -4, wall * 2, 4);

  const count = Math.max(1, Math.floor((wall * 2 - 6) / 25));
  const size = Math.min(13, wall);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 25;
    box(ctx, p.beam, x - size / 2 - 2, eaves + 5, size + 4, 17, 1);
    box(ctx, LAMP, x - size / 2, eaves + 7, size, 13, 1);
    ctx.fillStyle = p.beam;
    ctx.fillRect(x - 0.75, eaves + 7, 1.5, 13);
  }

  // The corners of the roof curl up.
  ctx.fillStyle = p.roof;
  ctx.beginPath();
  ctx.moveTo(-half - 13, eaves - 5);
  ctx.quadraticCurveTo(-half, eaves + 3, -half + 14, eaves + 3);
  ctx.lineTo(half - 14, eaves + 3);
  ctx.quadraticCurveTo(half, eaves + 3, half + 13, eaves - 5);
  ctx.quadraticCurveTo(half - 2, eaves - 6, wall, -FLOOR_HEIGHT);
  ctx.lineTo(-wall, -FLOOR_HEIGHT);
  ctx.quadraticCurveTo(-half + 2, eaves - 6, -half - 13, eaves - 5);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#000000";
  ctx.fillRect(-wall, eaves + 3, wall * 2, 3);
  ctx.globalAlpha = 1;
  box(ctx, GOLD, -wall, -FLOOR_HEIGHT, wall * 2, 2.5, 1);
}

/** The gold point that finishes the tower. */
function drawFinial(ctx: Ctx) {
  box(ctx, GOLD, -13, -5, 26, 5, 2);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.bezierCurveTo(-13, -24, -5, -26, -3.5, -34);
  ctx.lineTo(0, -58);
  ctx.lineTo(3.5, -34);
  ctx.bezierCurveTo(5, -26, 13, -24, 10, -5);
  ctx.closePath();
  ctx.fill();
}

function drawSteps(ctx: Ctx, p: Scenery, width: number) {
  const tiers = 5;
  const tall = STEPS_HEIGHT / tiers;
  ctx.fillStyle = p.ground;
  ctx.fillRect(-width / 2, -10, width, 400);
  for (let i = 0; i < tiers; i++) {
    const half = BASE_WIDTH / 2 + 20 + (tiers - 1 - i) * 20;
    const y = -(i + 1) * tall;
    box(ctx, p.beam, -half, y, half * 2, tall + 1);
    box(ctx, p.wall, -half - 3, y, half * 2 + 6, 6, 1);
  }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = p.trim;
  for (let y = -STEPS_HEIGHT; y < 0; y += 8) ctx.fillRect(-17, y, 34, 5.5);
  ctx.globalAlpha = 1;
}

export function drawGame(ctx: Ctx, game: Game, p: Scenery, font: string) {
  const { width, height, floors, next, camera } = game;
  drawSky(ctx, p, width, height, { x: width * 0.82, y: 120 });
  drawValley(ctx, p, width, height, camera);

  ctx.save();
  // From here on, 0,0 is the ground in the middle of the tower.
  ctx.translate(width / 2, height + camera);
  const base = (level: number) => -STEPS_HEIGHT - level * FLOOR_HEIGHT;
  if (camera < STEPS_HEIGHT + 20) drawSteps(ctx, p, width);

  floors.forEach((floor, level) => {
    if (base(level) - 80 > -camera) return;
    // The newest floor drops the last few steps into place.
    const above = level === floors.length - 1 ? Math.max(0, 1 - game.placed / 0.09) : 0;
    ctx.save();
    ctx.translate(floor.x, base(level) - above * 14);
    drawFloor(ctx, p, floor.width);
    ctx.restore();
  });

  if (game.missed === undefined) {
    ctx.save();
    ctx.translate(next.x, base(floors.length) - 14);
    drawFloor(ctx, p, next.width);
    ctx.restore();
  } else if (floors.length > 0) {
    const last = floors[floors.length - 1];
    const size = Math.min(1, Math.max(0, (game.missed - 0.35) / 0.35));
    ctx.save();
    ctx.translate(last.x, base(floors.length));
    ctx.scale(size, size);
    drawFinial(ctx);
    ctx.restore();
  }

  for (const { x, width: size, level, side, age } of game.pieces) {
    ctx.save();
    ctx.translate(x + side * 70 * age, base(level) + 560 * age * age);
    ctx.rotate(side * 1.3 * age);
    drawFloor(ctx, p, size);
    ctx.restore();
  }

  if (game.message) {
    const { text, age } = game.message;
    ctx.globalAlpha = Math.min(1, (1.2 - age) * 2.5);
    ctx.font = `600 20px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, 0, base(floors.length) - 92 - age * 22);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
