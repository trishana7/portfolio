// The house in 3D: walls, floors, doors, windows and mirrors. What stands where is in
// house.ts. On the map y goes down; here the same y is z, and up is y.
import * as THREE from "three";

import { ridgePath } from "@/lib/landscape";
import type { Shared } from "@/three/dress";
import { createEcho, IN_MIRROR } from "@/three/mirror";
import { add, framed, fuse, group, limb, moulding, sheet, softDisc, turned, type Vec } from "@/three/shapes";

import { LAMP } from "../canvas";
import type { Paints } from "../paints";
import type { Wall } from "../walls";
import type { Case, Outside } from "./cases";
import type { Colors } from "./colors";
import { createFurniture, createLying } from "./furnish";
import { DOOR, furniture, HIGH, type House, type Room, type RoomName, spotOf, THICK, WIDE } from "./house";
import { createKit, FLAT } from "./kit";
import { LAMP_HIGH, lampsOf, MOON, shineOf } from "./shine";
import { createThing, lying } from "./things";

const PANEL = 37;
/** So close to a room, you see its smallest things. */
const NEAR = 190;
/** Strips along the walls: how far out, how high. */
const SKIRTING: [number, number][] = [[2.6, 0], [2.6, 6.4], [2, 7.2], [2, 8.2], [1, 9.4], [0, 9.8]];
const RAIL: [number, number][] = [[0, -1.4], [1.1, -0.6], [1.4, 0.4], [2.9, 1], [3.2, 2], [2.7, 3], [0, 3.6]];
const CORNICE: [number, number][] = [[0, -10], [0.9, -9.6], [1, -8.2], [2.2, -6.6], [4.2, -4], [5.6, -2.8], [6, -1.6], [7, -1.2], [7, 0]];
const FRAME: [number, number][] = [[0, 0], [0, 1.6], [0.6, 2.6], [1.6, 2.8], [2.2, 1.9], [3, 1.9], [3.6, 1.2]];

type Tints = "cream" | "paint" | "cloth" | "deep" | "knit" | "bold" | "soft";
type Pane = { from: number; to: number; low: number; high: number; out: number; frame: THREE.Material; own: RoomName; oval?: boolean };

/** What the furniture needs from the walls. */
export type WallParts = {
  rug: (home: THREE.Object3D, spot: Wall, material: Tints, border: Tints, star: Tints) => void;
  windowAt: (home: THREE.Object3D, pane: NonNullable<(typeof furniture)[RoomName]["window"]>, curtain?: THREE.Material) => void;
  picture: (side: THREE.Object3D, x: number, wide: number, tall: number, look: number) => void;
  /** A real mirror on something that looks towards +z. */
  glass: (side: THREE.Object3D, pane: Pane) => void;
};

/** A mirror on a wall: where its corners are, and which way it looks. */
export type Glass = { own: RoomName; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; corners: THREE.Vector3[]; facing: THREE.Vector3 };

/** A room that is built. It can stand at any place in any house. */
type Home = {
  root: THREE.Group;
  room: Room;
  /** What it is lit by, which depends on where it stands. */
  look: THREE.Material;
  moon: Shared<THREE.Vector3>;
  lamps: Shared<THREE.Vector3[]>;
  around: Shared<THREE.Color[]>;
  /** Its smallest things, which you only see from nearby. */
  fine?: THREE.Object3D;
  glasses: Glass[];
};

