// Everything flat in Last One Standing: the maps, the names and the numbers.
// The island itself is 3D and comes from scene.ts.
import { box, type Ctx, disc, drawLabel, LAMP } from "../canvas";
import { bigMap, type Game, HEAL, HEALTH, lifePercent, rivalsLeft, smallMap, you } from "./engine";
import { canSee, MAP, places, type Point } from "./map";
import type { Scene } from "./scene";
import { DANGER, getPicture, getScenery, type Scenery } from "./scenery";
import { aimOf, type Eye, eyeOf, isHidden, TALL, toScreen } from "./view";

const NAME_SIGHT = 760;

let scene: Scene | undefined;
let loading: Promise<void> | undefined;
let failed = false;

/** Gets the 3D library and builds the island. It is kept for the next game. */
export function loadIsland() {
  loading ??= (async () => {
    try {
      const { createScene } = await import("./scene");
      const made = await createScene();
      await made.warmUp(getScenery());
      scene = made;
    } catch {
      failed = true;
    }
  })();
  return loading;
}

export function islandReady() {
  return scene !== undefined;
}

/** Darkens everything outside the circle. */
function drawStorm(ctx: Ctx, p: Scenery, { zone }: Game) {
  ctx.fillStyle = p.storm;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.rect(0, 0, MAP, MAP);
  ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
  ctx.fill("evenodd");
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawMap(
  ctx: Ctx,
  p: Scenery,
  game: Game,
  { x, y, size }: { x: number; y: number; size: number },
  font?: string,
) {
  ctx.save();
  box(ctx, "rgba(255,255,255,.9)", x - 3, y - 3, size + 6, size + 6, 12);
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 10);
  ctx.clip();
  ctx.translate(x, y);
  ctx.drawImage(getPicture(p, size), 0, 0, size, size);
  const scale = size / MAP;
  ctx.scale(scale, scale);

  if (game.landed) {
    drawStorm(ctx, p, game);
    const { next } = game.zone;
    ctx.strokeStyle = LAMP;
    ctx.lineWidth = 2.5 / scale;
    ctx.setLineDash([8 / scale, 5 / scale]);
    ctx.beginPath();
    ctx.arc(next.x, next.y, next.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // A rival shows up on the map for a moment after shooting.
    for (const rival of game.fighters) {
      if (rival.id > 0 && !rival.out && rival.shot < 1) disc(ctx, DANGER, rival.x, rival.y, 4 / scale);
    }
    const me = you(game);
    // An arrow that points where you look.
    ctx.translate(me.x, me.y);
    ctx.rotate(me.face);
    ctx.scale(1 / scale, 1 / scale);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, 6.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  if (!font) return;
  ctx.font = `600 ${size > 420 ? 17 : 14}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const place of places) drawLabel(ctx, place.name, x + place.x * scale, y + (place.y - 150) * scale);
}

function drawLanding(ctx: Ctx, p: Scenery, game: Game, font: string) {
  const { width, height, mark } = game;
  const map = bigMap(width, height);
  ctx.fillStyle = p.sea;
  ctx.fillRect(0, 0, width, height);
  drawMap(ctx, p, game, map, font);
  ctx.font = `600 20px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  drawLabel(ctx, failed ? "This game needs 3D, which is off here" : "Pick a place to land", width / 2, map.y - 20);

  const x = map.x + (mark.x / MAP) * map.size;
  const y = map.y + (mark.y / MAP) * map.size;
  ctx.fillStyle = DANGER;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - 7, y - 13, x - 14, y - 17, x - 14, y - 26);
  ctx.arc(x, y - 26, 14, Math.PI, 0);
  ctx.bezierCurveTo(x + 14, y - 17, x + 7, y - 13, x, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  disc(ctx, "#ffffff", x, y - 26, 5);
}

/** Names and health of the rivals you can see. */
function drawNames(ctx: Ctx, game: Game, eye: Eye, font: string) {
  const { width, height, fighters } = game;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (const rival of fighters) {
    if (rival.id === 0 || rival.out) continue;
    if (Math.hypot(rival.x - eye.x, rival.y - eye.y) > NAME_SIGHT) continue;
    // A bush hides them as well as it hides you.
    if (isHidden(rival) || !canSee(eye, rival)) continue;
    const at = toScreen(eye, { x: rival.x, y: rival.y, z: TALL + 9 }, width, height);
    if (!at || at.x < -60 || at.x > width + 60) continue;
    const size = Math.max(12, Math.min(17, at.size * 7));
    ctx.font = `600 ${size}px ${font}`;
    drawLabel(ctx, `${rival.name} ${lifePercent(rival)}%`, at.x, at.y - 9);
    box(ctx, "rgba(30,14,26,.7)", at.x - 23, at.y - 4, 46, 7, 3.5);
    box(ctx, DANGER, at.x - 21.5, at.y - 2.5, 43 * Math.max(0.04, rival.health / HEALTH), 4, 2);
  }
}

function drawAim(ctx: Ctx, game: Game, eye: Eye) {
  const x = game.width / 2;
  const y = game.height / 2;
  const { rival } = aimOf(game, eye);
  const open = 7 + Math.max(0, 0.16 - you(game).shot) * 50;
  for (const [color, line] of [["rgba(0,0,0,.5)", 5], [rival === undefined ? "#ffffff" : "#ff8d7f", 2.5]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(x + dx * open, y + dy * open);
      ctx.lineTo(x + dx * (open + 9), y + dy * (open + 9));
    }
    ctx.stroke();
  }
  disc(ctx, "#ffffff", x, y, 1.8);
  if (game.struck > 0.18) return;
  // A cross when you hit someone.
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    ctx.moveTo(x + dx * 9, y + dy * 9);
    ctx.lineTo(x + dx * 17, y + dy * 17);
  }
  ctx.stroke();
}

function drawHud(ctx: Ctx, p: Scenery, game: Game, font: string) {
  const { width, height, zone, feed, here } = game;
  const me = you(game);
  if (me.hurt < 0.25 && !me.out) {
    ctx.globalAlpha = (0.25 - me.hurt) * 2.4;
    ctx.strokeStyle = DANGER;
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
  if (Math.hypot(me.x - zone.x, me.y - zone.y) > zone.r) {
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = p.stormWall;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
  // Small arcs point at shots from rivals nearby.
  ctx.strokeStyle = DANGER;
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  for (const rival of game.fighters) {
    if (rival.id === 0 || rival.out || rival.shot > 0.6) continue;
    const away = Math.hypot(rival.x - me.x, rival.y - me.y);
    if (away > 640) continue;
    // Straight up is in front of you.
    const angle = Math.atan2(rival.y - me.y, rival.x - me.x) - me.face - Math.PI / 2;
    ctx.globalAlpha = 1 - rival.shot / 0.6;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 74, angle - 0.2, angle + 0.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawMap(ctx, p, game, smallMap(width));

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `600 15px ${font}`;
  feed.forEach(({ text, age }, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, (4.5 - age) * 2));
    drawLabel(ctx, text, 24, 118 + i * 23);
  });
  ctx.globalAlpha = 1;

  // Your life, with the gun and the storm above it.
  const wide = Math.min(300, width - 60);
  const left = (width - wide) / 2;
  const share = Math.max(0, me.health / HEALTH);
  box(ctx, "rgba(30,14,26,.72)", left - 4, height - 46, wide + 8, 32, 16);
  if (share > 0) {
    box(ctx, share < 0.35 ? DANGER : "#6fa56b", left, height - 42, Math.max(24, wide * share), 24, 12);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 18px ${font}`;
  drawLabel(ctx, "Life", width / 2, height - 29);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 15px ${font}`;
  const gun = me.gun[0].toUpperCase() + me.gun.slice(1);
  drawLabel(ctx, me.gun === "pistol" ? gun : `${gun}, ${me.rounds} rounds`, left, height - 56);
  ctx.textAlign = "right";
  const outside = Math.hypot(me.x - zone.x, me.y - zone.y) > zone.r;
  const seconds = Math.max(0, Math.ceil(zone.timer));
  const storm = zone.stage > 4 ? "Last circle" : zone.moving ? "Storm closing in" : `Storm in ${seconds} s`;
  drawLabel(ctx, outside ? "Get into the circle" : storm, left + wide, height - 56);

  if (here && here.age < 2.2 && !game.mapOpen) {
    ctx.globalAlpha = Math.min(1, (2.2 - here.age) * 2, here.age * 4);
    ctx.textAlign = "center";
    ctx.font = `600 24px ${font}`;
    drawLabel(ctx, here.place.name, width / 2, Math.max(256, height * 0.24));
    ctx.globalAlpha = 1;
  }
}

function drawStick(ctx: Ctx, { from: stick, to: thumb }: NonNullable<Game["stick"]>) {
  const away = Math.hypot(thumb.x - stick.x, thumb.y - stick.y) || 1;
  const far = Math.min(away, 44) / away;
  ctx.globalAlpha = 0.25;
  disc(ctx, "#ffffff", stick.x, stick.y, 50);
  ctx.globalAlpha = 0.7;
  disc(ctx, "#ffffff", stick.x + (thumb.x - stick.x) * far, stick.y + (thumb.y - stick.y) * far, 22);
  ctx.globalAlpha = 1;
}

const lessons = [
  { keys: ["W", "A", "S", "D"], text: "to walk", done: ({ tried }: Game) => tried.walk > 130 },
  { keys: ["Mouse", "\u2190", "\u2192"], text: "to look around", done: ({ tried }: Game) => tried.look > 1 },
  { keys: ["Space"], text: "to aim and shoot, or click", done: ({ tried }: Game) => tried.shoot > 2 },
];
// Once you have done something, its hint does not come back.
let learned = 0;

/** One thing to try at a time, until you have done it. */
function drawLesson(ctx: Ctx, game: Game, font: string) {
  while (learned < lessons.length && lessons[learned].done(game)) learned += 1;
  const lesson = lessons[learned];
  if (!lesson || game.touch) return;
  const { keys, text } = lesson;
  ctx.font = `600 19px ${font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const caps = keys.map((name) => ({ name, wide: Math.max(34, ctx.measureText(name).width + 20) }));
  const words = ctx.measureText(text).width;
  const wide = caps.reduce((sum, cap) => sum + cap.wide + 6, 0) + words + 38;
  let x = (game.width - wide) / 2;
  const y = game.height - 118;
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

const uses = { rifle: "Rifle, for far away", shotgun: "Shotgun, for up close", health: `Life, +${HEAL}%` };

/** Says what the nearest thing on the ground is for. */
function drawUses(ctx: Ctx, game: Game, eye: Eye, font: string) {
  const me = you(game);
  const away = ({ x, y }: Point) => Math.hypot(x - me.x, y - me.y);
  const [near] = game.loot.filter((item) => away(item) < 180).sort((a, b) => away(a) - away(b));
  if (!near || game.aimed || !canSee(me, near)) return;
  ctx.font = `600 16px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const at = toScreen(eye, { ...near, z: 52 }, game.width, game.height);
  if (at) drawLabel(ctx, uses[near.kind], at.x, at.y);
}

export function drawGame(ctx: Ctx, game: Game, p: Scenery, font: string, behind: HTMLElement | null) {
  if (!game.landed) {
    drawLanding(ctx, p, game, font);
    return;
  }
  const { width, height } = game;
  if (!scene) {
    ctx.fillStyle = p.sea;
    ctx.fillRect(0, 0, width, height);
    ctx.font = `600 24px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawLabel(ctx, failed ? "This game needs 3D, which is off here" : "On the way to the island", width / 2, height / 2);
    return;
  }
  const picture = scene.render(game, p, ctx.canvas.width, ctx.canvas.height);
  if (behind && picture.parentElement !== behind) behind.append(picture);
  ctx.clearRect(0, 0, width, height);
  const eye = eyeOf(game);
  if (!game.mapOpen) {
    drawUses(ctx, game, eye, font);
    drawNames(ctx, game, eye, font);
  }
  drawHud(ctx, p, game, font);
  if (game.mapOpen) drawMap(ctx, p, game, bigMap(width, height), font);
  else if (game.ended === undefined) drawAim(ctx, game, eye);
  if (game.stick) drawStick(ctx, game.stick);
  if (!game.mapOpen && game.ended === undefined) drawLesson(ctx, game, font);
  if (game.touch && game.time < 9) {
    ctx.font = `600 17px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawLabel(ctx, "Walk", width * 0.22, height * 0.72);
    drawLabel(ctx, "Look", width * 0.78, height * 0.72);
  }

  if (game.ended !== undefined) {
    ctx.font = `600 34px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawLabel(ctx, rivalsLeft(game) ? "Knocked out" : "Last one standing", width / 2, height * 0.3);
  }
}
