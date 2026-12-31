// The colours of Last One Standing, and the island seen from above for its maps.
import { readPalette } from "@/lib/theme";

import { box, type Ctx, disc, getSky, mix } from "../canvas";
import { bushes, CORNER, flowers, houses, lakes, MAP, patches, paths, rocks, SHORE, temple, trees, walls } from "./map";

export const GOLD = "#f2c15f";
export const DANGER = "#ee6a5f";

/** The colours of the island, from the theme the visitor picked. */
export function getScenery() {
  const { sky, ridges } = getSky();
  const color = readPalette();
  const lampOff = document.documentElement.dataset.theme === "dark";
  const night = (step: number) => color(`--night-${step}`);
  const tone = (day: string, dark: string) => (lampOff ? mix(night(3), dark, 0.62) : mix(night(7), day, 0.78));
  return {
    lampOff,
    sky,
    ridges,
    haze: mix(sky[2], ridges[0], 0.35),
    sea: lampOff ? night(2) : mix(night(5), "#4f8196", 0.45),
    sand: tone("#e6cf9f", "#8d7c62"),
    grass: tone("#93ab70", "#4d6b4e"),
    patch: tone("#87a066", "#456247"),
    path: tone("#d9c08d", "#7c7059"),
    lake: tone("#6fa3b8", "#345a72"),
    stone: tone("#cfc6bd", "#6d6870"),
    tree: tone("#4f7a4f", "#2f5a45"),
    leaf: tone("#6a9660", "#578a62"),
    bush: tone("#5e8c4e", "#54895a"),
    trunk: color("--wood"),
    roofs: [color("--paint"), color("--wood-edge"), color("--bold")],
    wall: color("--cream"),
    storm: night(1),
    stormWall: lampOff ? night(6) : mix(night(5), "#7a5fb0", 0.4),
    you: color("--knit"),
    jackets: [color("--deep"), color("--wood"), "#3f5f7d", "#7d3f55", "#4b4a63"],
    crate: color("--wood-edge"),
    crateEdge: color("--wood"),
    ink: night(2),
  };
}

export type Scenery = ReturnType<typeof getScenery>;

type Grounds = Pick<Scenery, "sea" | "sand" | "grass" | "patch" | "path" | "stone" | "lake">;

/**
 * The island without anything that stands on it. For the 3D island only its land is drawn,
 * or which parts of it are grass, earth and paving. The water and the joints are real there.
 */
export function drawGround(ctx: Ctx, p: Grounds, only?: "land" | "parts") {
  ctx.fillStyle = only ? p.sand : p.sea;
  ctx.fillRect(0, 0, MAP, MAP);
  const wide = MAP - SHORE * 2;
  if (!only) {
    ctx.globalAlpha = 0.18;
    box(ctx, "#ffffff", SHORE - 46, SHORE - 46, wide + 92, wide + 92, CORNER + 40);
    ctx.globalAlpha = 1;
  }
  box(ctx, p.sand, SHORE - 24, SHORE - 24, wide + 48, wide + 48, CORNER + 22);
  box(ctx, p.grass, SHORE + 14, SHORE + 14, wide - 28, wide - 28, CORNER - 12);

  ctx.fillStyle = p.patch;
  for (const { x, y, r } of patches) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.6, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = p.path;
  ctx.lineWidth = 42;
  for (const path of paths) {
    ctx.beginPath();
    for (const { x, y } of path) ctx.lineTo(x, y);
    ctx.stroke();
  }
  // The temple square and the fort are paved.
  box(ctx, p.stone, 960, 940, 480, 490, 14);
  box(ctx, p.stone, 1650, 1670, 420, 400, 6);
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = "#000000";
  for (let i = 1; i < 8 && !only; i++) {
    ctx.fillRect(960, 940 + i * 60, 480, 2);
    ctx.fillRect(960 + i * 60, 940, 2, 490);
    if (i < 7) {
      ctx.fillRect(1650, 1670 + i * 60, 420, 2);
      ctx.fillRect(1650 + i * 60, 1670, 2, 400);
    }
  }
  ctx.globalAlpha = 1;
  for (const { x, y, r } of lakes) disc(ctx, p.sand, x, y, r + 14);
  if (!only) {
    for (const { x, y, r } of lakes) disc(ctx, p.lake, x, y, r);
    ctx.globalAlpha = 0.25;
    for (const [x, y, w] of [[450, 1800, 70], [560, 1880, 90], [480, 1920, 50], [640, 1950, 60]]) {
      box(ctx, "#ffffff", x, y, w, 3, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (only === "parts") return;
  // Lamplight falls out of the doors.
  for (const { x, y, w, h } of houses) {
    const light = ctx.createRadialGradient(x + w / 2, y + h, 6, x + w / 2, y + h, 74);
    light.addColorStop(0, "rgba(255,214,138,.6)");
    light.addColorStop(1, "rgba(255,214,138,0)");
    ctx.fillStyle = light;
    ctx.fillRect(x - 40, y - 40, w + 80, h + 120);
  }
}

// The island never changes, so its map is drawn once for each theme and size.
const pictures = new WeakMap<Scenery, Map<number, HTMLCanvasElement>>();

export function getPicture(p: Scenery, size: number) {
  const sizes = pictures.get(p) ?? new Map<number, HTMLCanvasElement>();
  pictures.set(p, sizes);
  const pixels = size > 200 ? 1200 : 280;
  const old = sizes.get(pixels);
  if (old) return old;
  const picture = document.createElement("canvas");
  picture.width = picture.height = pixels;
  sizes.set(pixels, picture);
  const ctx = picture.getContext("2d");
  if (!ctx) return picture;
  ctx.scale(pixels / MAP, pixels / MAP);
  drawGround(ctx, p);
  for (const { x, y, r } of flowers) disc(ctx, "#e59a3a", x, y, r);
  for (const { x, y, r } of trees) disc(ctx, p.tree, x, y, r * 1.9);
  for (const { x, y, r } of bushes) disc(ctx, p.bush, x, y, r);
  for (const { x, y, r } of rocks) disc(ctx, p.stone, x, y, r);
  for (const { x, y, w, h } of walls) box(ctx, p.wall, x, y, w, h);
  for (const { x, y, w, h, roof } of houses) box(ctx, p.roofs[roof], x, y, w, h, 6);
  box(ctx, GOLD, temple.x, temple.y, temple.w, temple.h, 6);
  box(ctx, p.roofs[0], temple.x + 30, temple.y + 30, temple.w - 60, temple.h - 60, 6);
  return picture;
}