/** All rooms are kept, so that the next house only needs those that it has and no other house had. */
export function createRooms(paints: Paints<Colors>, light: Shared<THREE.Color[]>) {
  const root = new THREE.Group();
  const kit = createKit(paints);
  const { tint, random, shuffle, block, post, ball, spin, panel, knob } = kit;
  const { trim, wood, edge, china, linen, brass, leaves, glow } = kit;
  const ceiling = tint("ceiling", "plaster");
  const boards = [0, 1, 2].map((i) => paints.matt((p) => p.planks[i], { of: "board", mirror: 1 }));
  const halo = softDisc(LAMP, 0.34);
  /** The mirrors of the room that is being built. */
  let panes: Glass[] = [];

  const view = document.createElement("canvas");
  view.width = view.height = 256;
  const viewMap = new THREE.CanvasTexture(view);
  viewMap.colorSpace = THREE.SRGBColorSpace;
  const outside = new THREE.MeshBasicMaterial({ map: viewMap });
  const drops = document.createElement("canvas");
  drops.width = drops.height = 128;
  const rainMap = new THREE.CanvasTexture(drops);
  rainMap.wrapS = rainMap.wrapT = THREE.RepeatWrapping;
  const rain = new THREE.MeshBasicMaterial({ map: rainMap, transparent: true, opacity: 0.5, depthWrite: false });
  /** Rain runs down the windows, or snow falls behind them. */
  function drawWeather(snow: boolean) {
    const wet = drops.getContext("2d");
    if (!wet) return;
    wet.clearRect(0, 0, 128, 128);
    wet.strokeStyle = wet.fillStyle = snow ? "#ffffff" : "#dfe6ff";
    wet.lineCap = "round";
    shuffle(3);
    for (let i = 0; i < 34; i++) {
      const x = random() * 128;
      const y = random() * 128;
      const long = 12 + random() * 10;
      wet.globalAlpha = 0.25 + random() * 0.5;
      wet.lineWidth = 0.8 + random() * 0.8;
      // Twice, so that the picture goes on where it ends.
      for (const up of [0, -128]) {
        wet.beginPath();
        if (snow) wet.ellipse(x, y + up + 4, long * 0.12, long * 0.12, 0, 0, Math.PI * 2);
        wet.moveTo(x, y + up);
        if (snow) wet.fill();
        else {
          wet.lineTo(x - 3, y + up + long);
          wet.stroke();
        }
      }
    }
    rainMap.needsUpdate = true;
  }

  /** A flat piece of wall. Tiles are as large as asked. */
  function plane(side: THREE.Object3D, from: number, to: number, low: number, high: number, material: THREE.Material, tile = 0) {
    const [w, h] = [to - from, high - low];
    const geometry = new THREE.PlaneGeometry(w, h, Math.ceil(w / 13), Math.ceil(h / 13));
    if (tile) {
      const { uv } = geometry.attributes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (from + uv.getX(i) * w) / tile, (low + uv.getY(i) * h) / tile);
      geometry.userData.wrapped = true;
    }
    return add(side, geometry, material, { at: [(from + to) / 2, (low + high) / 2, 0] });
  }

  /** A double door that stands open against the wall. */
  function door(side: THREE.Object3D, middle: number) {
    const leaf = tint("cream", { of: "plain", rough: 1.1 });
    for (const way of [-1, 1]) {
      const from = middle + way * (DOOR.wide / 2 + 7.4) + (way < 0 ? -36 : 0);
      block(side, leaf, { x: from, y: 3.4, w: 36, h: 2.8 }, 1, DOOR.tall - 1);
      panel(side, leaf, from + 5, from + 31, 9, 40, 6.2, 1.2);
      panel(side, leaf, from + 5, from + 31, 47, 95, 6.2, 1.2);
      const outer = from + (way < 0 ? 3 : 33);
      block(side, brass, { x: outer - 1.6, y: 6, w: 3.2, h: 0.5 }, 38.6, 49);
      knob(side, outer, 44, 6.4, 1.7);
      for (const z of [14, 88]) post(side, brass, from + (way < 0 ? 36.4 : -0.4), 5.6, 0.7, z, z + 7);
    }
  }

  /** A wall from its left end to its right end, as you see it from inside. Doors are gaps. */
  function wall(home: THREE.Object3D, at: Vec, turn: number, long: number, doors: number[], upper: THREE.Material, lower: THREE.Material, tile = 0) {
    const side = group(home, at);
    side.rotation.y = turn;
    const strip = (from: number, to: number, profile: [number, number][], high: number, material: THREE.Material) =>
      add(side, moulding(profile, to - from, Math.ceil((to - from) / 24)), material, { at: [from, high, 0] });
    let from = 0;
    for (const door of [...doors, long + DOOR.wide]) {
      const to = Math.min(long, door - DOOR.wide / 2);
      plane(side, from, to, PANEL, HIGH, upper);
      plane(side, from, to, 0, PANEL, lower, tile);
      strip(from, to, RAIL, PANEL, tile ? trim : edge);
      strip(from, to, SKIRTING, 0, tile ? trim : edge);
      const count = tile ? 0 : Math.max(1, Math.round((to - from) / 36));
      for (let i = 0; i < count; i++) {
        const wide = (to - from) / count;
        panel(side, lower, from + i * wide + 3.4, from + (i + 1) * wide - 3.4, 13, PANEL - 4.4, 0);
      }
      from = door + DOOR.wide / 2;
    }
    strip(0, long, CORNICE, HIGH, trim);
    for (const door of doors) {
      const [left, right] = [door - DOOR.wide / 2, door + DOOR.wide / 2];
      plane(side, left, right, DOOR.tall, HIGH, upper);
      // A frame with grooves, and a rose in each corner.
      for (const x of [left - 7, right]) {
        block(side, trim, { x, y: 0, w: 7, h: 2 }, 0, DOOR.tall);
        for (const dx of [1.2, 3.5, 5.8]) limb(side, [x + dx, 10, 2], [x + dx, DOOR.tall - 1, 2], 0.55, trim);
        block(side, trim, { x: x - 0.6, y: 0, w: 8.2, h: 3.4 }, 0, 10.4);
        block(side, trim, { x: x - 0.6, y: 0, w: 8.2, h: 3.4 }, DOOR.tall, DOOR.tall + 8.2);
        add(side, turned([[3, 0], [2.8, 0.7], [2, 0.3], [1.3, 0.4], [0.9, 1.1], [0, 1.2]], 16), trim, { at: [x + 3.5, DOOR.tall + 4.1, 3.3], turn: [Math.PI / 2, 0, 0] });
      }
      block(side, trim, { x: left, y: 0, w: DOOR.wide, h: 2 }, DOOR.tall, DOOR.tall + 7);
      for (const z of [1.2, 3.5, 5.8]) limb(side, [left + 1, DOOR.tall + z, 2], [right - 1, DOOR.tall + z, 2], 0.55, trim);
    }
    return side;
  }

  /** Boards, or tiles in two colours. Both are polished. */
  function floor(home: THREE.Object3D, w: number, h: number, tiles?: THREE.Material[]) {
    if (tiles) {
      const size = 20;
      const tile = new THREE.PlaneGeometry(size, size, 2, 2).rotateX(FLAT);
      tile.userData.wrapped = true;
      for (let x = 0; x < w / size; x++) {
        for (let y = 0; y < h / size; y++) add(home, tile, tiles[(x + y) % 2], { at: [x * size + 10, 0, y * size + 10] });
      }
      return;
    }
    const wide = 13;
    for (let y = 0; y < h; y += wide) {
      const deepness = Math.min(wide, h - y);
      for (let x = -random() * 90; x < w; ) {
        const long = 66 + random() * 58;
        const left = Math.max(0, x);
        const right = Math.min(w, x + long);
        x += long;
        if (right - left < 1) continue;
        const board = new THREE.PlaneGeometry(right - left, deepness, Math.ceil((right - left) / 12), 1).rotateX(FLAT);
        // The sheet shows one board, from its start.
        const { uv } = board.attributes;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.001 + (uv.getX(i) * (right - left)) / 128, uv.getY(i));
        board.userData.wrapped = true;
        add(home, board, boards[Math.floor(random() * 3)], { at: [(left + right) / 2, 0, y + deepness / 2] });
      }
    }
  }

  function hang(home: THREE.Object3D, x: number, y: number, shade: THREE.Material) {
    // A plaster rose under the ceiling. Its profile goes down.
    add(home, turned([[0, -4.4], [3.4, -4.2], [4.6, -3], [8, -2.6], [10, -3.6], [12, -2.4], [17, -1.8], [19, -2.8], [21, -2.4], [22, 0]], 40), trim, { at: [x, HIGH, y] });
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      ball(home, trim, [x + Math.cos(turn) * 14.6, HIGH - 1.8, y + Math.sin(turn) * 14.6], 1.9, [1, 0.6, 1]);
    }
    for (let i = 0; i < 8; i++) {
      add(home, new THREE.TorusGeometry(1.05, 0.28, 5, 10).scale(0.75, 1.25, 1).rotateY((i % 2) * (Math.PI / 2)), brass, { at: [x, LAMP_HIGH + 11 + i * 2.1, y] });
    }
    spin(home, brass, x, LAMP_HIGH + 7.6, y, [[4.4, 0], [4.2, 0.8], [1.6, 1.4], [1, 2.6], [0, 3]], 18);
    add(home, turned([[15.4, 0], [15.6, 0.5], [11, 4.4], [6.4, 7], [4.2, 8.8], [4.2, 9.4]], 30), shade, { at: [x, LAMP_HIGH - 1.6, y] });
    add(home, turned([[4, 9.2], [6.2, 6.8], [10.8, 4.2], [15.2, 0]], 30), glow, { at: [x, LAMP_HIGH - 1.6, y], shadow: false });
    add(home, new THREE.TorusGeometry(15.4, 0.42, 6, 36).rotateX(Math.PI / 2), brass, { at: [x, LAMP_HIGH - 1.5, y] });
    for (let i = 0; i < 18; i++) {
      const turn = (i / 18) * Math.PI * 2;
      ball(home, brass, [x + Math.cos(turn) * 15.2, LAMP_HIGH - 3, y + Math.sin(turn) * 15.2], 0.62);
    }
    ball(home, glow, [x, LAMP_HIGH + 1, y], 4.2);
    const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo.map, color: LAMP, opacity: 0.32, transparent: true, depthWrite: false }));
    light.position.set(x, LAMP_HIGH, y);
    light.scale.setScalar(86);
    home.add(light);
  }

  const windowAt: WallParts["windowAt"] = (home, { x, w, low, tall }, curtain) => {
    const high = tall - low;
    const at: Vec = [x, low + high / 2, 0.7];
    /** A sheet that shows a part of a picture: from one corner, this wide and this high. */
    const pane = (left: number, bottom: number, wide: number, up: number) => {
      const plane = new THREE.PlaneGeometry(w, high);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, left + uv.getX(i) * wide, bottom + uv.getY(i) * up);
      return plane;
    };
    const [wide, up] = [Math.min(1, w / high), Math.min(1, high / w)];
    add(home, pane((1 - wide) * 0.8, (1 - up) * 0.4, wide, up), outside, { at, shadow: false });
    add(home, pane(0, 0, w / 60, high / 60), rain, { at: [x, at[1], 1.1], shadow: false });
    add(home, framed(w + 11, high + 11, [[0, 0], [0, 3], [1, 4.2], [2.6, 4.2], [3.4, 3.2], [4.6, 3.2], [5.6, 0.8]], true), trim, { at: [x, low + high / 2, 0] });
    const bar = (from: number, to: number, down: number, up: number, thick: number) =>
      block(home, trim, { x: from, y: 0, w: to - from, h: thick }, down, up);
    const [left, right] = [x - w / 2, x + w / 2];
    // The sill, with a strip under it.
    bar(left - 9, right + 9, low - 6.4, low - 4, 10);
    add(home, moulding([[1, -4], [2.4, -3.4], [3, -1.6], [6, -0.4], [6, 0]], w + 14, 6), trim, { at: [left - 7, low - 6.2, 0] });
    bar(left, right, low + high * 0.6 - 1.1, low + high * 0.6 + 1.1, 3);
    const panes = Math.max(2, Math.round(w / 34));
    for (let i = 1; i < panes; i++) bar(left + (w * i) / panes - 1, left + (w * i) / panes + 1, low, tall, 2.6);
    spin(home, brass, x, low + high * 0.6 + 1, 2.4, [[1.4, 0], [1.4, 0.6], [0.5, 1], [0.5, 2], [1, 2.6], [0, 3.2]], 12);
    if (!curtain) return;
    limb(home, [left - 20, tall + 8, 8], [right + 20, tall + 8, 8], 1, brass);
    for (const side of [-1, 1]) {
      spin(home, brass, x + side * (w / 2 + 20), tall + 5.6, 8, [[0, 0], [1.8, 1], [2.4, 2.6], [1.6, 4.2], [0, 5]], 14);
      const [outer, inner] = [w / 2 + 17, w / 2 - 5];
      const bottom = low - 24;
      // It hangs in folds, and a band holds it to the side.
      const band = 0.42;
      add(home, sheet((u, v) => {
        const near = Math.exp(-(((v - band) / 0.24) ** 2));
        const across = side < 0 ? 1 - u : u;
        const from = inner + near * 11 + (v < band ? 4 : 0) * (1 - near);
        const fold = Math.cos(across * Math.PI * 11);
        return [x + side * (from + (outer - from) * across), bottom + v * (tall + 7 - bottom), 7.4 + fold * (2 - near * 1.1) - near * 1.4];
      }, 40, 16), curtain);
      limb(home, [x + side * (inner + 10), bottom + (tall + 7 - bottom) * band, 9.6], [x + side * (outer - 1.5), bottom + (tall + 7 - bottom) * band + 1.6, 9.2], 0.7, brass);
      for (let i = 0; i < 6; i++) {
        add(home, new THREE.TorusGeometry(1.7, 0.32, 6, 14).rotateY(Math.PI / 2), brass, { at: [x + side * (inner + 1 + ((outer - inner - 2) * i) / 5), tall + 7.6, 8] });
      }
    }
  };

  const rug: WallParts["rug"] = (home, { x, y, w, h }, material, border, star) => {
    const parts = (long: number) => Math.ceil(long / 11);
    const [main, second, third] = [material, border, star].map((name) => tint(name, "rug"));
    const layer = (inset: number, high: number, look: THREE.Material) =>
      add(home, new THREE.PlaneGeometry(w - inset * 2, h - inset * 2, parts(w), parts(h)).rotateX(FLAT), look, { at: [x + w / 2, high, y + h / 2] });
    layer(0, 0.6, second);
    layer(2.6, 0.75, main);
    layer(9.4, 0.9, second);
    layer(10.6, 1.05, third);
    layer(13, 1.2, second);
    layer(14.2, 1.35, main);
    /** Many flat squares that stand on a corner, in one shape. */
    const stars = (spots: [number, number, number, number][], high: number, look: THREE.Material) => {
      const positions = spots.flatMap(([cx, cy, rx, ry]) => {
        const corners = [[-rx, 0], [0, ry], [rx, 0], [0, -ry]].map(([dx, dy]) => [cx + dx, high, cy + dy]);
        return [0, 1, 2, 0, 2, 3].flatMap((i) => corners[i]);
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.computeVertexNormals();
      add(home, geometry, look);
    };
    const along = (long: number) => Math.round(long / 9);
    const small: [number, number, number, number][] = [];
    for (let i = 0; i <= along(w - 12); i++) for (const at of [y + 6, y + h - 6]) small.push([x + 6 + (i * (w - 12)) / along(w - 12), at, 2.4, 2.4]);
    for (let i = 1; i < along(h - 12); i++) for (const at of [x + 6, x + w - 6]) small.push([at, y + 6 + (i * (h - 12)) / along(h - 12), 2.4, 2.4]);
    stars(small, 0.95, third);
    // Large ones along the middle.
    const [cx, cy] = [x + w / 2, y + h / 2];
    const short = Math.min(w, h) / 2 - 18;
    const count = w > h * 3 ? Math.round(w / 110) : 1;
    for (const [grow, high, look] of [[1, 1.5, second], [0.88, 1.65, third], [0.62, 1.8, second], [0.52, 1.95, main], [0.2, 2.1, second]] as const) {
      const wide = count > 1 ? short * 1.5 : Math.min(short * 1.25, w / 2 - 20);
      stars(Array.from({ length: count }, (_, i) => [x + (w * (i + 0.5)) / count, cy, wide * grow, short * grow]), high, look);
    }
    const quarter = Math.min(w, h) * 0.075;
    stars([-1, 1].flatMap((dx) => [-1, 1].map((dy): [number, number, number, number] => [cx + dx * (w / 2 - 15 - quarter * 1.4), cy + dy * (h / 2 - 15 - quarter * 1.4), quarter, quarter])), 1.5, third);
    // A fringe at both short ends.
    const positions: number[] = [];
    const wideWay = w > h;
    for (let at = 0.8; at < (wideWay ? h : w) - 0.8; at += 1.7) {
      for (const end of [0, 1]) {
        const lean = (random() - 0.5) * 1.6;
        const [near, far] = end ? [(wideWay ? w : h) - 0.3, (wideWay ? w : h) + 4.6] : [0.3, -4.6];
        const spots = [[near, at], [near, at + 0.9], [far, at + 0.6 + lean], [far, at + 0.1 + lean]];
        const order = (end === 1) === wideWay ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const i of order) {
          const [a, b] = spots[i];
          positions.push(x + (wideWay ? a : b), 0.5, y + (wideWay ? b : a));
        }
      }
    }
    const fringe = new THREE.BufferGeometry();
    fringe.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    fringe.computeVertexNormals();
    add(home, fringe, linen);
  };

  const picture: WallParts["picture"] = (side, x, wide, tall, look) => {
    const low = 66;
    add(side, framed(wide + 7.2, tall + 7.2, FRAME, true), brass, { at: [x, low + tall / 2, 0] });
    const skies = (["soft", "bold", "cloth", "knit"] as const).map((name) => tint(name, { of: "cloth", rough: 0.8 }));
    add(side, new THREE.PlaneGeometry(wide, tall), skies[look % 4], { at: [x, low + tall / 2, 0.9] });
    const peak = (from: number, to: number, high: number, near: number, material: THREE.Material) => {
      const steps = 14;
      const shape = new THREE.Shape([
        new THREE.Vector2(from * wide, 0),
        new THREE.Vector2(to * wide, 0),
        ...Array.from({ length: steps - 1 }, (_, i) => {
          const share = 1 - (i + 1) / steps;
          const up = 1 - Math.abs(share - 0.5) * 2;
          const rough = Math.sin((i + look) * 2.3) * 0.05 * (up > 0.05 ? 1 : 0);
          return new THREE.Vector2((from + (to - from) * share) * wide, (up + rough) * high * tall);
        }),
      ]);
      add(side, new THREE.ShapeGeometry(shape), material, { at: [x, low, near] });
    };
    const oil = (name: "deep" | "wood") => tint(name, { of: "cloth", rough: 0.8 });
    // The same mountains every time. They are copies, after all.
    add(side, new THREE.CircleGeometry(tall * 0.09, 20), china, { at: [x + wide * 0.24, low + tall * 0.76, 1] });
    peak(-0.5, 0.2, 0.78, 1.05, oil("deep"));
    peak(-0.12, 0.5, 0.58, 1.1, oil("wood"));
    peak(-0.5, 0.5, 0.2, 1.15, leaves[2]);
    // A cord from a nail, and a small sign.
    for (const way of [-1, 1]) limb(side, [x + way * wide * 0.36, low + tall + 3, 0.6], [x, low + tall + 10, 0.6], 0.2, brass);
    block(side, brass, { x: x - 4, y: 0.6, w: 8, h: 2.4 }, low - 3.2, low - 1);
  };

  const glass: WallParts["glass"] = (side, { from, to, low, high, out, frame, own, oval }) => {
    const [x, y, w, h] = [(from + to) / 2, (low + high) / 2, to - from, high - low];
    let geometry: THREE.BufferGeometry;
    if (oval) {
      add(side, new THREE.TorusGeometry(1, 0.11, 10, 48), frame, { at: [x, y, out], scale: [w / 2 + 0.6, h / 2 + 0.6, 12] });
      add(side, new THREE.TorusGeometry(1, 0.035, 8, 48), frame, { at: [x, y, out + 0.5], scale: [w / 2 + 2.8, h / 2 + 2.8, 14] });
      ball(side, frame, [x, high + 3, out], 2, [1.6, 1, 0.6]);
      geometry = new THREE.CircleGeometry(1, 48).scale(w / 2, h / 2, 1);
    } else {
      block(side, frame, { x: from, y: out - 1.4, w, h: 1.2 }, low, high);
      add(side, framed(w, h, [[0, 0], [0, 1.2], [0.6, 1.8], [2, 1.8], [2.6, 0.6]], true), frame, { at: [x, y, out - 0.4] });
      geometry = new THREE.PlaneGeometry(w - 4, h - 4);
    }
    const material = new THREE.ShaderMaterial({
      uniforms: { picture: { value: null }, matrix: { value: null } },
      vertexShader: /* glsl */ `
        uniform mat4 matrix;
        varying vec4 vAt;
        void main() {
          vec4 place = modelMatrix * vec4(position, 1.);
          vAt = matrix * place;
          gl_Position = projectionMatrix * viewMatrix * place;
        }`,
      // Old glass is a little dark and warm.
      fragmentShader: /* glsl */ `
        uniform sampler2D picture;
        varying vec4 vAt;
        void main() {
          gl_FragColor = vec4(texture2D(picture, vAt.xy / vAt.w).rgb * vec3(.93, .92, .88) + vec3(.012, .012, .016), 1.);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = add(side, geometry, material, { at: [x, y, out], shadow: false }) as Glass["mesh"];
    mesh.userData = { w, h };
    panes.push({ own, mesh, corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => new THREE.Vector3((dx * w) / 2, (dy * h) / 2, 0)), facing: new THREE.Vector3(0, 0, 1) });
  };

  const furnish = createFurniture(kit, { rug, windowAt, picture, glass });
  const lamps: Record<RoomName, THREE.Material> = {
    kitchen: tint("paint", { of: "plain", rough: 0.6 }),
    library: kit.plain("#4c7355", { of: "plain", rough: 0.4 }),
    bedroom: tint("knit", "cloth"),
    "music room": tint("bold", "cloth"),
    bathroom: china,
    "garden room": edge,
    hall: tint("cloth", "cloth"),
    "boat room": tint("paint", { of: "metal", rough: 1.1 }),
    "dining room": tint("cream", "cloth"),
    office: kit.plain("#4c7355", { of: "plain", rough: 0.4 }),
    "tea room": tint("soft", { of: "paper", rough: 1.2 }),
  };
  const curtains: Partial<Record<RoomName, THREE.Material>> = {
    kitchen: tint("cloth", "cloth"),
    library: tint("paint", "cloth"),
    bedroom: tint("soft", "cloth"),
    "music room": tint("deep", "cloth"),
    bathroom: linen,
    "dining room": tint("bold", "cloth"),
    office: tint("deep", "cloth"),
    "tea room": tint("knit", "cloth"),
  };
  const glazed = (color: string) => kit.plain(color, { of: "tile", mirror: 1 });
  const floors: Partial<Record<RoomName, THREE.Material[]>> = {
    kitchen: [glazed("#fbf6ee"), tint("paint", { of: "tile", mirror: 1 })],
    bathroom: [glazed("#fbf6ee"), tint("soft", { of: "tile", mirror: 1 })],
    "garden room": [glazed("#d9c3a0"), glazed("#c5a984")],
    "tea room": [glazed("#e6d8bd"), glazed("#a9b58c")],
  };

  const homes = new Map<RoomName, Home>();
  /** Clues that you can see, and whoever lies on the floor. Every case has its own. */
  const extras = new Map<THREE.Group, RoomName>();
  let now: { house: House; outside: Outside } | undefined;
  const echo = createEcho({ baked: true, light });

  /** Builds a room at the origin. */
  async function build(room: Room, rest: () => Promise<void>) {
    const { name, w, h } = room;
    const home = new THREE.Group();
    home.userData = { w };
    shuffle(name.length * 31 + name.charCodeAt(0));
    panes = [];
    const papered = ["hall", "library", "bedroom", "music room", "dining room", "office"].includes(name);
    const upper = paints.matt((p) => p.walls[name], papered ? "wallpaper" : "plaster");
    const tiled = name === "bathroom" || name === "kitchen";
    const lower = tiled ? tint("cream", "tile") : wood;
    const inHall = name === "hall";
    const doors = inHall ? [0, 1, 2].map((i) => i * (WIDE + THICK) + WIDE / 2) : [];
    const tile = tiled ? 9.25 : 0;
    wall(home, [0, 0, 0], 0, w, doors, upper, lower, tile);
    const front = wall(home, [w, 0, h], Math.PI, w, inHall ? doors : [w / 2], upper, lower, tile);
    if (!inHall) door(front, w / 2);
    wall(home, [0, 0, h], Math.PI / 2, h, [], upper, lower, tile);
    wall(home, [w, 0, 0], FLAT, h, [], upper, lower, tile);
    await rest();
    floor(home, w, h, floors[name]);
    add(home, new THREE.PlaneGeometry(w, h, Math.ceil(w / 20), Math.ceil(h / 20)).rotateX(Math.PI / 2), ceiling, { at: [w / 2, HIGH, h / 2] });
    if (inHall) {
      // The walls are thick, which you see in the doorways.
      for (const door of doors) {
        for (const back of [-THICK, h]) {
          const left = door - DOOR.wide / 2;
          block(home, trim, { x: left - 2, y: back, w: 3, h: THICK }, 0, DOOR.tall);
          block(home, trim, { x: left + DOOR.wide - 1, y: back, w: 3, h: THICK }, 0, DOOR.tall);
          block(home, trim, { x: left, y: back, w: DOOR.wide, h: THICK }, DOOR.tall - 1, DOOR.tall + 2);
          block(home, edge, { x: left, y: back, w: DOOR.wide, h: THICK }, -1, 0.5);
        }
      }
    }
    for (const lamp of lampsOf(room)) hang(home, lamp.x, lamp.y, lamps[name]);
    const pane = furniture[name].window;
    if (pane) windowAt(home, pane, curtains[name]);
    await rest();
    furnish[name](home);
    await rest();

    const around = { value: [0, 1, 2].map(() => new THREE.Color()) };
    const moon = { value: new THREE.Vector3() };
    const lamps3 = { value: [0, 1, 2].map(() => new THREE.Vector3()) };
    const look = paints.inside({ light, moon, lamps: lamps3 }, around);
    const fine = await paints.joinRoom(home, { shine: shineOf(room), look, echo }, rest);
    fuse(home, { moving: fine && [fine] });
    // Only the lamps, the rain and the mirrors are still on their own. Nothing here moves.
    settle(home);
    homes.set(name, { root: home, room, look, moon, lamps: lamps3, around, fine, glasses: panes });
  }

  /** From here on, nothing moves in there. */
  function settle(part: THREE.Object3D) {
    part.updateMatrixWorld(true);
    part.traverse((child) => {
      child.matrixAutoUpdate = false;
      if (child instanceof THREE.Sprite || (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial)) child.layers.enable(IN_MIRROR);
    });
  }

  /** Puts a room where this house has it. */
  function place(home: Home, room: Room) {
    const { root: part, moon, lamps: hung, glasses } = home;
    const { x, y, w, h, turned: around } = room;
    home.room = room;
    part.position.set(around ? x + w : x, 0, around ? y + h : y);
    part.rotation.y = around ? Math.PI : 0;
    root.add(part);
    part.updateMatrix();
    part.updateMatrixWorld(true);
    const way = around ? -1 : 1;
    moon.value.set(MOON.x * way, MOON.z, MOON.y * way);
    const lights = lampsOf(room);
    hung.value.forEach((spot, i) => {
      const lamp = lights[i] ?? lights[0];
      part.localToWorld(spot.set(lamp.x, LAMP_HIGH - 6, lamp.y));
    });
    for (const { mesh, corners, facing } of glasses) {
      const { w: wide, h: high } = mesh.userData as { w: number; h: number };
      corners.forEach((corner, i) => mesh.localToWorld(corner.set(((i === 1 || i === 2 ? 1 : -1) * wide) / 2, ((i > 1 ? 1 : -1) * high) / 2, 0)));
      facing.set(0, 0, 1).transformDirection(mesh.matrixWorld);
    }
  }

  /** Puts the clues that you can see, and the victim, into their rooms. */
  function lay({ things }: Case, house: House) {
    for (const part of extras.keys()) {
      paints.forget(part);
      part.removeFromParent();
    }
    extras.clear();
    const [{ at: victim }] = things;
    for (const [name, { room, root: home, look }] of homes) {
      if (!house.rooms.includes(room)) continue;
      const extra = new THREE.Group();
      if ("room" in victim && victim.room === name) {
        const { x, y } = furniture[name].spots[victim.spot];
        const lying = createLying(kit);
        lying.position.set(x, 0, y);
        extra.add(lying);
      }
      for (const clue of things) {
        const { at } = clue;
        const how = lying[clue.model];
        if (!how || ("room" in at ? at.room !== name : name !== "hall")) continue;
        const thing = createThing(paints, clue);
        if ("room" in at) {
          const spot = furniture[name].spots[at.spot];
          // Nothing is put down where somebody lies.
          if (at.spot === "floor") continue;
          thing.position.set(spot.x, spot.z + how.lift, spot.y);
        } else {
          const spot = spotOf(house, at);
          const front = spot.y > room.y + room.h / 2;
          thing.position.set(spot.x - room.x, spot.z + how.lift, spot.y - room.y + (front ? 1.6 : -1.6));
          if (front) thing.rotation.y = Math.PI;
        }
        const holder = group(thing);
        for (const part of [...thing.children]) if (part !== holder) holder.add(part);
        holder.rotation.set(...how.turn);
        holder.scale.setScalar(how.size ?? 1);
        extra.add(thing);
      }
      if (extra.children.length === 0) continue;
      // Lit like the room, in the measures of the room. That is why this is done before it gets its place.
      extra.updateMatrixWorld(true);
      paints.joinIn(extra, { shine: shineOf(room), look, echo });
      home.add(extra);
      settle(extra);
      extras.set(extra, name);
    }
  }

  return {
    root,
    glasses: () => now?.house.rooms.flatMap(({ name }) => homes.get(name)?.glasses ?? []) ?? [],
    /** Builds the rooms of this house that were never needed before. The page gets a turn in between. */
    async build({ rooms }: House, rest: () => Promise<void>, ready: (part: THREE.Object3D) => void) {
      for (const room of rooms) {
        if (homes.has(room.name)) continue;
        await build(room, rest);
        ready(homes.get(room.name)!.root);
      }
    },
    /** Puts the house of this case together. */
    arrange(story: Case, house: House) {
      for (const { root: part } of homes.values()) part.removeFromParent();
      for (const room of house.rooms) place(homes.get(room.name)!, room);
      lay(story, house);
      now = { house, outside: story.outside };
      drawWeather(story.outside === "snow");
    },
    /** Only draws the rooms that can be seen, and small things only from nearby. */
    show(names: Set<RoomName>, eye: THREE.Vector3) {
      for (const { name, x, y, w, h } of now?.house.rooms ?? []) {
        const { root: home, fine } = homes.get(name)!;
        home.visible = names.has(name);
        if (fine) fine.visible = Math.hypot(Math.max(x - eye.x, 0, eye.x - x - w), Math.max(y - eye.z, 0, eye.z - y - h)) < NEAR;
      }
    },
    /** The rain runs down the windows. */
    update(time: number) {
      const snow = now?.outside === "snow";
      rainMap.offset.y = (time * (snow ? 0.12 : 0.7)) % 1;
      rainMap.offset.x = snow ? Math.sin(time * 0.5) * 0.05 : 0;
    },
    use({ walls, planks, ceiling: top, sky, ridges, lampOff }: Colors) {
      const outside = now?.outside ?? "hills";
      const [everywhere, lamp] = light.value;
      const bright = everywhere.clone().add(lamp.clone().multiplyScalar(0.42));
      for (const [name, { around }] of homes) {
        const [below, beside, above] = around.value;
        below.set(planks[1]).multiply(bright).multiplyScalar(0.5);
        beside.set(walls[name]).multiply(bright).multiplyScalar(0.8);
        above.set(top).multiply(bright).multiplyScalar(1.05);
      }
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
      drawOutside(ctx, outside, { far: ridges[0], near: ridges[1], sky: sky[2] });
      viewMap.needsUpdate = true;
    },
  };
}

/** What is in front of the mountains: a lake, rows of tea, snow or a town. */
function drawOutside(ctx: CanvasRenderingContext2D, outside: Outside, { far, near, sky }: { far: string; near: string; sky: string }) {
  if (outside === "lake") {
    const water = ctx.createLinearGradient(0, 196, 0, 256);
    water.addColorStop(0, sky);
    water.addColorStop(1, far);
    ctx.fillStyle = water;
    ctx.fillRect(0, 196, 256, 60);
    // The moon on the water.
    ctx.fillStyle = "#fff0cf";
    for (let i = 0; i < 12; i++) {
      ctx.globalAlpha = 0.5 - i * 0.03;
      const wide = 10 + ((i * 7) % 5) * 5;
      ctx.fillRect(176 - wide / 2 + Math.sin(i * 2.1) * 4, 199 + i * 4.6, wide, 1.6);
    }
  } else if (outside === "garden") {
    for (let row = 0; row < 5; row++) {
      ctx.fillStyle = row % 2 ? "#3f5f45" : "#4d7150";
      for (let i = -1; i < 12 - row; i++) {
        const r = 9 + row * 3.4;
        ctx.beginPath();
        ctx.ellipse(i * r * 2 + (row % 2) * r, 204 + row * 13, r * 1.08, r * 0.8, 0, Math.PI, 0);
        ctx.fill();
      }
    }
  } else if (outside === "snow") {
    ctx.fillStyle = "#dfe7f5";
    ctx.fill(new Path2D(ridgePath(256, 256, { seed: 5, base: 236, height: 34, rough: 0.15 })));
    ctx.fillStyle = near;
    for (const [x, tall] of [[28, 62], [52, 44], [214, 54], [238, 72]]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x, 238 - tall + i * tall * 0.2);
        ctx.lineTo(x - tall * (0.14 + i * 0.07), 238 - tall * (0.62 - i * 0.26));
        ctx.lineTo(x + tall * (0.14 + i * 0.07), 238 - tall * (0.62 - i * 0.26));
        ctx.fill();
      }
    }
  } else if (outside === "town") {
    for (let i = 0; i < 9; i++) {
      const [x, tall] = [i * 30 - 6, 58 + ((i * 37) % 5) * 15];
      ctx.fillStyle = i % 2 ? far : near;
      ctx.fillRect(x, 256 - tall, 31, tall);
      ctx.fillStyle = LAMP;
      for (let n = 0; n < 14; n++) {
        if ((n * 5 + i * 3) % 4 > 1) continue;
        ctx.fillRect(x + 5 + (n % 3) * 8, 262 - tall + Math.floor(n / 3) * 13, 4, 6);
      }
    }
  }
  ctx.globalAlpha = 1;
}
