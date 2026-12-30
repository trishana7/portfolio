import { readPalette } from "@/lib/theme";

import { box, type Ctx, disc, drawButton, drawSky, drawValley, drawYarn, getSky, INK } from "../canvas";
import { BALL, COLUMN, DESK, type Game, type Shelf } from "./engine";

const FUR = "#e39a68";
const STRIPE = "#c26c3c";
const CREAM = "#fdeedb";

/** The colours of the bookcase, from the theme the visitor picked. */
export function getScenery() {
  const color = readPalette();
  return {
    ...getSky(),
    wood: color("--wood"),
    edge: color("--wood-edge"),
    back: color("--night-2"),
    yarn: color("--knit"),
    pages: color("--cream"),
    /** Books, cushions and buttons. */
    things: ["--paint", "--soft", "--bold", "--cloth", "--warm"].map(color),
  };
}

type Scenery = ReturnType<typeof getScenery>;

const POST = 16;

function drawBookcase(ctx: Ctx, game: Game, p: Scenery, left: number) {
  const { height } = game;
  // Dark at the back, so that the yarn and the shelves stand out.
  box(ctx, p.wood, left, 0, COLUMN, height);
  ctx.globalAlpha = 0.5;
  box(ctx, p.back, left, 0, COLUMN, height);
  // Boards at the back, with joints that show how fast you climb.
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = "#000000";
  for (let i = 1; i < 5; i++) ctx.fillRect(left + (COLUMN / 5) * i, 0, 2, height);
  for (let i = 0; i < 5; i++) {
    const joint = (game.camera + i * 137) % 640;
    for (let y = joint; y < height; y += 640) {
      ctx.fillRect(left + (COLUMN / 5) * i, y, COLUMN / 5, 2);
    }
  }
  const shade = ctx.createLinearGradient(left, 0, left + 34, 0);
  shade.addColorStop(0, "#000000");
  shade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shade;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(left, 0, 34, height);
  ctx.globalAlpha = 1;
  for (const x of [left - POST, left + COLUMN]) {
    box(ctx, p.edge, x, 0, POST, height);
    ctx.globalAlpha = 0.22;
    box(ctx, "#ffffff", x, 0, 3, height);
    ctx.globalAlpha = 1;
  }
}

function drawPlank(ctx: Ctx, p: Scenery, width: number) {
  ctx.globalAlpha = 0.25;
  box(ctx, "#000000", -width / 2 + 5, 12, width - 10, 7, 3);
  ctx.globalAlpha = 1;
  box(ctx, p.edge, -width / 2, 0, width, 13, 3);
  ctx.globalAlpha = 0.4;
  box(ctx, "#ffffff", -width / 2 + 2, 0, width - 4, 3, 1.5);
  ctx.globalAlpha = 1;
}

function drawShelf(ctx: Ctx, shelf: Shelf, p: Scenery, time: number) {
  const { kind, width, color, falling } = shelf;
  if (kind === "book") {
    if (falling !== undefined) ctx.rotate(falling * (color % 2 ? 2.4 : -2.4));
    else ctx.rotate(Math.sin(time * 3 + color) * 0.025);
    box(ctx, p.things[color], -width / 2, 0, width, 19, 4);
    box(ctx, p.pages, -width / 2 + 7, 4, width - 5, 11, 1);
    box(ctx, p.things[color], -width / 2, 0, 11, 19, 4);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = INK;
    ctx.fillRect(-width / 2 + 12, 7.5, width - 14, 1);
    ctx.fillRect(-width / 2 + 12, 11, width - 14, 1);
    ctx.globalAlpha = 1;
    return;
  }
  if (kind === "cushion") {
    ctx.save();
    ctx.translate(0, 12);
    drawPlank(ctx, p, width);
    ctx.restore();
    const half = Math.min(width / 2, 42);
    ctx.fillStyle = p.things[color];
    ctx.beginPath();
    ctx.moveTo(-half, 13);
    ctx.bezierCurveTo(-half - 8, 4, -half + 2, -3, -half + 14, -1);
    ctx.quadraticCurveTo(0, -5, half - 14, -1);
    ctx.bezierCurveTo(half - 2, -3, half + 8, 4, half, 13);
    ctx.closePath();
    ctx.fill();
    disc(ctx, p.pages, 0, 4, 3);
    return;
  }
  drawPlank(ctx, p, width);
  if (shelf.slide) {
    // Small arrows show which shelves move.
    ctx.strokeStyle = p.pages;
    ctx.lineWidth = 2;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(side * (width / 2 - 12), 4.5);
      ctx.lineTo(side * (width / 2 - 8.5), 7.5);
      ctx.lineTo(side * (width / 2 - 12), 10.5);
    }
    ctx.stroke();
  }
}

