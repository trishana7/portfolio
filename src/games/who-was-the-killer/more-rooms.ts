// The rooms that came with the later cases. What stands where is in house.ts.
import * as THREE from "three";

import { add, framed, group, limb, sheet, softBox, strand, turned, type Vec } from "@/three/shapes";

import type { Wall } from "../walls";
import type { Kit } from "./kit";
import type { WallParts } from "./rooms";

/** Small things that several rooms have. */
type Shared = {
  candle: (home: THREE.Object3D, x: number, low: number, y: number, tall: number) => void;
  tableLamp: (home: THREE.Object3D, x: number, low: number, y: number, high: number, r: number, look: THREE.Material) => void;
  books: (home: THREE.Object3D, x: number, low: number, y: number, looks: THREE.Material[]) => void;
};

const FULL = Math.PI * 2;

/**
 * A rowing boat around the origin, which is 1 long and lies along x. Every place on its
 * side: along is from the back to the front, up is from the keel to the rim.
 */
export function hull(out: number) {
  return (side: number) => (along: number, up: number): Vec => {
    const t = along * 2 - 1;
    // The back is cut off, and the front is sharp.
    const wide = 0.13 * (t < 0 ? 1 - 0.28 * t * t : 1 - t ** 2.4) ** 0.8;
    const rim = 0.1 + 0.05 * t * t;
    const full = Math.sin(up * Math.PI * 0.5) ** 0.7;
    const low = -0.04 + 0.05 * Math.max(0, t) ** 3;
    return [t * 0.5, low + (rim - low) * up, side * (wide * full + (up > 0 ? out : 0))];
  };
}

