// The house in 3D: walls, floors, windows and furniture. What stands where is
// in house.ts. On the map y goes down; here the same y is z, and up is y.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { ridgePath } from "@/lib/landscape";
import { seededRandom } from "@/lib/random";
import { add, fuse, group, limb, softDisc, type Vec } from "@/three/shapes";

import { LAMP } from "../canvas";
import type { Paints } from "../paints";
import type { Wall } from "../walls";
import type { Thing } from "./cases";
import type { Colors } from "./colors";
import { DOOR, furniture, HALL, HIGH, type House, type Room, type RoomName, spotOf, THICK, WIDE } from "./house";
import { LAMP_HIGH, lampsOf, shineOf } from "./shine";
import { createThing, lying } from "./things";

const PANEL = 37;
const BRASS = "#d9a94e";
const FLAT = -Math.PI / 2;

export function createRooms(paints: Paints<Colors>, house: House, things: Thing[]) {
  const root = new THREE.Group();
  const random = seededRandom(7);

  const cream = paints.matt((p) => p.cream);
  const ceiling = paints.matt((p) => p.ceiling);
  const wood = paints.matt((p) => p.wood);
  const edge = paints.matt((p) => p.edge);
  const dark = paints.matt((p) => p.dark);
  const planks = [0, 1, 2].map((i) => paints.matt((p) => p.planks[i]));
  const cloth = paints.matt((p) => p.cloth);
  const paint = paints.matt((p) => p.paint);
  const soft = paints.matt((p) => p.soft);
  const deep = paints.matt((p) => p.deep);
  const knit = paints.matt((p) => p.knit);
  const bold = paints.matt((p) => p.bold);
  const white = paints.plain("#fbf6ee");
  const night = paints.plain("#2e2838");
  const steel = paints.plain("#aeb4c0");
  const brass = paints.plain(BRASS);
  const leaves = ["#5f8a63", "#7aa277", "#4c7355"].map((color) => paints.plain(color));
  const glow = paints.glow(LAMP);
  const halo = softDisc(LAMP, 0.34);

  // The view and the rain are the same in every window.
  const view = document.createElement("canvas");
  view.width = view.height = 256;
  const viewMap = new THREE.CanvasTexture(view);
  viewMap.colorSpace = THREE.SRGBColorSpace;
  const glass = new THREE.MeshBasicMaterial({ map: viewMap });
  const drops = document.createElement("canvas");
  drops.width = drops.height = 128;
  const rainMap = new THREE.CanvasTexture(drops);
  rainMap.wrapS = rainMap.wrapT = THREE.RepeatWrapping;
  const rain = new THREE.MeshBasicMaterial({ map: rainMap, transparent: true, opacity: 0.5, depthWrite: false });
  const wet = drops.getContext("2d");
  if (wet) {
    wet.strokeStyle = "#dfe6ff";
    wet.lineCap = "round";
    for (let i = 0; i < 34; i++) {
      const x = random() * 128;
      const y = random() * 128;
      wet.globalAlpha = 0.25 + random() * 0.5;
      wet.lineWidth = 0.8 + random() * 0.8;
      // Twice, so that the picture goes on where it ends.
      for (const up of [0, -128]) {
        wet.beginPath();
        wet.moveTo(x, y + up);
        wet.lineTo(x - 3, y + up + 12 + random() * 10);
        wet.stroke();
      }
    }
  }

  /** A box over a piece of the floor, from low to high. Large ones have more corners, for the light. */
  function block(parent: THREE.Object3D, material: THREE.Material, { x, y, w, h }: Wall, low: number, high: number, turn?: Vec) {
    const parts = (long: number) => Math.max(1, Math.ceil(long / 24));
    const tall = high - low;
    return add(parent, new THREE.BoxGeometry(w, tall, h, parts(w), parts(tall), parts(h)), material, {
      at: [x + w / 2, low + tall / 2, y + h / 2],
      turn,
    });
  }
  /** The same with round edges. */
  function pillow(parent: THREE.Object3D, material: THREE.Material, { x, y, w, h }: Wall, low: number, high: number, radius = 5) {
    return add(parent, new RoundedBoxGeometry(w, high - low, h, 3, radius), material, { at: [x + w / 2, (low + high) / 2, y + h / 2] });
  }
  function post(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, r: number, low: number, high: number, top = r) {
    return add(parent, new THREE.CylinderGeometry(top, r, high - low, 20), material, { at: [x, (low + high) / 2, y] });
  }
  function ball(parent: THREE.Object3D, material: THREE.Material, at: Vec, r: number, scale?: Vec) {
    return add(parent, new THREE.SphereGeometry(r, 18, 12), material, { at, scale });
  }

  /** A wall from its left end to its right end, as you see it from inside. Doors are gaps. */
  function wall(home: THREE.Object3D, at: Vec, turn: number, long: number, doors: number[], upper: THREE.Material, lower: THREE.Material) {
    const side = group(home, at);
    side.rotation.y = turn;
    const plane = (from: number, to: number, low: number, high: number, material: THREE.Material) =>
      add(side, new THREE.PlaneGeometry(to - from, high - low, Math.ceil((to - from) / 13), Math.ceil((high - low) / 13)), material, {
        at: [(from + to) / 2, (low + high) / 2, 0],
      });
    const strip = (from: number, to: number, low: number, high: number, thick: number, material: THREE.Material) =>
      block(side, material, { x: from, y: 0, w: to - from, h: thick }, low, high);
    let from = 0;
    for (const door of [...doors, long + DOOR.wide]) {
      const to = Math.min(long, door - DOOR.wide / 2);
      plane(from, to, PANEL, HIGH, upper);
      plane(from, to, 0, PANEL, lower);
      strip(from, to, PANEL, PANEL + 3, 2.2, edge);
      strip(from, to, 0, 6, 2, edge);
      // Panels in the wood.
      const count = Math.max(1, Math.round((to - from) / 34));
      for (let i = 0; i < count; i++) {
        const wide = (to - from) / count;
        strip(from + i * wide + 4, from + (i + 1) * wide - 4, 11, PANEL - 5, 0.9, lower);
      }
      from = door + DOOR.wide / 2;
    }
    strip(0, long, HIGH - 5, HIGH, 3.5, cream);
    for (const door of doors) {
      const [left, right] = [door - DOOR.wide / 2, door + DOOR.wide / 2];
      plane(left, right, DOOR.tall, HIGH, upper);
      strip(left - 7, left, 0, DOOR.tall + 7, 3, cream);
      strip(right, right + 7, 0, DOOR.tall + 7, 3, cream);
      strip(left, right, DOOR.tall, DOOR.tall + 7, 3, cream);
    }
    return side;
  }

  /** Boards, or tiles in two colours. */
  function floor(home: THREE.Object3D, w: number, h: number, tiles?: THREE.Material[]) {
    if (tiles) {
      const size = 20;
      const tile = new THREE.PlaneGeometry(size, size, 2, 2).rotateX(FLAT);
      for (let x = 0; x < w / size; x++) {
        for (let y = 0; y < h / size; y++) add(home, tile, tiles[(x + y) % 2], { at: [x * size + 10, 0, y * size + 10] });
      }
      return;
    }
    const wide = 13;
    for (let y = 0; y < h; y += wide) {
      const deepness = Math.min(wide, h - y);
      for (let x = -random() * 90; x < w; ) {
        const long = 70 + random() * 60;
        const left = Math.max(0, x);
        const right = Math.min(w, x + long);
        x += long;
        if (right - left < 1) continue;
        const board = new THREE.PlaneGeometry(right - left, deepness, Math.ceil((right - left) / 12), 1).rotateX(FLAT);
        add(home, board, planks[Math.floor(random() * 3)], { at: [(left + right) / 2, 0, y + deepness / 2] });
      }
    }
  }

  function hang(home: THREE.Object3D, x: number, y: number, shade: THREE.Material) {
    post(home, night, x, y, 0.5, LAMP_HIGH + 8, HIGH);
    add(home, new THREE.CylinderGeometry(4, 15, 11, 26, 1, true), shade, { at: [x, LAMP_HIGH + 4, y] });
    add(home, new THREE.CylinderGeometry(3.8, 14.6, 10.6, 26, 1, true).scale(-1, 1, 1), glow, { at: [x, LAMP_HIGH + 3.8, y], shadow: false });
    ball(home, glow, [x, LAMP_HIGH + 1, y], 4.4);
    const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo.map, color: LAMP, opacity: 0.32, transparent: true, depthWrite: false }));
    light.position.set(x, LAMP_HIGH, y);
    light.scale.setScalar(86);
    home.add(light);
  }

  function windowAt(home: THREE.Object3D, { x, w, low, tall }: NonNullable<(typeof furniture)[RoomName]["window"]>, curtain?: THREE.Material) {
    const high = tall - low;
    const at: Vec = [x, low + high / 2, 0.7];
    /** A sheet that shows a part of a picture: from one corner, this wide and this high. */
    const sheet = (left: number, bottom: number, wide: number, up: number) => {
      const plane = new THREE.PlaneGeometry(w, high);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, left + uv.getX(i) * wide, bottom + uv.getY(i) * up);
      return plane;
    };
    const [wide, up] = [Math.min(1, w / high), Math.min(1, high / w)];
    add(home, sheet((1 - wide) * 0.8, (1 - up) * 0.4, wide, up), glass, { at, shadow: false });
    add(home, sheet(0, 0, w / 60, high / 60), rain, { at: [x, at[1], 1.1], shadow: false });
    const bar = (from: number, to: number, down: number, up: number, thick: number) =>
      block(home, cream, { x: from, y: 0, w: to - from, h: thick }, down, up);
    const [left, right] = [x - w / 2, x + w / 2];
    bar(left - 5, left, low - 4, tall + 5, 4);
    bar(right, right + 5, low - 4, tall + 5, 4);
    bar(left - 5, right + 5, tall, tall + 5, 4);
    bar(left - 8, right + 8, low - 5, low, 9);
    bar(left, right, low + high * 0.6 - 1, low + high * 0.6 + 1, 2.6);
    const panes = Math.max(2, Math.round(w / 34));
    for (let i = 1; i < panes; i++) bar(left + (w * i) / panes - 1, left + (w * i) / panes + 1, low, tall, 2.6);
    if (!curtain) return;
    add(home, new THREE.CylinderGeometry(1, 1, w + 34, 10).rotateZ(Math.PI / 2), brass, { at: [x, tall + 9, 7] });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        add(home, new THREE.CylinderGeometry(2.6, 3.2, tall + 8 - (low - 16), 12), curtain, {
          at: [x + side * (w / 2 + 9 - i * 4.4), (tall + 8 + low - 16) / 2, 7 + (i % 2) * 1.6],
        });
      }
    }
  }

  function rug(home: THREE.Object3D, spot: Wall, material: THREE.Material, border: THREE.Material) {
    const { x, y, w, h } = spot;
    const parts = (long: number) => Math.ceil(long / 10);
    const sheet = (grow: number, high: number, look: THREE.Material) =>
      add(home, new THREE.PlaneGeometry(w - grow, h - grow, parts(w), parts(h)).rotateX(FLAT), look, { at: [x + w / 2, high, y + h / 2] });
    sheet(0, 0.4, border);
    sheet(10, 0.7, material);
    sheet(18, 0.9, border);
    sheet(21, 1.1, material);
  }

  function picture(side: THREE.Object3D, x: number, wide: number, tall: number, look: number) {
    const low = 66;
    block(side, brass, { x: x - wide / 2 - 3, y: 0, w: wide + 6, h: 2.6 }, low - 3, low + tall + 3);
    const skies = [soft, bold, cloth, knit];
    block(side, skies[look % 4], { x: x - wide / 2, y: 2, w: wide, h: 1 }, low, low + tall);
    const peak = (from: number, to: number, high: number, near: number, material: THREE.Material) => {
      const shape = new THREE.Shape([
        new THREE.Vector2(x + from * wide, low),
        new THREE.Vector2(x + to * wide, low),
        new THREE.Vector2(x + ((from + to) / 2) * wide, low + high * tall),
      ]);
      add(side, new THREE.ShapeGeometry(shape), material, { at: [0, 0, near] });
    };
    // The same mountains every time. They are copies, after all.
    ball(side, white, [x + wide * 0.24, low + tall * 0.76, 3.1], tall * 0.09, [1, 1, 0.2]);
    peak(-0.5, 0.2, 0.78, 3.2, deep);
    peak(-0.12, 0.5, 0.58, 3.4, wood);
    peak(-0.5, 0.5, 0.2, 3.6, leaves[2]);
  }

  function books(home: THREE.Object3D, x: number, y: number, long: number, along: "x" | "y", low: number) {
    const looks = [paint, soft, bold, cream, cloth, deep, knit, leaves[0]];
    for (let at = 0; at < long - 4; ) {
      const thick = 3 + random() * 3;
      const tall = 14 + random() * 7;
      const material = looks[Math.floor(random() * looks.length)];
      const spot = along === "x" ? { x: x + at, y, w: thick - 0.4, h: 13 } : { x, y: y + at, w: 13, h: thick - 0.4 };
      if (random() > 0.08) block(home, material, spot, low, low + tall);
      at += thick;
    }
  }

  function bookcase(home: THREE.Object3D, spot: Wall, along: "x" | "y") {
    const { x, y, w, h } = spot;
    const long = along === "x" ? w : h;
    block(home, dark, along === "x" ? { x, y, w, h: 3 } : { x, y, w: 3, h }, 0, 116);
    for (const end of [0, long - 4]) block(home, wood, along === "x" ? { x: x + end, y, w: 4, h } : { x, y: y + end, w, h: 4 }, 0, 116);
    for (const low of [0, 28, 56, 84, 112]) {
      block(home, wood, spot, low, low + 4);
      if (low > 100) continue;
      if (along === "x") books(home, x + 5, y + 7, long - 10, along, low + 4);
      else books(home, x + 7, y + 5, long - 10, along, low + 4);
    }
  }

  function plant(home: THREE.Object3D, x: number, y: number, r: number, tall: number, size: number) {
    post(home, paint, x, y, r * 0.72, 0, tall - 5, r * 0.96);
    post(home, paint, x, y, r, tall - 6, tall);
    post(home, paints.plain("#4a3027"), x, y, r * 0.88, tall, tall + 0.6);
    const leaf = new THREE.SphereGeometry(1, 14, 10).scale(0.26, 1, 0.07).translate(0, 0.92, 0);
    for (let i = 0; i < 11; i++) {
      const holder = group(home, [x, tall, y]);
      holder.rotation.y = i * 2.4;
      add(holder, leaf, leaves[i % 3], { scale: size * (1.1 - i * 0.045), turn: [0.14 + (i / 11) * 0.95, 0, 0] });
    }
  }

  /** A chair with its back towards a side: -1 is left, 1 is right. */
  function chair(home: THREE.Object3D, { x, y, w, h }: Wall, back: number, material: THREE.Material) {
    for (const dx of [2, w - 2]) for (const dy of [2, h - 2]) post(home, wood, x + dx, y + dy, 1.2, 0, 23);
    block(home, material, { x, y, w, h }, 22, 26);
    const at = back < 0 ? x : x + w - 3;
    for (const dy of [0, h / 2 - 1.5, h - 3]) block(home, wood, { x: at, y: y + dy, w: 3, h: 3 }, 26, 52);
    block(home, wood, { x: at, y, w: 3, h }, 48, 55);
  }

  const furnish: Record<RoomName, (home: THREE.Object3D) => void> = {
    kitchen(home) {
      block(home, wood, { x: 0, y: 0, w: 196, h: 38 }, 4, 40);
      block(home, dark, { x: 0, y: 0, w: 196, h: 34 }, 0, 4);
      block(home, cream, { x: 0, y: 0, w: 198, h: 42 }, 40, 44);
      for (let i = 0; i < 6; i++) {
        const x = 3 + i * 32.4;
        block(home, edge, { x, y: 38, w: 29, h: 1 }, 28, 38);
        block(home, edge, { x, y: 38, w: 29, h: 1 }, 6, 26);
        for (const z of [33, 22]) ball(home, brass, [x + 14.5, z, 40], 1.3);
      }
      // A stove with a pan, and a sink.
      block(home, night, { x: 8, y: 5, w: 38, h: 32 }, 44, 45.4);
      post(home, paint, 27, 21, 9, 45.4, 55);
      add(home, new THREE.TorusGeometry(3, 0.8, 8, 16), paint, { at: [27, 56.4, 21] });
      post(home, wood, 41, 28, 1, 51, 53);
      block(home, steel, { x: 118, y: 9, w: 40, h: 26 }, 43.6, 44.4);
      block(home, night, { x: 121, y: 12, w: 34, h: 20 }, 44, 44.6);
      limb(home, [138, 44, 6], [138, 56, 6], 1, steel);
      limb(home, [138, 56, 6], [138, 54, 15], 1, steel);
      for (const [x, look] of [[166, paint], [178, soft], [188, bold]] as const) post(home, look, x, 14, 4.4, 44, 54);
      // Pans on the wall.
      block(home, edge, { x: 6, y: 0, w: 44, h: 3 }, 92, 95);
      for (const [x, r] of [[14, 6], [28, 7.6], [42, 5.4]]) {
        post(home, night, x, 3, 0.5, 80, 92);
        add(home, new THREE.CylinderGeometry(r, r, 2.4, 22), brass, { at: [x, 80 - r, 3], turn: [Math.PI / 2, 0, 0] });
      }
      block(home, cream, { x: 238, y: 0, w: 62, h: 44 }, 0, 112);
      block(home, edge, { x: 236, y: 0, w: 64, h: 47 }, 110, 114);
      for (const x of [241, 270.5]) {
        block(home, soft, { x, y: 44, w: 27, h: 1.4 }, 52, 106);
        block(home, soft, { x, y: 44, w: 27, h: 1.4 }, 6, 48);
      }
      for (const z of [78, 28]) for (const x of [266, 273]) ball(home, brass, [x, z, 47], 1.4);
      const table = { x: 66, y: 118, w: 96, h: 58 };
      pillow(home, edge, table, 37.6, 42, 1.6);
      for (const x of [72, 156]) for (const y of [124, 170]) post(home, wood, x, y, 2, 0, 38);
      block(home, cloth, { x: 90, y: 118.2, w: 48, h: 57.6 }, 41.9, 42.4);
      for (const x of [51, 177]) {
        post(home, paint, x, 147, 9, 22, 25);
        for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) post(home, wood, x + dx, 147 + dy, 1, 0, 22);
      }
    },
    library(home) {
      rug(home, { x: 64, y: 92, w: 166, h: 116 }, paint, cream);
      bookcase(home, { x: 6, y: 0, w: 124, h: 24 }, "x");
      bookcase(home, { x: 0, y: 62, w: 24, h: 124 }, "y");
      // The desk, with its drawers.
      pillow(home, wood, { x: 186, y: 34, w: 100, h: 48 }, 37, 42, 1.4);
      for (const x of [190, 252]) {
        block(home, edge, { x, y: 38, w: 30, h: 40 }, 0, 37);
        for (const z of [6, 17, 28]) {
          block(home, wood, { x: x + 2, y: 78, w: 26, h: 1 }, z, z + 8);
          ball(home, brass, [x + 15, z + 4, 80], 1.1);
        }
      }
      block(home, deep, { x: 214, y: 46, w: 40, h: 26 }, 42, 42.5);
      block(home, white, { x: 226, y: 50, w: 13, h: 18 }, 42.5, 42.8);
      block(home, white, { x: 236, y: 52, w: 13, h: 17 }, 42.8, 43.1);
      post(home, night, 262, 50, 3, 42, 48);
      limb(home, [262, 48, 50], [266, 58, 46], 0.4, white);
      post(home, brass, 200, 50, 5, 42, 43.4);
      post(home, brass, 200, 50, 0.9, 43, 58);
      add(home, new THREE.CylinderGeometry(4, 8, 7, 22, 1, true), leaves[0], { at: [200, 60, 50] });
      ball(home, glow, [200, 58, 50], 2.6);
      chair(home, { x: 224, y: 6, w: 24, h: 22 }, 1, paint);
      // An armchair in the corner.
      const seat = { x: 238, y: 190, w: 52, h: 52 };
      pillow(home, deep, { ...seat, y: 194, h: 44 }, 4, 22);
      pillow(home, deep, { x: 276, y: 192, w: 14, h: 48 }, 6, 52, 6);
      for (const y of [190, 230]) pillow(home, deep, { x: 238, y, w: 50, h: 12 }, 4, 32, 5);
      pillow(home, bold, { x: 262, y: 206, w: 10, h: 22 }, 20, 40, 4);
      // Mr. Rana, under a sheet.
      const sheet = paints.plain("#f1ebe2");
      const lump = (x: number, z: number, y: number, scale: Vec) => ball(home, sheet, [x, z, y], 1, scale);
      lump(116, 5, 150, [11, 9, 10]);
      lump(140, 4, 151, [23, 10, 15]);
      lump(168, 3.5, 151, [26, 8, 12]);
      lump(188, 5, 151, [8, 8.5, 10]);
      add(home, new THREE.CylinderGeometry(1, 1.03, 1.2, 40), sheet, { at: [150, 0.9, 151], scale: [52, 1, 22] });
    },
    bedroom(home) {
      rug(home, { x: 90, y: 60, w: 130, h: 120 }, cloth, cream);
      block(home, wood, { x: 14, y: 0, w: 98, h: 5 }, 0, 58);
      ball(home, wood, [63, 56, 2.5], 1, [46, 14, 2.4]);
      block(home, wood, { x: 14, y: 4, w: 98, h: 140 }, 6, 18);
      for (const x of [18, 108]) post(home, wood, x, 141, 2.6, 0, 30);
      block(home, wood, { x: 16, y: 140, w: 94, h: 4 }, 8, 28);
      pillow(home, white, { x: 17, y: 6, w: 92, h: 133 }, 14, 29, 5);
      pillow(home, knit, { x: 15, y: 50, w: 96, h: 91 }, 13, 32, 5);
      pillow(home, cream, { x: 15.4, y: 44, w: 95.2, h: 18 }, 14, 33, 4);
      for (const x of [22, 65]) pillow(home, white, { x, y: 10, w: 39, h: 25 }, 27, 37, 5);
      block(home, edge, { x: 118, y: 1, w: 28, h: 26 }, 2, 32);
      block(home, wood, { x: 120, y: 27, w: 24, h: 1 }, 18, 29);
      ball(home, brass, [132, 23, 29], 1.2);
      post(home, brass, 126, 12, 4, 32, 33.4);
      post(home, brass, 126, 12, 0.8, 33, 44);
      add(home, new THREE.CylinderGeometry(4.4, 7.6, 9, 22, 1, true), cream, { at: [126, 47, 12] });
      ball(home, glow, [126, 45, 12], 2.8);
      block(home, wood, { x: 262, y: 40, w: 38, h: 98 }, 3, 108);
      block(home, edge, { x: 259, y: 38, w: 41, h: 102 }, 106, 112);
      for (const y of [43, 90.5]) {
        block(home, edge, { x: 260.6, y, w: 1.6, h: 45 }, 8, 102);
        block(home, wood, { x: 259.8, y: y + 6, w: 1.4, h: 33 }, 58, 96);
        block(home, wood, { x: 259.8, y: y + 6, w: 1.4, h: 33 }, 14, 50);
      }
      for (const y of [86, 92]) ball(home, brass, [259, 54, y], 1.4);
      add(home, new THREE.CylinderGeometry(9.4, 7.4, 22, 20, 1, true), edge, { at: [176, 11, 24] });
      post(home, dark, 176, 24, 8.4, 10, 15);
      for (const [dx, dy, z] of [[-3, 1, 17], [3, 3, 18], [1, -4, 17]]) ball(home, white, [176 + dx, z, 24 + dy], 3.6, [1, 0.8, 1]);
    },
    "music room"(home) {
      rug(home, { x: 120, y: 84, w: 116, h: 112 }, deep, cream);
      block(home, night, { x: 28, y: 0, w: 126, h: 30 }, 3, 60);
      pillow(home, night, { x: 25, y: 0, w: 132, h: 34 }, 58, 62, 1.4);
      block(home, night, { x: 28, y: 28, w: 126, h: 24 }, 34, 39);
      block(home, white, { x: 34, y: 34, w: 114, h: 16 }, 39, 40.6);
      for (let i = 0; i < 19; i++) if (![2, 6, 9, 13, 16].includes(i)) block(home, night, { x: 38.6 + i * 5.7, y: 34, w: 2.8, h: 9 }, 40.4, 41.8);
      for (const x of [28, 148]) {
        block(home, night, { x, y: 28, w: 6, h: 24 }, 34, 43);
        block(home, night, { x, y: 46, w: 6, h: 5 }, 0, 34);
      }
      block(home, night, { x: 66, y: 29, w: 50, h: 3 }, 48, 50);
      for (const x of [76, 91, 106]) post(home, brass, x, 34, 1.2, 0, 5);
      post(home, brass, 40, 16, 3.4, 62, 63.4);
      post(home, brass, 40, 16, 0.8, 63, 70);
      post(home, white, 40, 16, 1.5, 70, 80);
      ball(home, glow, [40, 82.4, 16], 1.5, [0.7, 1.5, 0.7]);
      pillow(home, paint, { x: 62, y: 64, w: 56, h: 20 }, 19, 24, 2);
      for (const x of [66, 114]) for (const y of [67, 81]) post(home, night, x, y, 1.4, 0, 20);
      // A sofa along the wall.
      pillow(home, paint, { x: 250, y: 84, w: 48, h: 112 }, 4, 18);
      pillow(home, paint, { x: 284, y: 86, w: 16, h: 108 }, 6, 48, 6);
      for (const y of [84, 183]) pillow(home, paint, { x: 251, y, w: 48, h: 13 }, 4, 31, 5);
      for (const y of [98, 141]) pillow(home, bold, { x: 252, y, w: 33, h: 41 }, 16, 25, 4);
      pillow(home, cream, { x: 272, y: 100, w: 10, h: 24 }, 24, 44, 4);
      // A cello in the corner.
      const cello = group(home, [270, 0, 24]);
      cello.rotation.set(-0.16, 0.5, 0.08);
      ball(cello, edge, [0, 19, 0], 1, [13, 14, 4.6]);
      ball(cello, edge, [0, 38, 0], 1, [10, 11, 4.4]);
      block(cello, night, { x: -1.4, y: 3.8, w: 2.8, h: 1.6 }, 24, 74);
      block(cello, wood, { x: -1.7, y: 1.2, w: 3.4, h: 3 }, 46, 78);
      ball(cello, wood, [0, 80, 2.6], 2.8);
      for (const x of [-0.9, 0, 0.9]) block(cello, white, { x, y: 5.6, w: 0.2, h: 0.2 }, 14, 74);
      block(cello, cream, { x: -4, y: 3.4, w: 8, h: 2.4 }, 25, 26);
      post(cello, steel, 0, 0, 0.6, 0, 6);
    },
    bathroom(home) {
      rug(home, { x: 54, y: 82, w: 74, h: 42 }, knit, white);
      pillow(home, white, { x: 18, y: 6, w: 140, h: 58 }, 5, 34, 14);
      pillow(home, cream, { x: 27, y: 13, w: 122, h: 44 }, 30, 34.4, 2);
      pillow(home, steel, { x: 33, y: 18, w: 110, h: 34 }, 33, 34.7, 0.8);
      for (const x of [36, 140]) for (const y of [16, 54]) ball(home, brass, [x, 3.4, y], 3.6);
      limb(home, [28, 34, 35], [28, 48, 35], 1.2, brass);
      limb(home, [28, 48, 35], [38, 46, 35], 1.2, brass);
      for (const y of [27, 43]) ball(home, brass, [28, 40, y], 2);
      post(home, white, 282, 88, 6, 0, 34, 4.6);
      pillow(home, white, { x: 260, y: 64, w: 40, h: 48 }, 33, 46, 6);
      ball(home, steel, [279, 46, 88], 1, [14, 0.8, 17]);
      limb(home, [296, 46, 88], [296, 54, 88], 1, brass);
      limb(home, [296, 54, 88], [288, 53, 88], 1, brass);
      // The cabinet over the basin has mirrors for doors.
      block(home, edge, { x: 291, y: 64, w: 9, h: 48 }, 60, 100);
      for (const y of [66, 89]) block(home, soft, { x: 290, y, w: 1.2, h: 21 }, 63, 97);
      for (const y of [86, 90]) ball(home, brass, [289.4, 78, y], 1);
      post(home, wood, 199, 23, 12, 22, 25);
      for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) post(home, wood, 199 + dx, 23 + dy, 1.3, 0, 22);
      pillow(home, knit, { x: 189, y: 13, w: 20, h: 20 }, 25, 30, 2);
      // Towels on the left wall.
      add(home, new THREE.CylinderGeometry(0.9, 0.9, 60, 10).rotateX(Math.PI / 2), brass, { at: [5, 66, 150] });
      pillow(home, white, { x: 3, y: 124, w: 5, h: 24 }, 34, 68, 2);
      pillow(home, bold, { x: 3, y: 152, w: 5, h: 24 }, 40, 68, 2);
    },
    "garden room"(home) {
      plant(home, 30, 34, 19, 34, 32);
      plant(home, 268, 34, 19, 34, 25);
      plant(home, 29, 213, 16, 30, 24);
      plant(home, 272, 190, 10, 14, 13);
      post(home, edge, 150, 120, 28, 36, 40);
      post(home, wood, 150, 120, 2.6, 0, 36);
      post(home, wood, 150, 120, 13, 0, 2.4, 9);
      post(home, paint, 158, 113, 4, 40, 48, 5);
      for (let i = 0; i < 7; i++) {
        const turn = i * 0.9;
        const [x, y] = [158 + Math.cos(turn) * 5, 113 + Math.sin(turn) * 5];
        limb(home, [158, 47, 113], [x, 57 + (i % 3) * 3, y], 0.4, leaves[0]);
        ball(home, i % 2 ? paints.plain("#ee9a34") : white, [x, 58 + (i % 3) * 3, y], 2.2);
      }
      chair(home, { x: 84, y: 108, w: 24, h: 24 }, -1, cloth);
      chair(home, { x: 192, y: 108, w: 24, h: 24 }, 1, cloth);
      // Baskets with plants, high under the ceiling.
      for (const x of [92, 208]) {
        post(home, night, x, 30, 0.4, 100, HIGH);
        ball(home, edge, [x, 97, 30], 7, [1, 0.8, 1]);
        for (let i = 0; i < 9; i++) limb(home, [x, 100, 30], [x + Math.cos(i * 0.7) * 11, 88 - (i % 3) * 6, 30 + Math.sin(i * 0.7) * 11], 1.1, leaves[i % 3]);
      }
    },
    hall(home) {
      const { w } = home.userData as { w: number };
      rug(home, { x: 60, y: 46, w: w - 120, h: 58 }, paint, cream);
      // A clock, a table with a mirror, and a bench.
      block(home, wood, { x: 290, y: 0, w: 32, h: 17 }, 0, 26);
      block(home, wood, { x: 294, y: 0, w: 24, h: 14 }, 26, 76);
      block(home, edge, { x: 297, y: 14, w: 18, h: 0.8 }, 30, 72);
      post(home, brass, 306, 15.4, 0.5, 40, 68);
      ball(home, brass, [306, 38, 15.6], 4, [1, 1, 0.3]);
      block(home, wood, { x: 289, y: 0, w: 34, h: 18 }, 76, 102);
      add(home, new THREE.CylinderGeometry(20, 20, 17, 3).rotateX(Math.PI / 2), wood, { at: [306, 100, 9], scale: [0.95, 0.42, 1] });
      add(home, new THREE.CylinderGeometry(10, 10, 1, 28).rotateX(Math.PI / 2), white, { at: [306, 89, 18.4] });
      block(home, night, { x: 305.4, y: 19, w: 1.2, h: 0.4 }, 89, 97);
      block(home, night, { x: 306, y: 19, w: 6, h: 0.4 }, 88.4, 89.6);

      const front = group(home, [w, 0, HALL]);
      front.rotation.y = Math.PI;
      const on = (x: number) => w - x;
      block(front, wood, { x: on(340), y: 0, w: 70, h: 17 }, 36, 40);
      for (const x of [on(337), on(276)]) for (const y of [3, 14]) post(front, wood, x, y, 1.6, 0, 36);
      add(front, new THREE.CylinderGeometry(17, 17, 2, 36).rotateX(Math.PI / 2), brass, { at: [on(305), 80, 1.4], scale: [1, 1.3, 1] });
      add(front, new THREE.CylinderGeometry(15, 15, 2.4, 36).rotateX(Math.PI / 2), soft, { at: [on(305), 80, 1.6], scale: [1, 1.3, 1] });
      post(front, bold, on(322), 9, 3.6, 40, 50, 4.6);
      for (let i = 0; i < 6; i++) limb(front, [on(322), 49, 9], [on(322) + Math.cos(i) * 7, 62 + (i % 3) * 4, 9 + Math.sin(i) * 4], 1.1, leaves[i % 3]);
      block(front, wood, { x: on(654), y: 0, w: 54, h: 16 }, 21, 24);
      pillow(front, cloth, { x: on(653), y: 1, w: 52, h: 15 }, 23, 27, 1.6);
      for (const x of [on(650), on(604)]) block(front, wood, { x: x - 2, y: 1, w: 4, h: 14 }, 0, 21);

      [[232, 34, 28], [380, 34, 28], [566, 46, 34], [660, 34, 28], [868, 50, 36]].forEach(([x, wide, tall], i) => picture(home, x, wide, tall, i));
      [[232, 34, 28], [382, 34, 28], [627, 46, 32], [868, 44, 32], [56, 44, 32]].forEach(([x, wide, tall], i) => picture(front, on(x), wide, tall, i + 2));

      // The front door is behind you when you come in, and a window is at the other end.
      const start = group(home, [0, 0, HALL]);
      start.rotation.y = Math.PI / 2;
      block(start, cream, { x: 42, y: 0, w: 66, h: 3 }, 0, 112);
      block(start, paint, { x: 48, y: 1, w: 54, h: 4 }, 0, 106);
      for (const x of [53, 78]) {
        block(start, edge, { x, y: 4.4, w: 19, h: 1.6 }, 10, 48);
        block(start, glow, { x, y: 4.4, w: 19, h: 1.4 }, 60, 96);
      }
      ball(start, brass, [97, 52, 8], 2.4);
      const end = group(home, [w, 0, 0]);
      end.rotation.y = -Math.PI / 2;
      windowAt(end, { x: 75, w: 74, low: 38, tall: 112 }, cloth);
    },
  };

  const lamps: Record<RoomName, THREE.Material> = {
    kitchen: paint, library: leaves[2], bedroom: knit, "music room": bold, bathroom: white, "garden room": edge, hall: cloth,
  };
  const curtains: Partial<Record<RoomName, THREE.Material>> = { kitchen: cloth, library: paint, bedroom: soft, "music room": deep, bathroom: white };
  const floors: Partial<Record<RoomName, THREE.Material[]>> = {
    kitchen: [white, paint],
    bathroom: [white, soft],
    "garden room": [paints.plain("#d9c3a0"), paints.plain("#c5a984")],
  };

  function build(room: Room) {
    const { name, x, y, w, h, turned } = room;
    const home = group(root, turned ? [x + w, 0, y + h] : [x, 0, y]);
    if (turned) home.rotation.y = Math.PI;
    home.userData = { w };
    const upper = paints.matt((p) => p.walls[name]);
    const lower = name === "bathroom" || name === "kitchen" ? cream : wood;
    const inHall = name === "hall";
    const doors = inHall ? [0, 1, 2].map((i) => i * (WIDE + THICK) + WIDE / 2) : [];
    wall(home, [0, 0, 0], 0, w, doors, upper, lower);
    wall(home, [w, 0, h], Math.PI, w, inHall ? doors : [w / 2], upper, lower);
    wall(home, [0, 0, h], Math.PI / 2, h, [], upper, lower);
    wall(home, [w, 0, 0], FLAT, h, [], upper, lower);
    floor(home, w, h, floors[name]);
    add(home, new THREE.PlaneGeometry(w, h, Math.ceil(w / 20), Math.ceil(h / 20)).rotateX(Math.PI / 2), ceiling, { at: [w / 2, HIGH, h / 2] });
    if (inHall) {
      // The walls are thick, which you see in the doorways.
      for (const door of doors) {
        for (const back of [-THICK, h]) {
          const left = door - DOOR.wide / 2;
          block(home, cream, { x: left - 2, y: back, w: 3, h: THICK }, 0, DOOR.tall);
          block(home, cream, { x: left + DOOR.wide - 1, y: back, w: 3, h: THICK }, 0, DOOR.tall);
          block(home, cream, { x: left, y: back, w: DOOR.wide, h: THICK }, DOOR.tall - 1, DOOR.tall + 2);
          block(home, edge, { x: left, y: back, w: DOOR.wide, h: THICK }, -1, 0.3);
        }
      }
    }
    for (const lamp of lampsOf(room)) hang(home, lamp.x, lamp.y, lamps[name]);
    const pane = furniture[name].window;
    if (pane) windowAt(home, pane, curtains[name]);
    furnish[name](home);

    // Some clues can be seen before you pick them up.
    for (const { model, at } of things) {
      const how = lying[model];
      if (!how || ("room" in at ? at.room !== name : !inHall)) continue;
      const thing = createThing(paints, model);
      if ("room" in at) {
        const spot = furniture[name].spots[at.spot];
        thing.position.set(spot.x, spot.z + how.lift, spot.y);
      } else {
        const spot = spotOf(house, at);
        const front = spot.y > y + h / 2;
        thing.position.set(spot.x - x, spot.z + how.lift, spot.y - y + (front ? 1.6 : -1.6));
        if (front) thing.rotation.y = Math.PI;
      }
      const holder = group(thing);
      for (const part of [...thing.children]) if (part !== holder) holder.add(part);
      holder.rotation.set(...how.turn);
      holder.scale.setScalar(how.size ?? 1);
      home.add(thing);
    }
    paints.join(home, [], shineOf(room));
    fuse(home);
    // Only the lamps and the rain are still on their own.
    home.updateMatrixWorld(true);
    home.traverse((part) => {
      part.matrixAutoUpdate = false;
    });
  }

  return {
    root,
    /** One room at a time, so that the page stays quick. */
    rooms: house.rooms.map((room) => () => build(room)),
    /** The rain runs down the windows. */
    update(time: number) {
      rainMap.offset.y = (time * 0.7) % 1;
    },
    use({ sky, ridges, lampOff }: Colors) {
      const ctx = view.getContext("2d");
      if (!ctx) return;
      const fade = ctx.createLinearGradient(0, 0, 0, 256);
      fade.addColorStop(0, sky[0]);
      fade.addColorStop(0.6, sky[1]);
      fade.addColorStop(1, sky[2]);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 256, 256);
      // The moon behind the clouds.
      ctx.fillStyle = "#fff0cf";
      for (const [r, strong] of [[60, 0.06], [38, 0.1], [20, lampOff ? 0.8 : 0.66]]) {
        ctx.globalAlpha = strong;
        ctx.beginPath();
        ctx.arc(176, 74, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const [i, high] of [120, 70].entries()) {
        ctx.fillStyle = ridges[i];
        ctx.fill(new Path2D(ridgePath(256, 256, { seed: 11 + i * 18, base: 226 + i * 16, height: high, rough: 0.4 })));
      }
      viewMap.needsUpdate = true;
    },
  };
}