/** The cat comes up from below with the ball between its paws. */
function drawCat(ctx: Ctx, p: Scenery, spin: number) {
  ctx.fillStyle = FUR;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 48, -8);
    ctx.lineTo(side * 45, -62);
    ctx.lineTo(side * 10, -38);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 84, 64, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(0, 17, 25, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = STRIPE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (const x of [-13, 0, 13]) {
    ctx.moveTo(x, -42 + Math.abs(x) * 0.2);
    ctx.lineTo(x * 0.8, -27);
  }
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 34, -2);
    ctx.quadraticCurveTo(side * 25, -13, side * 16, -2);
  }
  ctx.moveTo(-8, 17);
  ctx.quadraticCurveTo(-4, 22, 0, 16);
  ctx.quadraticCurveTo(4, 22, 8, 17);
  ctx.stroke();
  ctx.fillStyle = "#cf737c";
  ctx.beginPath();
  ctx.ellipse(0, 10, 5.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(0, 52);
  drawYarn(ctx, p.yarn, spin, 22);
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.ellipse(side * 27, 58, 14, 17, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawGame(ctx: Ctx, game: Game, p: Scenery) {
  const { width, height, ball, camera, time } = game;
  const left = (width - COLUMN) / 2;
  const top = (y: number) => height - (y - camera);

  drawSky(ctx, p, width, height, { x: left + COLUMN + (width - left - COLUMN) * 0.5, y: 130 });
  drawValley(ctx, p, width, height, camera);
  drawBookcase(ctx, game, p, left);

  ctx.save();
  ctx.translate(left, 0);
  for (const shelf of game.shelves) {
    const y = top(shelf.y);
    if (y < -40) continue;
    ctx.save();
    if (shelf.y === DESK && shelf.width === COLUMN) {
      box(ctx, p.wood, -POST - 14, y, COLUMN + POST * 2 + 28, height - y + 200, 4);
      ctx.globalAlpha = 0.35;
      box(ctx, "#ffffff", -POST - 12, y, COLUMN + POST * 2 + 24, 4, 2);
      ctx.globalAlpha = 0.18;
      box(ctx, "#000000", -POST, y + 16, COLUMN + POST * 2, height - y + 200);
    } else {
      ctx.translate(shelf.x, y);
      drawShelf(ctx, shelf, p, time);
    }
    ctx.restore();
  }
  for (const button of game.buttons) {
    ctx.save();
    ctx.translate(button.x, top(button.y) + Math.sin(time * 2.4 + button.x) * 3);
    drawButton(ctx, p.things[button.color], time * 0.8 + button.x);
    ctx.restore();
  }

  if (game.dropped === undefined) {
    // The loose end of the yarn follows the ball.
    ctx.strokeStyle = p.yarn;
    ctx.lineWidth = 2.6;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(ball.x, top(ball.y));
    game.trail.forEach(({ x, y }, i) => {
      ctx.lineTo(x + Math.sin(time * 7 - i * 0.7) * i * 0.35, top(y) + i * 1.4);
    });
    ctx.stroke();
    const squash = Math.exp(-game.landed * 13) * 0.3;
    ctx.save();
    ctx.translate(ball.x, top(ball.y) + BALL);
    ctx.scale(1 + squash, 1 - squash);
    ctx.translate(0, -BALL);
    drawYarn(ctx, p.yarn, ball.spin, BALL);
    ctx.restore();
  } else {
    const rise = 1 - (1 - Math.min(game.dropped / 0.5, 1)) ** 3;
    ctx.save();
    ctx.translate(Math.max(66, Math.min(COLUMN - 66, ball.x)), height + 70 - rise * 165);
    ctx.rotate(Math.sin(game.dropped * 7) * 0.04);
    drawCat(ctx, p, Math.sin(game.dropped * 6) * 0.8);
    ctx.restore();
  }
  ctx.restore();
}