export function moreRooms(kit: Kit, { rug }: WallParts, { candle, tableLamp, books }: Shared) {
  const { tint, block, pillow, post, ball, spin, leg, panel, drawer, knob, feet, bookcase, plant, chair, plain, random } = kit;
  const { trim, wood, edge, dark, china, linen, paper, ebony, iron, steel, brass, leaves, glow } = kit;

  /** A chair on any spot, turned any way. At 0 its back is on the left. */
  function seat(home: THREE.Object3D, x: number, y: number, turn: number, look: THREE.Material) {
    const place = group(home, [x, 0, y]);
    place.rotation.y = turn;
    chair(place, { x: -12, y: -12, w: 24, h: 24 }, -1, look);
  }

  function rope(home: THREE.Object3D, points: Vec[], thick: number, steps = 40) {
    add(home, strand(points, [thick, thick], 6, steps), plain("#c9ab7a", { of: "rug", rough: 1.2 }));
  }

  return {
    "boat room"(home: THREE.Object3D) {
      // The boat lies on two stands. Its planks are painted blue.
      const boat = group(home, [180, 33, 66]);
      const blue = plain("#3f74a8", { of: "wood", rough: 0.9 });
      const inner = plain("#d9c39a", "wood");
      const long = 168;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 5; row++) {
          // Every plank lies a little over the one below it.
          const at = hull(0.006)(side);
          add(boat, sheet((u, v) => {
            const [x, y, z] = at(side > 0 ? u : 1 - u, (row + v * 1.06) / 5);
            return [x * long, y * long, (z + side * (1 - v) * 0.004) * long];
          }, 26, 2), row === 4 ? trim : blue);
        }
        const at = hull(0)(side);
        add(boat, sheet((u, v) => at(side > 0 ? 1 - u : u, v).map((n) => n * long * 0.985) as Vec, 26, 8), inner);
        rope(boat, Array.from({ length: 9 }, (_, i) => hull(0.004)(side)(i / 8, 1).map((n) => n * long) as Vec), 0.9, 30);
      }
      // The flat back, three seats and a keel.
      add(boat, sheet((u, v) => hull(0)(u * 2 - 1)(0, v).map((n) => n * long) as Vec, 12, 8), blue);
      for (const [x, wide] of [[-62, 34], [-12, 41], [36, 30]]) block(boat, edge, { x: x - 6, y: -wide / 2, w: 12, h: wide }, 9, 10.6);
      limb(boat, [-83, -8.4, 0], [60, -8.4, 0], 1.6, wood);
      // The hole that the storm made.
      const gap = group(boat, [20, 0.5, 20.4]);
      gap.rotation.set(0.25, 0, 0);
      add(gap, new THREE.CircleGeometry(5.6, 9).scale(1.25, 0.9, 1), ebony, { at: [0, 0, 0.9] });
      for (let i = 0; i < 9; i++) {
        const turn = (i / 9) * FULL;
        add(gap, new THREE.ConeGeometry(0.9, 4 + (i % 3) * 1.6, 4), inner, { at: [Math.cos(turn) * 6.4, Math.sin(turn) * 4.6, 1], turn: [0, 0, turn + Math.PI / 2 + 0.3] });
      }
      for (const x of [128, 226]) {
        for (const side of [-1, 1]) {
          limb(home, [x - 9, 0.8, 66 + side * 21], [x, 23, 66 + side * 15], 1.5, wood);
          limb(home, [x + 9, 0.8, 66 + side * 21], [x, 23, 66 + side * 15], 1.5, wood);
        }
        block(home, wood, { x: x - 3, y: 44, w: 6, h: 44 }, 21, 25);
      }

      // Oars in a rack on the left wall.
      for (const z of [34, 84]) block(home, edge, { x: 0, y: 66, w: 5, h: 84 }, z, z + 4);
      for (let i = 0; i < 4; i++) {
        const y = 78 + i * 20;
        limb(home, [7.4, 3, y], [7.4, 96, y], 1.3, edge);
        add(home, softBox(1.6, 27, 8, 0.7, [1, 3, 1]), i % 2 ? blue : trim, { at: [7.4, 97, y] });
        for (const z of [36, 86]) limb(home, [5, z, y - 4], [10, z + 1, y - 4], 0.7, brass);
      }
      // A bench with a vice, tins of paint and a saw.
      block(home, wood, { x: 262, y: 130, w: 38, h: 94 }, 38, 42);
      for (const y of [136, 218]) for (const x of [266, 296]) block(home, edge, { x: x - 2.5, y: y - 2.5, w: 5, h: 5 }, 0, 38);
      block(home, edge, { x: 266, y: 134, w: 32, h: 86 }, 10, 12.6);
      block(home, iron, { x: 262, y: 196, w: 15, h: 9 }, 42, 48);
      block(home, iron, { x: 258, y: 198, w: 5, h: 5 }, 36, 49);
      limb(home, [254, 42, 194], [254, 42, 207], 0.7, steel);
      for (const [y, color] of [[142, "#3f74a8"], [153, "#f1ebe2"], [147, "#a8434a"]] as const) {
        const x = y === 147 ? 280 : 291;
        spin(home, steel, x, 42, y, [[0, 0], [4.6, 0], [4.6, 9], [4.9, 9.4], [4.3, 9.4], [4.2, 8]], 20);
        spin(home, plain(color, { of: "plain", rough: 0.4 }), x, 49.6, y, [[4.3, 0], [0, 0.2]], 18);
      }
      add(home, softBox(0.5, 9, 30, 0.1), steel, { at: [299, 72, 168] });
      add(home, new THREE.TorusGeometry(5, 1.3, 8, 18).rotateY(Math.PI / 2), wood, { at: [298.6, 73, 188] });
      // Rings to hold on to, on the back wall.
      for (const [x, z] of [[62, 84], [110, 96]]) {
        add(home, new THREE.TorusGeometry(11, 3.2, 12, 36), linen, { at: [x, z, 3.6] });
        for (let i = 0; i < 4; i++) {
          add(home, new THREE.TorusGeometry(11, 3.35, 12, 8, 0.5), plain("#b8434f", "cloth"), { at: [x, z, 3.6], turn: [0, 0, i * (Math.PI / 2) + 0.5] });
        }
      }
      // A barrel with a lantern, and rope on the floor.
      const barrel: [number, number][] = [[0, 0], [14, 0], [16.4, 6], [17.6, 16], [17.4, 22], [16, 30], [14, 36], [12.6, 36], [12.6, 34.6], [0, 34.6]];
      spin(home, wood, 34, 0, 30, barrel, 26);
      for (const [r, z] of [[16.6, 6], [17.8, 18], [15.7, 31]]) spin(home, iron, 34, z, 30, [[r, 0], [r + 0.3, 0.3], [r + 0.3, 2], [r, 2.3]], 26);
      spin(home, iron, 34, 34.6, 30, [[0, 0], [5, 0], [5, 1.4], [3.8, 2], [3.4, 2]], 18);
      ball(home, glow, [34, 41, 30], 2.2, [0.8, 1.4, 0.8]);
      for (let i = 0; i < 6; i++) limb(home, [34 + Math.cos(i * 1.047) * 3.6, 36, 30 + Math.sin(i * 1.047) * 3.6], [34 + Math.cos(i * 1.047) * 3.6, 47, 30 + Math.sin(i * 1.047) * 3.6], 0.3, iron);
      spin(home, iron, 34, 47, 30, [[4.6, 0], [3.6, 2], [1.4, 3.6], [1.4, 5], [0, 5.4]], 18);
      add(home, new THREE.TorusGeometry(3, 0.3, 6, 18), iron, { at: [34, 54, 30] });
      rope(home, Array.from({ length: 46 }, (_, i) => {
        const turn = i * 0.62;
        return [78 + Math.cos(turn) * (14 - i * 0.17), 1.6 + Math.floor(i / 10.2) * 2.4, 214 + Math.sin(turn) * (14 - i * 0.17)];
      }), 1.3, 180);
      // A net that dries on the wall.
      for (let i = 0; i < 9; i++) {
        limb(home, [0.8, 110 - Math.abs(i - 4) * 0.8, 168 + i * 7], [1.4, 62 + Math.sin(i * 1.7) * 5, 166 + i * 7.4], 0.28, linen);
        if (i < 7) limb(home, [1, 106 - i * 6.6, 168], [1, 105 - i * 6.6, 224], 0.28, linen);
      }
      for (let i = 0; i < 5; i++) ball(home, i % 2 ? trim : plain("#b8434f", "plain"), [2.4, 60 + Math.sin(i * 2.1) * 4, 170 + i * 13], 2.6);
    },

    "dining room"(home: THREE.Object3D) {
      rug(home, { x: 46, y: 62, w: 208, h: 128 }, "bold", "cream", "deep");
      // A long table that is set for eight.
      block(home, wood, { x: 72, y: 96, w: 156, h: 60 }, 39, 42);
      block(home, edge, { x: 78, y: 102, w: 144, h: 48 }, 34, 39.2);
      for (const x of [82, 218]) for (const y of [106, 146]) leg(home, wood, x, y, 2.8, 35);
      block(home, linen, { x: 82, y: 110, w: 136, h: 32 }, 42, 42.3);
      for (const x of [100, 150, 200]) {
        for (const side of [-1, 1]) {
          const y = 126 + side * 22;
          spin(home, china, x, 42.2, y, [[0, 0], [4, 0], [4.6, 0.4], [7, 1], [6.9, 1.3], [4.4, 0.8], [0, 0.6]], 24);
          for (const dx of [-9, 9]) limb(home, [x + dx, 42.6, y - 4], [x + dx, 42.6, y + 4], 0.32, steel);
          spin(home, steel, x + 9, 42.2, y - side * 9, [[0, 0], [2, 0], [2, 0.3], [0.4, 0.8], [0.4, 4], [1.8, 5.4], [2.4, 8], [2.1, 10]], 16);
          seat(home, x, y + side * 18, side * (Math.PI / 2), tint("deep", "leather"));
        }
      }
      for (const x of [118, 182]) {
        spin(home, brass, x, 42.2, 126, [[4, 0], [4, 0.6], [2.4, 1.2], [0.8, 2.2], [1.3, 4.4], [0.7, 7], [2.2, 9], [2.2, 9.6]], 18);
        candle(home, x, 51.4, 126, 11);
      }
      // A sideboard with good plates.
      const side = group(home, [0, 0, 192]);
      side.rotation.y = Math.PI / 2;
      const back: Wall = { x: 0, y: 0, w: 124, h: 30 };
      feet(side, dark, back, 2.6, 5, 5);
      block(side, wood, { ...back, y: 1, h: 28 }, 4.6, 41);
      block(side, edge, { x: -1.5, y: 0, w: 127, h: 32 }, 41, 44);
      for (let i = 0; i < 4; i++) {
        drawer(side, wood, 3 + i * 30, 31 + i * 30, 30, 39.6, 29, "bar");
        panel(side, wood, 3 + i * 30, 31 + i * 30, 7, 28, 29);
        knob(side, i % 2 ? 7 + i * 30 : 27 + i * 30, 18, 29.8, 1);
      }
      for (const z of [66, 86]) {
        block(side, edge, { x: 6, y: 0, w: 112, h: 10 }, z, z + 2);
        for (let i = 0; i < 8; i++) {
          add(side, turned([[0, 0], [3.8, 0.1], [4.2, 0.5], [6.4, 1.2], [6.3, 1.6], [4, 0.9], [0, 0.7]], 22), i % 3 ? china : tint("paint", { of: "plain", rough: 0.3 }), { at: [14 + i * 13.8, z + 8.3, 3.4], turn: [Math.PI / 2 - 0.16, 0, 0] });
        }
      }
      for (const x of [6, 116]) block(side, edge, { x, y: 0, w: 2.4, h: 10 }, 44, 100);
      spin(side, brass, 24, 44, 15, [[0, 0], [5, 0], [6.6, 3], [6.8, 7], [4.4, 10], [2, 11.4], [1, 13], [0, 13.4]], 22);
      spin(side, tint("bold", { of: "plain", rough: 0.4 }), 100, 44, 15, [[0, 0], [6, 0], [10.6, 4], [10.2, 4.4], [5.6, 1], [0, 0.8]], 26);
      for (const [dx, dy, color] of [[-3.4, 1, "#d98a3d"], [3.2, 1.6, "#c4503f"], [0, -3.4, "#8aa35c"], [0.4, 0.6, "#d98a3d"]] as const) {
        ball(side, plain(color, { of: "plain", rough: 0.7 }), [100 + dx, dx === 0.4 ? 51.6 : 48, 15 + dy], 3);
      }

      // A fire on the right wall.
      const hearth = group(home, [300, 0, 82]);
      hearth.rotation.y = -Math.PI / 2;
      const stone = tint("cream", { of: "marble", rough: 1.1 });
      for (const x of [0, 78]) block(hearth, stone, { x, y: 0, w: 18, h: 22 }, 0, 56);
      block(hearth, stone, { x: 0, y: 0, w: 96, h: 22 }, 46, 58);
      block(hearth, stone, { x: -3, y: 0, w: 102, h: 28 }, 58, 62);
      block(hearth, stone, { x: -2, y: 0, w: 100, h: 27 }, 0, 2.4);
      block(hearth, ebony, { x: 18, y: 0, w: 60, h: 3 }, 2, 46);
      for (const x of [9, 87]) panel(hearth, stone, x - 6, x + 6, 8, 42, 22, 0.9);
      const coal = plain("#3a2a28", { of: "rug", rough: 1.4 });
      for (const [from, to, y] of [[30, 66, 10], [33, 62, 15], [38, 68, 12]]) limb(hearth, [from, y === 15 ? 9 : 5.4, y], [to, y === 15 ? 10 : 6, y + 2], 2.6, coal);
      for (let i = 0; i < 7; i++) {
        const [x, tall] = [33 + i * 5, 10 + ((i * 5) % 7) * 1.8];
        add(hearth, turned([[0, 0], [2.6, 2], [2.8, 5], [1.5, tall * 0.7], [0, tall]], 10), i % 2 ? glow : plain("#f08a3c", { of: "plain", rough: 1 }), { at: [x, 7, 11 + (i % 3) * 2], shadow: false });
      }
      for (let i = 0; i < 5; i++) limb(hearth, [26 + i * 11, 2, 20], [26 + i * 11, 11, 20], 0.5, iron);
      limb(hearth, [24, 11, 20], [72, 11, 20], 0.6, iron);
      candle(hearth, 10, 62, 12, 12);
      candle(hearth, 86, 62, 12, 9);
      spin(hearth, brass, 48, 62, 12, [[7, 0], [7, 1.4], [5, 2], [5.4, 9], [3.4, 13], [1, 14.6], [0, 16]], 22);
    },

    office(home: THREE.Object3D) {
      rug(home, { x: 62, y: 60, w: 176, h: 140 }, "deep", "cream", "knit");
      bookcase(home, { x: 0, y: 84, w: 24, h: 124 }, "y");
      // The desk looks at the door. You see its back first.
      block(home, wood, { x: 90, y: 64, w: 120, h: 54 }, 39.4, 42);
      for (const x of [94, 172]) block(home, edge, { x, y: 68, w: 34, h: 46 }, 2, 39.6);
      block(home, edge, { x: 126, y: 108, w: 48, h: 4 }, 14, 39.6);
      for (const [from, to] of [[96, 126], [130, 170], [174, 204]]) panel(home, wood, from, to, from === 130 ? 17 : 7, 36, from === 130 ? 112 : 114, 1.1);
      block(home, tint("deep", "leather"), { x: 112, y: 72, w: 70, h: 38 }, 41.8, 42.3);
      // A typewriter, with a page in it.
      const machine = group(home, [128, 42.2, 88]);
      block(machine, ebony, { x: -11, y: -10, w: 22, h: 20 }, 0.6, 4);
      block(machine, ebony, { x: -11, y: 0, w: 22, h: 10 }, 3, 9);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) add(machine, new THREE.CylinderGeometry(0.85, 0.85, 0.5, 10), china, { at: [i * 2.4 - 8.4 + row * 0.4, 4.6 + row * 0.9, -7.6 + row * 2.6] });
      limb(machine, [-13, 10.4, 4], [13, 10.4, 4], 1.7, iron);
      for (const x of [-13.6, 13.6]) ball(machine, ebony, [x, 10.4, 4], 1.8);
      add(machine, sheet((u, v) => [(0.5 - u) * 15, 10 + v * 13, 5.6 + v * v * 2.4], 4, 8), paper);
      add(machine, sheet((u, v) => [(u - 0.5) * 15, 10 + v * 13, 5.7 + v * v * 2.4], 4, 8), paper);
      tableLamp(home, 196, 42, 80, 20, 8, plain("#4c7355", { of: "plain", rough: 0.4 }));
      for (const [x, y, turn] of [[160, 92, 0.12], [166, 90, -0.2], [158, 96, 0.5]]) add(home, softBox(13, 0.2, 18, 0.05), paper, { at: [x, 42.5 + (x - 158) * 0.03, y], turn: [0, turn, 0] });
      books(home, 102, 42, 102, [tint("bold", "leather"), tint("paint", "cloth"), tint("soft", "leather")]);
      seat(home, 150, 46, -Math.PI / 2, tint("bold", "leather"));

      // The safe stands on a low table of its own weight.
      const safe = plain("#39444c", { of: "metal", rough: 1.5 });
      block(home, dark, { x: 247, y: 0, w: 48, h: 42 }, 0, 5);
      block(home, safe, { x: 249, y: 0, w: 44, h: 38 }, 5, 50);
      add(home, framed(38, 39, [[0, 0], [0, 1.6], [1, 2.4], [3, 2.4], [3.6, 1.6]]), safe, { at: [271, 27.6, 38] });
      add(home, turned([[6, 0], [6, 1], [5, 1.8], [2.6, 2], [2.4, 3.4], [0, 3.6]], 28), brass, { at: [265, 30, 40], turn: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 12; i++) add(home, new THREE.BoxGeometry(0.3, 1.2, 0.2), ebony, { at: [265 + Math.sin(i * 0.5236) * 5.2, 30 + Math.cos(i * 0.5236) * 5.2, 41.8], turn: [0, 0, -i * 0.5236] });
      for (const turn of [0, 1.05, 2.1]) limb(home, [280 - Math.cos(turn) * 4.6, 29 - Math.sin(turn) * 4.6, 42], [280 + Math.cos(turn) * 4.6, 29 + Math.sin(turn) * 4.6, 42], 0.55, steel);
      for (const z of [14, 41]) block(home, steel, { x: 288.6, y: 37, w: 3, h: 4 }, z, z + 5);
      plant(home, 262, 18, 7, 9, 15, 9);
      // Drawers for papers, up to your shoulders.
      block(home, wood, { x: 10, y: 0, w: 52, h: 30 }, 2, 76);
      block(home, edge, { x: 8.6, y: 0, w: 55, h: 32 }, 75.6, 78);
      block(home, edge, { x: 8.6, y: 0, w: 55, h: 31.4 }, 0, 4);
      for (let row = 0; row < 5; row++) {
        for (const x of [12, 37]) {
          drawer(home, wood, x, x + 23, 6 + row * 14, 18.6 + row * 14, 30, "none");
          block(home, brass, { x: x + 7, y: 30.6, w: 9, h: 0.6 }, 13 + row * 14, 16.4 + row * 14);
          block(home, paper, { x: x + 7.8, y: 31, w: 7.4, h: 0.4 }, 13.6 + row * 14, 15.8 + row * 14);
          knob(home, x + 11.5, 10 + row * 14, 30.8, 0.9);
        }
      }
      books(home, 24, 78, 15, [tint("soft", "cloth"), tint("deep", "leather")]);
      spin(home, brass, 50, 78, 15, [[4, 0], [4, 0.6], [1, 1.4], [0.8, 4]], 16);
      ball(home, tint("paint", { of: "plain", rough: 0.5 }), [50, 88, 15], 6);
      add(home, new THREE.TorusGeometry(6.8, 0.4, 6, 30, Math.PI * 1.2), brass, { at: [50, 88, 15], turn: [0, 0, -1.9] });
      // A map in a frame on the right wall.
      const wall = group(home, [300, 0, 74]);
      wall.rotation.y = -Math.PI / 2;
      add(wall, framed(106, 66, [[0, 0], [0, 1.8], [1, 2.6], [3, 2.6], [4, 1]], true), edge, { at: [66, 80, 0] });
      add(wall, new THREE.PlaneGeometry(100, 60), plain("#e6d5ae", "paper"), { at: [66, 80, 0.9] });
      for (let i = 0; i < 7; i++) {
        const shape = new THREE.Shape(Array.from({ length: 16 }, (_, n) => {
          const turn = (n / 16) * FULL;
          const r = 1 + Math.sin(n * 2.3 + i) * 0.24;
          return new THREE.Vector2(Math.cos(turn) * r * (6 + (i % 3) * 4), Math.sin(turn) * r * (4 + (i % 4) * 2));
        }));
        add(wall, new THREE.ShapeGeometry(shape), i % 2 ? leaves[1] : leaves[0], { at: [26 + ((i * 37) % 84), 60 + ((i * 23) % 42), 1.1 + i * 0.02] });
      }
      add(wall, strand([[24, 62, 1.5], [44, 74, 1.5], [60, 70, 1.5], [84, 92, 1.5], [106, 98, 1.5]], [0.4, 0.4], 5, 24), plain("#b8434f", "plain"));
      for (const [x, z] of [[24, 62], [60, 70], [106, 98]]) ball(wall, plain("#b8434f", "plain"), [x, z, 2], 1.3);
    },

    "tea room"(home: THREE.Object3D) {
      // Tins of tea up to the ceiling.
      const colors = ["paint", "bold", "soft", "deep", "knit"] as const;
      const tins = colors.map((name) => tint(name, { of: "metal", rough: 1.1 }));
      block(home, dark, { x: 14, y: 0, w: 184, h: 2 }, 0, 116);
      for (const x of [14, 74, 135, 195]) block(home, wood, { x, y: 0, w: 3.4, h: 18 }, 0, 116);
      for (const z of [0, 46, 69, 92, 112]) block(home, wood, { x: 14, y: 0, w: 184, h: z ? 15 : 18 }, z, z + 3.4);
      for (const z of [49.4, 72.4, 95.4]) {
        for (let i = 0; i < 15; i++) {
          const x = 21.4 + i * 12.1;
          const tall = 12 + random() * 3.4;
          // Beside the posts there is no room.
          if ([74, 135].some((at) => Math.abs(x - at - 1.7) < 6)) continue;
          const look = tins[Math.floor(random() * 5)];
          if (random() < 0.5) spin(home, look, x, z, 8.6, [[0, 0], [4.5, 0], [4.5, tall - 2], [3.6, tall - 1.4], [3.6, tall], [0, tall + 0.3]], 20);
          else {
            block(home, look, { x: x - 4.5, y: 4.4, w: 9, h: 8.4 }, z, z + tall - 1.6);
            block(home, brass, { x: x - 3.4, y: 5.4, w: 6.8, h: 6.4 }, z + tall - 1.6, z + tall);
          }
          block(home, paper, { x: x - 2.8, y: 12.6, w: 5.6, h: 0.7 }, z + 3, z + 8);
        }
      }
      for (let i = 0; i < 6; i++) drawer(home, edge, 19 + i * 29.6, 46 + i * 29.6, 7, 43, 17.6, "knob");
      // The counter.
      block(home, wood, { x: 32, y: 58, w: 168, h: 24 }, 3, 43);
      block(home, dark, { x: 34, y: 60, w: 164, h: 20 }, 0, 3.4);
      block(home, tint("cream", { of: "marble", rough: 0.9 }), { x: 29, y: 55, w: 174, h: 30 }, 43, 46);
      for (let i = 0; i < 5; i++) panel(home, edge, 36 + i * 32.6, 65 + i * 32.6, 8, 39, 82, 1.2);
      // Scales for the tea.
      spin(home, brass, 62, 46, 69, [[7, 0], [7, 1], [3, 1.8], [1, 3], [0.9, 16], [1.6, 17], [0, 18.4]], 20);
      limb(home, [49, 62.4, 69], [75, 61.4, 69], 0.6, brass);
      for (const [x, z] of [[49, 52], [75, 51]]) {
        spin(home, brass, x, z, 69, [[0, 0], [4, 0.2], [6.4, 1.6], [6.2, 1.9], [3.8, 0.7], [0, 0.5]], 22);
        for (let i = 0; i < 3; i++) limb(home, [x + Math.cos(i * 2.1) * 6, z + 1.6, 69 + Math.sin(i * 2.1) * 6], [x, z + 10, 69], 0.14, brass);
      }
      // Three open tins, and the till.
      for (const [i, x] of [94, 106, 118].entries()) {
        spin(home, tins[i], x, 46, 70, [[0, 0], [5, 0], [5, 10], [4.6, 10.2], [4.5, 8]], 22);
        spin(home, leaves[i], x, 54, 70, [[4.5, 0], [2, 0.8], [0, 1]], 14);
      }
      const till = plain("#7a4f3a", { of: "metal", rough: 1.1 });
      block(home, till, { x: 158, y: 58, w: 28, h: 22 }, 46, 53);
      add(home, softBox(26, 12, 13, 1.4), till, { at: [172, 58, 66], turn: [0.3, 0, 0] });
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) add(home, new THREE.CylinderGeometry(1, 1, 1.4, 12), china, { at: [162 + i * 4, 56.4 + row * 2.4, 76.4 - row * 2.2], turn: [0.7, 0, 0] });
      block(home, brass, { x: 162, y: 60, w: 20, h: 4 }, 63, 70);
      block(home, paper, { x: 164, y: 63.6, w: 16, h: 0.8 }, 64, 69);
      limb(home, [186, 54, 69], [191, 60, 69], 0.7, steel);
      ball(home, ebony, [191, 61, 69], 1.5);

      // Two small tables for guests.
      for (const [x, y, look] of [[62, 174, "cloth"], [248, 162, "knit"]] as const) {
        spin(home, edge, x, 37, y, [[0, 0], [20.6, 0], [22, 0.8], [22, 2], [21, 2.8], [0, 2.8]], 34);
        spin(home, iron, x, 0, y, [[12, 0], [12, 1], [4, 2.4], [2, 5], [1.7, 20], [2.4, 32], [8, 37]], 20);
        spin(home, tint(look, "cloth"), x, 39.9, y, [[0, 0], [12, 0], [12, 0.3], [0, 0.3]], 26);
        spin(home, tint("bold", { of: "plain", rough: 0.35 }), x - 3, 40.2, y - 4, [[0, 0], [3, 0], [5, 2], [5.4, 4.4], [4.2, 7], [2, 8], [0.8, 8.4], [1, 9.4], [0, 9.8]], 22);
        limb(home, [x + 1.6, 44, y - 4], [x + 6, 48, y - 4], 0.7, tint("bold", { of: "plain", rough: 0.35 }));
        add(home, new THREE.TorusGeometry(2.8, 0.5, 6, 18), tint("bold", { of: "plain", rough: 0.35 }), { at: [x - 8.6, 44.6, y - 4] });
        for (const [dx, dy] of [[8, 7], [-8, 9]]) spin(home, china, x + dx, 40.2, y + dy, [[0, 0], [1.6, 0], [3.6, 0.7], [3.5, 0.9], [1.4, 0.5], [1.4, 0.8], [2.4, 2.4], [2.6, 4], [2.3, 4], [1.2, 1.4], [0, 1.1]], 18);
      }
      for (const [x, y, look] of [[97, 173, "paint"], [213, 161, "deep"]] as const) {
        pillow(home, tint(look, "leather"), { x: x - 9, y: y - 9, w: 18, h: 18 }, 20.6, 24.4, 1.8, 0.8);
        spin(home, wood, x, 18.4, y, [[0, 0], [8, 0], [8.6, 1], [8, 2.4]], 22);
        for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) limb(home, [x + dx * 1.3, 0.8, y + dy * 1.3], [x + dx * 0.8, 19, y + dy * 0.8], 0.9, wood);
      }
      // Paper lanterns on a string.
      const line = Array.from({ length: 5 }, (_, i): Vec => [14 + i * 68, 122 - Math.sin((i / 4) * Math.PI) * 7, 122]);
      add(home, strand(line, [0.25, 0.25], 4, 30), ebony);
      for (const [i, x] of [48, 105, 195, 252].entries()) {
        const z = 104 - (i % 2) * 2;
        add(home, turned([[2, 0], [5, 2], [6.4, 6], [5, 10], [2, 12]], 20), i % 2 ? glow : tint("bold", { of: "paper", rough: 1.2 }), { at: [x, z, 122], shadow: false });
        for (const high of [0, 11.6]) spin(home, brass, x, z + high, 122, [[2.2, 0], [2.2, 0.8], [0, 0.8]], 14);
        limb(home, [x, z + 12, 122], [x, 117, 122], 0.16, ebony);
      }
      post(home, brass, 286, 226, 0.9, 0, 60);
      plant(home, 282, 30, 11, 20, 26, 12);
    },
  };
}
