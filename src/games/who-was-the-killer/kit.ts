// What the rooms are put together from: materials, and parts such as legs, panels and
// cushions. On the map y goes down; here the same y is z, and up is y.
import * as THREE from "three";

import { seededRandom } from "@/lib/random";
import { add, cushion, framed, frond, group, limb, softBox, turned, type Vec } from "@/three/shapes";
import type { Made } from "@/three/surfaces";

import { LAMP } from "../canvas";
import type { Paints } from "../paints";
import type { Wall } from "../walls";
import type { Colors } from "./colors";

const BRASS = "#d9a94e";
export const FLAT = -Math.PI / 2;

/** The names of the colours that things in the house can have. */
type Tint = "cream" | "ceiling" | "wood" | "edge" | "dark" | "cloth" | "paint" | "soft" | "deep" | "knit" | "bold";

/** How the front of a door or a drawer is cut: how far in, how high. */
const FIELD: [number, number][] = [[0, 0], [0.7, 0.9], [1.5, 0.9], [2.1, 0.1], [3.2, 0.1], [5.4, 1]];
const PLATE: [number, number][] = [[0, 0], [0, 1], [0.5, 1.4], [2.2, 1.4], [2.7, 0.7]];

export function createKit(paints: Paints<Colors>) {
  let next = seededRandom(7);
  const random = () => next();
  /** A room looks the same every time, whatever was built before it. */
  const shuffle = (seed: number) => {
    next = seededRandom(seed);
  };
  const known = new Map<string, THREE.Material>();

  /** A colour of the theme, on something. */
  function tint(name: Tint, made: Made) {
    const key = `${name} ${JSON.stringify(made)}`;
    const material = known.get(key) ?? paints.matt((p) => p[name], made);
    known.set(key, material);
    return material;
  }

  const looks = {
    trim: tint("cream", "plain"),
    wood: tint("wood", "wood"),
    edge: tint("edge", "wood"),
    dark: tint("dark", "wood"),
    china: paints.plain("#fbf6ee", { of: "plain", rough: 0.3 }),
    linen: paints.plain("#fbf6ee", "cloth"),
    paper: paints.plain("#fbf6ee", "paper"),
    ebony: paints.plain("#2e2838", { of: "plain", rough: 0.45 }),
    iron: paints.plain("#3a3644", { of: "metal", rough: 1.9 }),
    steel: paints.plain("#c3c8d2", "metal"),
    brass: paints.plain(BRASS, "metal"),
    soil: paints.plain("#4a3027", "rug"),
    leaves: ["#5f8a63", "#7aa277", "#4c7355"].map((color) => paints.plain(color, "leaf")),
    glow: paints.glow(LAMP),
  };
  const { wood, brass, leaves, paper, soil } = looks;

  /** A box over a piece of the floor, from low to high. Large ones have more corners, for the light. */
  function block(parent: THREE.Object3D, material: THREE.Material, { x, y, w, h }: Wall, low: number, high: number, turn?: Vec) {
    const parts = (long: number) => Math.max(1, Math.ceil(long / 26));
    const tall = high - low;
    const soft = Math.min(0.7, Math.min(w, h, tall) * 0.22);
    return add(parent, softBox(w, tall, h, soft, [parts(w), parts(tall), parts(h)]), material, {
      at: [x + w / 2, low + tall / 2, y + h / 2],
      turn,
    });
  }
  /** The same, but soft all over. */
  function pillow(parent: THREE.Object3D, material: THREE.Material, { x, y, w, h }: Wall, low: number, high: number, radius = 5, swell = 0) {
    return add(parent, cushion(w, high - low, h, radius, swell), material, { at: [x + w / 2, (low + high) / 2, y + h / 2] });
  }
  function post(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, r: number, low: number, high: number, top = r) {
    const sides = Math.max(10, Math.min(28, Math.round(8 + r * 1.4)));
    return add(parent, new THREE.CylinderGeometry(top, r, high - low, sides), material, { at: [x, (low + high) / 2, y] });
  }
  function ball(parent: THREE.Object3D, material: THREE.Material, at: Vec, r: number, scale?: Vec) {
    const [around, down] = r < 0.8 ? [6, 4] : r < 2 ? [8, 5] : [18, 12];
    return add(parent, new THREE.SphereGeometry(r, around, down), material, { at, scale });
  }
  /** Something round with a profile: how thick, how high. */
  function spin(parent: THREE.Object3D, material: THREE.Material, x: number, low: number, y: number, profile: [number, number][], sides = 18) {
    return add(parent, turned(profile, sides), material, { at: [x, low, y] });
  }

  /** A turned leg, with rings and a round foot. */
  function leg(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, r: number, high: number) {
    const [a, b] = [r, high];
    spin(parent, material, x, 0, y, [
      [0, 0], [a * 0.7, 0.05], [a * 0.95, b * 0.04], [a * 0.6, b * 0.09], [a * 0.62, b * 0.13], [a * 0.95, b * 0.45],
      [a * 1.15, b * 0.58], [a * 0.7, b * 0.68], [a * 1.2, b * 0.72], [a * 0.75, b * 0.77], [a * 1.1, b * 0.84], [a * 1.1, b],
    ], 10);
  }

  /** A cut panel on something that looks towards +z. Out is where its surface is. */
  function panel(parent: THREE.Object3D, material: THREE.Material, from: number, to: number, low: number, high: number, out: number, scale = 1) {
    return add(parent, framed(to - from, high - low, FIELD.map(([into, up]) => [into * scale, up * scale])), material, {
      at: [(from + to) / 2, (low + high) / 2, out],
    });
  }

  /** The front of a drawer or a cupboard, which looks towards +z, with what you pull it with. */
  function drawer(parent: THREE.Object3D, material: THREE.Material, from: number, to: number, low: number, high: number, out: number, pull: "knob" | "bar" | "none" = "knob") {
    add(parent, framed(to - from, high - low, PLATE), material, { at: [(from + to) / 2, (low + high) / 2, out] });
    const [x, z] = [(from + to) / 2, (low + high) / 2];
    if (pull === "knob") knob(parent, x, z, out + 0.7);
    if (pull === "bar") {
      const wide = Math.min(5, (to - from) * 0.2);
      limb(parent, [x - wide, z + 0.6, out + 2.6], [x + wide, z + 0.6, out + 2.6], 0.42, brass);
      for (const side of [-1, 1]) limb(parent, [x + side * wide * 0.8, z + 0.6, out + 0.6], [x + side * wide * 0.8, z + 0.6, out + 2.6], 0.36, brass);
    }
  }
  function knob(parent: THREE.Object3D, x: number, high: number, out: number, r = 1.2) {
    add(parent, turned([[r * 0.95, 0], [r * 0.95, 0.3], [r * 0.4, 0.5], [r * 0.4, 1.1], [r, 1.6], [r * 0.95, 2.3], [0, 2.7]], 12), brass, {
      at: [x, high, out],
      turn: [Math.PI / 2, 0, 0],
    });
  }

  /** Four feet under something that stands on the floor. */
  function feet(parent: THREE.Object3D, material: THREE.Material, { x, y, w, h }: Wall, r: number, high: number, inset = 4) {
    for (const dx of [inset, w - inset]) {
      for (const dy of [inset, h - inset]) {
        spin(parent, material, x + dx, 0, y + dy, [[0, 0], [r * 0.6, 0.1], [r, high * 0.35], [r * 0.8, high * 0.75], [r * 1.05, high]], 12);
      }
    }
  }

  function books(home: THREE.Object3D, x: number, y: number, long: number, along: "x" | "y", low: number) {
    const covers = [
      tint("paint", "leather"), tint("soft", "cloth"), tint("bold", "leather"), tint("cream", "cloth"),
      tint("cloth", "cloth"), tint("deep", "leather"), tint("knit", "cloth"), paints.plain("#5f8a63", "leather"),
    ];
    for (let at = 0; at < long - 5; ) {
      const thick = 3 + random() * 3.4;
      const tall = 14 + random() * 7.4;
      const cover = covers[Math.floor(random() * covers.length)];
      const deep = 11.4 + random() * 2.4;
      const gap = random() < 0.07;
      const lean = random() < 0.08 ? 0.16 : 0;
      const book = group(home, along === "x" ? [x + at + thick / 2, low, y] : [x, low, y + at + thick / 2]);
      // From here on, its back looks towards +z.
      if (along === "y") book.rotation.y = Math.PI / 2;
      at += thick + lean * 9;
      if (gap) continue;
      book.rotation.z = lean;
      const wide = thick - 0.35;
      add(book, softBox(wide, tall, deep, 0.9), cover, { at: [0, tall / 2, deep / 2] });
      add(book, softBox(wide - 0.7, 0.3, deep - 1, 0.05), paper, { at: [0, tall, deep / 2 - 0.4] });
      if (random() < 0.6) {
        for (const share of random() < 0.5 ? [0.16, 0.8] : [0.2, 0.7, 0.8]) {
          add(book, new THREE.BoxGeometry(wide * 0.92, 0.42, 0.12), brass, { at: [0, tall * share, deep + 0.02] });
        }
      }
    }
  }

  function bookcase(home: THREE.Object3D, spot: Wall, along: "x" | "y") {
    const { x, y, w, h } = spot;
    const { dark } = looks;
    const long = along === "x" ? w : h;
    block(home, dark, along === "x" ? { x, y, w, h: 3 } : { x, y, w: 3, h }, 0, 116);
    for (const end of [0, long - 4]) block(home, wood, along === "x" ? { x: x + end, y, w: 4, h } : { x, y: y + end, w, h: 4 }, 0, 116);
    for (const low of [4, 30, 57, 84, 111]) {
      block(home, wood, spot, low - 4, low);
      if (low > 100) continue;
      if (along === "x") books(home, x + 5, y + 6, long - 10, along, low);
      else books(home, x + 6, y + 5, long - 10, along, low);
    }
    // A plinth, a cornice, and posts in front.
    const wide = (grow: number): Wall => ({ x: along === "x" ? x - grow : x, y: along === "x" ? y : y - grow, w: along === "x" ? w + grow * 2 : w + grow, h: along === "x" ? h + grow : h + grow * 2 });
    block(home, wood, wide(1.2), 0, 3.4);
    block(home, wood, wide(1), 112, 114);
    block(home, wood, wide(2.4), 114, 117);
    for (const at of [2, long / 2, long - 2]) {
      const [px, py] = along === "x" ? [x + at, y + h] : [x + w, y + at];
      post(home, wood, px, py, 1.3, 4, 112);
    }
  }

  function plant(home: THREE.Object3D, x: number, y: number, r: number, tall: number, size: number, count = 13) {
    const pot = tint("paint", { of: "plain", rough: 1.3 });
    spin(home, pot, x, 0, y, [
      [0, 0], [r * 0.66, 0], [r * 0.72, 1.4], [r * 0.7, 2.6], [r * 0.9, tall * 0.7], [r * 0.93, tall - 6.4], [r, tall - 6],
      [r * 1.04, tall - 5], [r * 1.04, tall - 1], [r, tall], [r * 0.9, tall], [r * 0.88, tall - 2],
    ], 26);
    add(home, new THREE.CylinderGeometry(r * 0.9, r * 0.9, 1, 22), soil, { at: [x, tall - 1.4, y] });
    for (let i = 0; i < count; i++) {
      const share = i / count;
      const long = size * (1.12 - share * 0.4) * (0.9 + random() * 0.2);
      const holder = group(home, [x, tall - 1.5, y]);
      holder.rotation.y = i * 2.4 + random() * 0.3;
      add(holder, frond(long, long * 0.34, 0.5 + share * 0.9), leaves[i % 3], { at: [0, 0, r * 0.15], turn: [0.08 + share * 0.62, 0, 0] });
      limb(holder, [0, 0, 0], [0, long * 0.16, long * 0.04 * share], 0.5, leaves[2]);
    }
  }

  /** A chair with its back towards a side: -1 is left, 1 is right. */
  function chair(home: THREE.Object3D, { x, y, w, h }: Wall, back: number, seat: THREE.Material) {
    for (const dx of [2.4, w - 2.4]) for (const dy of [2.4, h - 2.4]) leg(home, wood, x + dx, y + dy, 1.5, 22);
    for (const dy of [2.4, h - 2.4]) limb(home, [x + 2.4, 7, y + dy], [x + w - 2.4, 7, y + dy], 0.7, wood);
    block(home, wood, { x: x + 0.6, y: y + 0.6, w: w - 1.2, h: h - 1.2 }, 21, 24);
    pillow(home, seat, { x: x + 1, y: y + 1, w: w - 2, h: h - 2 }, 23.4, 27, 1.7, 1);
    const at = back < 0 ? x + 1.6 : x + w - 1.6;
    const lean = back * 2.6;
    for (const dy of [1.8, h - 1.8]) limb(home, [at, 24, y + dy], [at + lean, 53, y + dy], 1.3, wood);
    for (let i = 1; i < 5; i++) limb(home, [at + lean * 0.12, 27, y + (h * i) / 5], [at + lean * 0.9, 49, y + (h * i) / 5], 0.62, wood);
    pillow(home, wood, { x: at + lean - 1.5, y: y - 0.8, w: 3, h: h + 1.6 }, 48, 56, 1.4);
    for (const dy of [1.8, h - 1.8]) ball(home, wood, [at + lean, 57, y + dy], 1.6);
  }

  return { ...looks, plain: paints.plain, tint, random, shuffle, block, pillow, post, ball, spin, leg, panel, drawer, knob, feet, bookcase, plant, chair };
}

export type Kit = ReturnType<typeof createKit>;
