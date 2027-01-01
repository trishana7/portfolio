// Everything flat in Who Was the Killer: names, signs over the doors, the small
// map and the hints. The house itself is 3D and comes from scene.ts.
import { box, type Ctx, disc, drawKeys, drawLabel, drawStick, LAMP } from "../canvas";
import { type Eye, toScreen } from "../eye";
import { cases } from "./cases";
import { COAT, type Colors, colorsOf, getColors } from "./colors";
import { eyeOf, type Game, hasNews, unsearched } from "./engine";
import { canSee, DEEP, HALL, HOUSE, roomAt, THICK } from "./house";
import { loadProgress } from "./progress";
import type { Scene } from "./scene";

let scene: Scene | undefined;
let loading: Promise<void> = Promise.resolve();
let failed = false;

/** Gets the 3D library and builds the house of the chapter that comes next. */
export function loadHouse() {
  loading = loading.then(async () => {
    if (failed) return;
    try {
      const { createScene } = await import("./scene");
      scene ??= await createScene();
      await scene.prepare(cases[loadProgress().chapter] ?? cases[0], getColors());
    } catch {
      failed = true;
    }
  });
  return loading;
}

export function houseReady(game: Game) {
  return scene?.has(game.case) ?? false;
}

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The name of each room over its door, while you are in the hall. */
function drawSigns(ctx: Ctx, game: Game, eye: Eye, font: string) {
  const { house, me, width, height } = game;
  if (roomAt(house, me).name !== "hall") return;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (const { name, turned, x, w } of house.rooms) {
    if (name === "hall") continue;
    const door = { x: x + w / 2, y: turned ? DEEP + THICK + HALL : DEEP + THICK };
    if (Math.hypot(door.x - me.x, door.y - me.y) > 430) continue;
    const at = toScreen(eye, { ...door, z: 106 }, width, height);
    if (!at) continue;
    ctx.font = `600 ${Math.max(13, Math.min(24, at.size * 8))}px ${font}`;
    // Not under the question at the top.
    drawLabel(ctx, capital(name), at.x, Math.max(at.y, 142));
  }
}

/** Names of the guests you can see, and a mark if they have something new to say. */
function drawNames(ctx: Ctx, game: Game, eye: Eye, font: string) {
  const { me, near, width, height } = game;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (const person of game.people) {
    const { guest } = person;
    if (Math.hypot(person.x - me.x, person.y - me.y) > 420 || !canSee(game.house, me, person)) continue;
    const at = toScreen(eye, { ...person, z: guest.wears === "a hat" ? 80 : 74 }, width, height);
    if (!at) continue;
    const chosen = near?.kind === "guest" && near.id === guest.id;
    ctx.font = `600 ${Math.max(14, Math.min(chosen ? 24 : 20, at.size * 6))}px ${font}`;
    drawLabel(ctx, guest.name, at.x, at.y);
    if (!hasNews(game, guest.id)) continue;
    const y = at.y - 38;
    box(ctx, LAMP, at.x - 15, y - 9, 30, 20, 10);
    ctx.beginPath();
    ctx.moveTo(at.x - 4, y + 10);
    ctx.lineTo(at.x + 5, y + 10);
    ctx.lineTo(at.x - 3, y + 17);
    ctx.fill();
    for (const dx of [-7, 0, 7]) disc(ctx, "#4b2b33", at.x + dx, y + 1, 2);
  }
}

function drawMap(ctx: Ctx, p: Colors, game: Game, font: string) {
  const { house, me, face, width, time } = game;
  const { walls } = colorsOf(p, game.case);
  const wide = Math.min(196, width * 0.3);
  const scale = wide / HOUSE.w;
  const x = width - wide - 26;
  const y = 104;
  const here = roomAt(house, me);
  box(ctx, "rgba(30,14,26,.74)", x - 8, y - 8, wide + 16, HOUSE.h * scale + 42, 12);
  const left = unsearched(game);
  for (const room of house.rooms) {
    ctx.globalAlpha = room === here ? 1 : 0.62;
    box(ctx, walls[room.name], x + room.x * scale, y + room.y * scale, room.w * scale, room.h * scale, 3);
    ctx.globalAlpha = 1;
    if (room === here) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (left.includes(room)) {
      const [cx, cy] = [x + (room.x + room.w / 2) * scale, y + (room.y + room.h / 2) * scale];
      disc(ctx, "rgba(30,14,26,.85)", cx, cy, 7);
      disc(ctx, LAMP, cx, cy, 4.2 + Math.sin(time * 3) * 0.6);
    }
  }
  for (const { guest, ...person } of game.people) {
    disc(ctx, "#ffffff", x + person.x * scale, y + person.y * scale, 4.4);
    disc(ctx, COAT[guest.coat], x + person.x * scale, y + person.y * scale, 3.2);
  }
  // An arrow that points where you look.
  ctx.save();
  ctx.translate(x + me.x * scale, y + me.y * scale);
  ctx.rotate(face);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#2b1a22";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.font = `600 16px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(capital(here.name), x + wide / 2, y + HOUSE.h * scale + 18);
}

const lessons = [
  { keys: ["W", "A", "S", "D"], text: "to walk", done: ({ tried }: Game) => tried.walk > 110 },
  { keys: ["Mouse", "\u2190", "\u2192"], text: "to look around", done: ({ tried }: Game) => tried.look > 1 },
];
// Once you have done something, its hint does not come back.
let learned = 0;

function drawLesson(ctx: Ctx, game: Game, font: string) {
  const { width, height, touch, time, near } = game;
  if (touch) {
    if (time > 9) return;
    ctx.font = `600 18px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawLabel(ctx, "Walk", width * 0.22, height * 0.66);
    drawLabel(ctx, "Look", width * 0.78, height * 0.66);
    return;
  }
  while (learned < lessons.length && lessons[learned].done(game)) learned += 1;
  if (learned < lessons.length) drawKeys(ctx, lessons[learned], width / 2, height - (near ? 158 : 66), font);
}

export function drawGame(ctx: Ctx, game: Game, p: Colors, font: string, behind: HTMLElement | null) {
  const { width, height } = game;
  if (!scene?.has(game.case)) {
    ctx.fillStyle = p.sky[1];
    ctx.fillRect(0, 0, width, height);
    ctx.font = `600 24px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawLabel(ctx, failed ? "This game needs 3D, which is off here" : `On the way to ${game.case.house}`, width / 2, height / 2);
    return;
  }
  const picture = scene.render(game, p, ctx.canvas.width, ctx.canvas.height);
  if (behind && picture.parentElement !== behind) behind.append(picture);
  ctx.clearRect(0, 0, width, height);
  // Before the start and behind a panel, there is only the house.
  if (game.open || game.time === 0) return;
  const eye = eyeOf(game);
  drawSigns(ctx, game, eye, font);
  drawNames(ctx, game, eye, font);
  disc(ctx, "rgba(30,14,26,.5)", width / 2, height / 2, 4);
  disc(ctx, "#ffffff", width / 2, height / 2, 2.4);
  drawMap(ctx, p, game, font);
  if (game.stick) drawStick(ctx, game.stick);
  drawLesson(ctx, game, font);
}
