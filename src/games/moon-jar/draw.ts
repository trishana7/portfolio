import { readPalette } from "@/lib/theme";

import { box, type Ctx, disc, drawButton, drawSky, drawValley, drawYarn, getSky, INK, LAMP, MOON as MOONLIGHT } from "../canvas";
import { DEPTH, type Game, HAND, JAR, landing, RADII } from "./engine";

const CHINA = "#fff6e8";

export function getScenery() {
  const color = readPalette();
  return {
    ...getSky(),
    table: color("--wood-edge"),
    tableFront: color("--wood"),
    inside: color("--night-2"),
    bead: color("--paint"),
    button: color("--soft"),
    yarn: color("--knit"),
    label: color("--bold"),
  };
}

type Scenery = ReturnType<typeof getScenery>;

/** The table under the jar, which also shows every kind from small to large. */
const TABLE = 60;

function ring(ctx: Ctx, color: string, r: number, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
}

/** Every kind is drawn 50 in radius and scaled to its size. */
const kinds: ((ctx: Ctx, p: Scenery) => void)[] = [
  function bead(ctx, p) {
    disc(ctx, p.bead, 0, 0, 50);
    disc(ctx, "rgba(0,0,0,.3)", 6, 6, 14);
    disc(ctx, "rgba(255,255,255,.55)", -20, -20, 10);
  },
  function button(ctx, p) {
    ctx.scale(50 / 11, 50 / 11);
    drawButton(ctx, p.button, 0);
  },
  function flower(ctx) {
    for (let i = 0; i < 9; i++) {
      ctx.save();
      ctx.rotate((i / 9) * Math.PI * 2);
      ctx.fillStyle = i % 2 ? "#fffaf0" : "#f7e9da";
      ctx.beginPath();
      ctx.ellipse(0, -31, 14, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    disc(ctx, "#e9a93c", 0, 0, 17);
    disc(ctx, LAMP, -3, -3, 11);
  },
  function biscuit(ctx) {
    disc(ctx, "#c98d4e", 0, 0, 50);
    disc(ctx, "#e2ae6e", 0, -1, 45);
    for (const [x, y, r] of [[-20, -18, 8], [12, -26, 6], [25, 2, 8], [-4, 4, 7], [-26, 14, 6], [8, 27, 8], [-12, 32, 4]]) {
      disc(ctx, "#6b3d2a", x, y, r);
    }
  },
  function orange(ctx) {
    disc(ctx, "#e07a2c", 0, 0, 50);
    disc(ctx, "#ffe6bf", 0, 0, 44);
    ctx.fillStyle = "#f59a42";
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(-12.5, -33);
      ctx.quadraticCurveTo(0, -45, 12.5, -33);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  },
  function yarn(ctx, p) {
    drawYarn(ctx, p.yarn, 0, 50);
  },
  function coffee(ctx) {
    disc(ctx, "#e6d3bd", 0, 0, 50);
    disc(ctx, CHINA, 0, 0, 47);
    ring(ctx, "rgba(75,43,51,.16)", 38, 2);
    box(ctx, "#e6d3bd", 26, -6, 20, 12, 6);
    disc(ctx, "#e6d3bd", 0, 1, 33);
    disc(ctx, "#ffffff", 0, 0, 32);
    disc(ctx, "#8a5436", 0, 0, 27);
    ctx.fillStyle = "#f6e0c0";
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.bezierCurveTo(-26, -1, -13, -18, 0, -7);
    ctx.bezierCurveTo(13, -18, 26, -1, 0, 17);
    ctx.fill();
  },
  function record(ctx, p) {
    disc(ctx, "#3b3345", 0, 0, 50);
    ring(ctx, "rgba(255,255,255,.34)", 49, 1.4);
    for (const r of [43, 37, 31, 25]) ring(ctx, "rgba(255,255,255,.1)", r, 1.2);
    ctx.fillStyle = "rgba(255,255,255,.13)";
    for (const turn of [0.5, 0.5 + Math.PI]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 47, turn, turn + 0.5);
      ctx.fill();
    }
    disc(ctx, p.label, 0, 0, 18);
    box(ctx, "rgba(75,43,51,.55)", -9, -11, 18, 2.6, 1.3);
    box(ctx, "rgba(75,43,51,.4)", -6, 9, 12, 2, 1);
    disc(ctx, CHINA, 0, 0, 3);
  },
  function moon(ctx) {
    disc(ctx, MOONLIGHT, 0, 0, 50);
    for (const [x, y, r] of [[-18, -16, 11], [17, -24, 6], [22, 10, 9], [-8, 18, 8], [-30, 12, 4], [8, 35, 5], [2, -4, 4]]) {
      disc(ctx, "#ecd5a6", x, y, r);
      disc(ctx, "#f4e1b8", x + r * 0.14, y + r * 0.14, r * 0.8);
    }
  },
];

function drawThing(ctx: Ctx, p: Scenery, kind: number, x: number, y: number, r: number, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === kinds.length - 1) {
    ctx.globalAlpha *= 0.16;
    disc(ctx, MOONLIGHT, 0, 0, r * 1.14);
    ctx.globalAlpha /= 0.16;
  }
  ctx.rotate(turn);
  ctx.scale(r / 50, r / 50);
  kinds[kind](ctx, p);
  ctx.restore();
}

function drawJar(ctx: Ctx, p: Scenery, warning: number, time: number) {
  ctx.globalAlpha = 0.62;
  box(ctx, p.inside, -8, 0, JAR + 16, DEPTH + 8, [6, 6, 26, 26]);
  ctx.globalAlpha = 1;
  // How full the jar may get.
  if (warning > 0) {
    ctx.globalAlpha = warning * (0.65 + Math.sin(time * 7) * 0.25);
    ctx.strokeStyle = LAMP;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(JAR, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}

/** The glass goes in front of everything that is inside it. */
function drawGlass(ctx: Ctx) {
  ctx.strokeStyle = "rgba(255,255,255,.6)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-6, DEPTH - 14);
  ctx.quadraticCurveTo(-6, DEPTH + 5, 14, DEPTH + 5);
  ctx.lineTo(JAR - 14, DEPTH + 5);
  ctx.quadraticCurveTo(JAR + 6, DEPTH + 5, JAR + 6, DEPTH - 14);
  ctx.lineTo(JAR + 6, 0);
  ctx.stroke();
  for (const x of [-16, JAR + 2]) box(ctx, "rgba(255,255,255,.85)", x, -6, 14, 11, 5);
  box(ctx, "rgba(255,255,255,.16)", 8, 26, 9, DEPTH * 0.55, 5);
  box(ctx, "rgba(255,255,255,.12)", 8, 40 + DEPTH * 0.55, 9, 26, 5);
}

export function drawGame(ctx: Ctx, game: Game, p: Scenery, font: string) {
  const { width, height, things, aim, hand, time } = game;
  const left = (width - JAR) / 2;
  const rim = height - TABLE - DEPTH;

  // There is no moon in the sky until the player has made one.
  const rise = 1 - (1 - Math.min((game.moonAge ?? 0) / 3, 1)) ** 3;
  const side = left + JAR + Math.max(40, (width - left - JAR) * 0.58);
  drawSky(ctx, p, width, height, { x: side, y: game.moonAge === undefined ? -200 : height - 160 - rise * (height - 310) });
  drawValley(ctx, p, width, height, 0);
  box(ctx, p.tableFront, 0, height - TABLE + 5, width, TABLE);
  box(ctx, p.table, 0, height - TABLE + 5, width, 9);
  ctx.globalAlpha = 0.35;
  box(ctx, "#ffffff", 0, height - TABLE + 5, width, 2);
  ctx.globalAlpha = 1;

  // Every kind from small to large. The ones still to be made are faint.
  const gap = Math.min(36, JAR / RADII.length);
  RADII.forEach((_, kind) => {
    ctx.globalAlpha = kind <= game.largest ? 1 : 0.32;
    drawThing(ctx, p, kind, width / 2 + (kind - (RADII.length - 1) / 2) * gap, height - 23, 12.5);
  });
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(left, rim);
  const top = Math.min(DEPTH, ...things.filter(({ age }) => age > 0.8).map(({ y, r }) => y - r));
  drawJar(ctx, p, Math.max(0, Math.min(1, (110 - top) / 60)), time);

  if (game.full === undefined && !game.reload) {
    const r = RADII[hand];
    const end = landing(game, aim, r);
    ctx.strokeStyle = "rgba(255,255,255,.4)";
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 9]);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(aim, HAND + r + 8);
    ctx.lineTo(aim, Math.max(HAND + r + 8, end));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const { kind, x, y, r, turn, out } of things) {
    // Whatever sticks out of the jar trembles.
    const shake = out > 0.25 ? Math.sin(time * 45) * 1.6 : 0;
    drawThing(ctx, p, kind, x + shake, y, r, turn);
  }
  for (const { x, y, r, age } of game.bursts) {
    const t = age / 0.5;
    ctx.globalAlpha = (1 - t) * 0.8;
    ctx.save();
    ctx.translate(x, y);
    ring(ctx, LAMP, r * (0.9 + t * 0.55), 5 * (1 - t) + 1);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.3;
      disc(ctx, LAMP, Math.cos(angle) * r * (1 + t * 0.9), Math.sin(angle) * r * (1 + t * 0.9), 3.4 * (1 - t));
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  drawGlass(ctx);
  if (game.full === undefined) {
    // The next thing grows into the hand.
    const ready = 1 - game.reload / 0.42;
    if (ready > 0) drawThing(ctx, p, hand, aim, HAND, RADII[hand] * ready ** 0.5);
  }
  ctx.restore();

  const x = Math.min(left + JAR + 62, width - 38);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `600 14px ${font}`;
  ctx.fillText("Next", x, 28);
  drawThing(ctx, p, game.next, x, 56, 12 + game.next * 2.5);

  if (game.message) {
    const { text, age } = game.message;
    ctx.globalAlpha = Math.min(1, (2 - age) * 2, age * 6);
    ctx.font = `600 22px ${font}`;
    const half = ctx.measureText(text).width / 2 + 18;
    box(ctx, INK, width / 2 - half, rim + 30, half * 2, 42, 21);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, width / 2, rim + 58);
    ctx.globalAlpha = 1;
  }
}
