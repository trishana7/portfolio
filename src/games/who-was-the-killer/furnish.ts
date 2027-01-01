// The furniture of every room. What stands where, and how much room it takes, is in house.ts.
import * as THREE from "three";

import { add, frond, group, limb, sheet, softBox, turned, type Vec } from "@/three/shapes";

import type { Wall } from "../walls";
import { HALL, type RoomName } from "./house";
import type { Kit } from "./kit";
import { moreRooms } from "./more-rooms";
import type { WallParts } from "./rooms";

export function createFurniture(kit: Kit, parts: WallParts) {
  const { rug, windowAt, picture, glass } = parts;
  const { tint, block, pillow, post, ball, spin, leg, panel, drawer, knob, feet, bookcase, plant, chair } = kit;
  const { trim, wood, edge, dark, china, linen, paper, ebony, iron, steel, brass, leaves, glow, soil } = kit;

  /** Flames on a stick of wax. */
  function candle(home: THREE.Object3D, x: number, low: number, y: number, tall: number) {
    spin(home, china, x, low, y, [[1.5, 0], [1.5, tall - 0.6], [1.7, tall - 0.2], [1.2, tall], [0, tall - 0.4]], 14);
    limb(home, [x, low + tall - 0.4, y], [x, low + tall + 0.8, y], 0.14, ebony);
    ball(home, glow, [x, low + tall + 2.2, y], 1.2, [0.75, 1.7, 0.75]);
  }

  /** A shade on a stand, with a light in it. */
  function tableLamp(home: THREE.Object3D, x: number, low: number, y: number, high: number, r: number, look: THREE.Material) {
    spin(home, brass, x, low, y, [
      [4.4, 0], [4.4, 0.6], [3.6, 1.1], [1.2, 1.7], [0.7, 2.6], [1.5, 4.2], [1.7, 5.2], [0.8, 6.6], [0.6, high - 3], [1, high - 2.4], [0.6, high - 1.8],
    ], 18);
    add(home, turned([[r, 0], [r * 1.02, 0.5], [r * 0.56, 8.6], [r * 0.58, 9]], 22), look, { at: [x, low + high - 3, y] });
    for (const [size, up] of [[r, 0.2], [r * 0.57, 8.8]]) {
      add(home, new THREE.TorusGeometry(size, 0.28, 6, 24).rotateX(Math.PI / 2), brass, { at: [x, low + high - 3 + up, y] });
    }
    ball(home, glow, [x, low + high - 0.4, y], 2.5);
  }

  function books(home: THREE.Object3D, x: number, low: number, y: number, looks: THREE.Material[]) {
    looks.forEach((look, i) => {
      const book = group(home, [x, low + i * 2.4 + 1.2, y]);
      book.rotation.y = i * 0.35 - 0.2;
      add(book, softBox(11, 2.3, 15, 0.5), look);
      add(book, softBox(10.4, 1.6, 14.6, 0.1), paper, { at: [0.6, 0, 0.3] });
    });
  }

  /** A soft seat with arms, a back and buttons. It looks towards -x, and starts at the origin. */
  function sofa(home: THREE.Object3D, { x, y, w, h }: Wall, seats: number, look: THREE.Material, pads: THREE.Material) {
    feet(home, dark, { x, y, w, h }, 2, 5, 5);
    pillow(home, look, { x: x + 1, y: y + 3, w: w - 2, h: h - 6 }, 4.6, 17, 2.5);
    pillow(home, look, { x: x + w - 17, y: y + 3, w: 16, h: h - 6 }, 6, 49, 6.5, 1.4);
    // The arms are rolled.
    for (const at of [y, y + h - 11]) {
      pillow(home, look, { x: x + 1, y: at, w: w - 3, h: 11 }, 4.6, 27, 3);
      add(home, new THREE.CapsuleGeometry(5.6, w - 13, 5, 16).rotateZ(Math.PI / 2), look, { at: [x + w / 2 - 0.5, 27.5, at + 5.5] });
      ball(home, brass, [x + 0.9, 27.5, at + 5.5], 1.3, [0.5, 1, 1]);
    }
    const wide = (h - 23) / seats;
    for (let i = 0; i < seats; i++) {
      const from = y + 11.5 + i * wide;
      pillow(home, pads, { x: x + 1.5, y: from + 0.4, w: w - 17, h: wide - 0.8 }, 16, 24, 3, 1.6);
      for (let row = 0; row < 2; row++) {
        for (let n = 0; n < 3; n++) ball(home, pads, [x + w - 18.2, 30 + row * 10, from + ((n + 0.5) * wide) / 3], 1, [0.5, 1, 1]);
      }
    }
  }

  const more = moreRooms(kit, parts, { candle, tableLamp, books });
  const rooms: Record<Exclude<RoomName, keyof typeof more>, (home: THREE.Object3D) => void> = {
    kitchen(home) {
      const front = tint("edge", "wood");
      const top = tint("cream", { of: "marble", rough: 0.9 });
      block(home, wood, { x: 0, y: 0, w: 196, h: 38 }, 4, 40);
      block(home, dark, { x: 0, y: 0, w: 196, h: 34 }, 0, 4);
      block(home, top, { x: 0, y: 0, w: 198, h: 42.5 }, 40, 44);
      for (let i = 0; i < 6; i++) {
        const x = 3 + i * 32.4;
        drawer(home, front, x, x + 29.6, 29, 38.4, 38, "bar");
        // The oven has a door of iron.
        if (i === 0) {
          block(home, iron, { x, y: 37.6, w: 29.6, h: 1.8 }, 5.6, 27.6);
          block(home, ebony, { x: x + 4, y: 39, w: 21.6, h: 0.7 }, 9, 21);
          limb(home, [x + 3, 25, 41.8], [x + 26.6, 25, 41.8], 0.7, steel);
          for (const dx of [4, 25.6]) limb(home, [x + dx, 25, 39], [x + dx, 25, 41.8], 0.5, steel);
        } else {
          drawer(home, front, x, x + 14.5, 5.6, 27.6, 38, "none");
          drawer(home, front, x + 15.1, x + 29.6, 5.6, 27.6, 38, "none");
          for (const dx of [12.6, 17]) knob(home, x + dx, 22, 38.8, 0.9);
        }
      }
      // A stove with four rings, a pan and a kettle.
      block(home, iron, { x: 5, y: 4, w: 42, h: 33 }, 44, 45.2);
      for (const [x, y] of [[15, 12.5], [36, 12.5], [15, 28.5], [36, 28.5]]) {
        for (const r of [2.2, 4.2, 6]) add(home, new THREE.TorusGeometry(r, 0.45, 6, 22).rotateX(Math.PI / 2), ebony, { at: [x, 45.5, y] });
      }
      for (let i = 0; i < 4; i++) knob(home, 9 + i * 6, 41.8, 42.4, 0.95);
      const pot = tint("paint", { of: "plain", rough: 0.5 });
      spin(home, pot, 15, 45.8, 28.5, [[0, 0], [6.6, 0], [7.4, 0.8], [7.6, 7], [8, 7.6], [7.7, 8.2], [5, 9.6], [1, 10.4], [0, 10.4]], 26);
      spin(home, brass, 15, 56, 28.5, [[0.6, 0], [0.6, 1], [1.5, 1.8], [1.2, 2.8], [0, 3]], 12);
      for (const side of [-1, 1]) add(home, new THREE.TorusGeometry(1.8, 0.45, 6, 14).rotateX(Math.PI / 2), pot, { at: [15 + side * 8.6, 51, 28.5] });
      spin(home, steel, 36, 45.8, 12.5, [[0, 0], [6, 0], [6.6, 1], [6.3, 4], [4.6, 7], [2.6, 8.2], [2.4, 8.8], [0, 9.4]], 24);
      ball(home, ebony, [36, 56, 12.5], 1.1);
      limb(home, [41, 49, 12.5], [45.5, 53, 12.5], 0.8, steel);
      add(home, new THREE.TorusGeometry(4.6, 0.5, 6, 18, Math.PI), ebony, { at: [36, 53.4, 12.5] });
      // A sink that is sunk into the stone.
      block(home, steel, { x: 117, y: 8, w: 42, h: 28 }, 43.8, 44.5);
      block(home, iron, { x: 120, y: 11.5, w: 36, h: 21 }, 44, 44.7);
      const tap: Vec[] = [[138, 44, 6], [138, 55, 6], [138, 59, 8], [138, 60, 12], [138, 58, 15.4], [138, 55, 16]];
      add(home, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tap.map((at) => new THREE.Vector3(...at))), 18, 0.95, 10), steel);
      spin(home, steel, 138, 44, 6, [[2, 0], [2, 0.6], [1.2, 1.2], [1.2, 3]], 14);
      for (const side of [-1, 1]) {
        spin(home, steel, 138 + side * 7, 44, 6, [[1.4, 0], [1.4, 0.6], [0.7, 1.2], [0.7, 4]], 12);
        limb(home, [138 + side * 7 - 1.8, 48, 6], [138 + side * 7 + 1.8, 48, 6], 0.55, steel);
      }
      // Jars with lids, a board with bread, and plates that lean on the wall.
      for (const [x, name, tall] of [[168, "paint", 11], [179, "soft", 9], [189, "bold", 7.4]] as const) {
        spin(home, tint(name, { of: "plain", rough: 0.45 }), x, 44, 12, [[0, 0], [3.8, 0], [4.7, 1], [4.8, tall * 0.7], [3.6, tall], [3.8, tall + 0.6]], 20);
        spin(home, wood, x, 44 + tall + 0.4, 12, [[3.9, 0], [3.9, 1], [1.2, 1.4], [0.6, 2], [1.1, 2.9], [0, 3.4]], 16);
      }
      block(home, edge, { x: 58, y: 12, w: 26, h: 17 }, 44, 45.4);
      pillow(home, paints(kit, "#c98a4b"), { x: 61, y: 16, w: 17, h: 9 }, 45.3, 52, 3.6, 0.8);
      for (const x of [65, 69, 73]) limb(home, [x - 1, 52.2, 18], [x + 1.4, 52.2, 23], 0.32, paints(kit, "#8e5a2e"));
      for (const [x, r] of [[95, 7.4], [104, 6]]) {
        add(home, turned([[0, 0], [r * 0.6, 0.1], [r * 0.68, 0.6], [r, 1.4], [r * 0.98, 1.8], [r * 0.6, 1], [0, 0.8]], 24), china, { at: [x, 44 + r, 3.4], turn: [Math.PI / 2 - 0.2, 0, 0] });
      }
      // Pans on the wall.
      block(home, edge, { x: 6, y: 0, w: 44, h: 3 }, 92, 95);
      for (const [x, r] of [[14, 6], [28, 7.6], [42, 5.4]]) {
        limb(home, [x, 93, 3], [x, 93, 5], 0.4, brass);
        limb(home, [x, 92.4, 4.2], [x, 81, 4], 0.7, iron);
        add(home, turned([[0, 0], [r * 0.9, 0], [r, 0.7], [r, 3], [r * 0.95, 3], [r * 0.93, 0.9], [0, 0.6]], 26), brass, { at: [x, 80.6 - r, 1.4], turn: [Math.PI / 2, 0, 0] });
      }
      // The larder.
      block(home, trim, { x: 238, y: 0, w: 62, h: 44 }, 0, 112);
      block(home, edge, { x: 236.6, y: 0, w: 64, h: 46 }, 110, 112.4);
      block(home, edge, { x: 235, y: 0, w: 66, h: 48 }, 112.4, 115);
      const door = tint("soft", { of: "wood", rough: 1.2 });
      for (const x of [240.6, 270]) {
        block(home, door, { x, y: 43.6, w: 28.6, h: 1.8 }, 51, 107);
        panel(home, door, x + 3, x + 25.6, 55, 103, 45.2);
        block(home, door, { x, y: 43.6, w: 28.6, h: 1.8 }, 5, 49);
        panel(home, door, x + 3, x + 25.6, 9, 45, 45.2);
      }
      for (const z of [78, 34]) for (const x of [266.6, 272.6]) knob(home, x, z, 45.6);
      // The table, with a cloth that hangs over it.
      block(home, edge, { x: 66, y: 118, w: 96, h: 58 }, 39, 42);
      block(home, wood, { x: 71, y: 123, w: 86, h: 48 }, 34, 39.2);
      for (const x of [74, 154]) for (const y of [126, 168]) leg(home, wood, x, y, 2.6, 35);
      const cloth = tint("cloth", "cloth");
      add(home, sheet((u, v) => {
        const at = (v - 0.5) * 82;
        const over = Math.max(0, Math.abs(at) - 29.6);
        const side = Math.sign(at) * (Math.min(29.6, Math.abs(at)) + Math.min(over, 1) + Math.sin(u * 26) * Math.min(1, over / 8) * 0.8);
        return [114 + (0.5 - u) * 48, 42.5 - Math.max(0, over - 0.6), 147 + side];
      }, 18, 22), cloth);
      spin(home, china, 132, 42.6, 134, [[0, 0], [3, 0], [3.4, 0.6], [6.6, 3.4], [7.2, 4.6], [6.8, 4.6], [3, 1.4], [0, 1]], 24);
      for (const [dx, dy, color] of [[-2.4, 1, "#c4503f"], [2.4, 1.4, "#d98a3d"], [0, -2.4, "#8aa35c"]] as const) ball(home, paints(kit, color, 0.7), [132 + dx, 47.4, 134 + dy], 2.7);
      for (const x of [51, 177]) {
        spin(home, tint("paint", "leather"), x, 23, 147, [[8.6, 0], [9, 0.6], [8.6, 1.9], [6, 2.6], [0, 2.4]], 24);
        spin(home, wood, x, 21, 147, [[0, 0], [8, 0], [8.4, 1], [8, 2.2]], 22);
        for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) limb(home, [x + dx * 1.2, 0.8, 147 + dy * 1.2], [x + dx * 0.8, 21.4, 147 + dy * 0.8], 0.95, wood);
        add(home, new THREE.TorusGeometry(7, 0.5, 6, 22).rotateX(Math.PI / 2), wood, { at: [x, 8.6, 147] });
      }
    },

    library(home) {
      rug(home, { x: 64, y: 92, w: 166, h: 116 }, "paint", "cream", "deep");
      bookcase(home, { x: 6, y: 0, w: 124, h: 24 }, "x");
      bookcase(home, { x: 0, y: 62, w: 24, h: 124 }, "y");
      // The desk, with its drawers and leather on top.
      block(home, wood, { x: 185, y: 33, w: 102, h: 50 }, 39.6, 42);
      block(home, wood, { x: 187, y: 35, w: 98, h: 46 }, 37, 39.8);
      for (const x of [190, 252]) {
        block(home, edge, { x, y: 38, w: 30, h: 40 }, 3, 37);
        block(home, edge, { x: x - 1, y: 37, w: 32, h: 42 }, 0, 4);
        for (const z of [5, 16, 27]) drawer(home, wood, x + 1.6, x + 28.4, z, z + 9.6, 78, "bar");
      }
      drawer(home, wood, 222, 250, 32, 37.4, 74, "knob");
      block(home, tint("deep", "leather"), { x: 206, y: 40, w: 60, h: 36 }, 41.8, 42.3);
      for (const [x, y, w, h] of [[207, 41, 58, 0.7], [207, 74.4, 58, 0.7], [207, 41, 0.7, 34], [264.4, 41, 0.7, 34]]) block(home, brass, { x, y, w, h }, 42.2, 42.42);
      for (const [x, y, turn] of [[232, 60, 0.1], [240, 61, -0.12]]) {
        add(home, softBox(13, 0.2, 18, 0.05), paper, { at: [x, 42.5 + (x - 232) * 0.03, y], turn: [0, turn, 0] });
        for (let i = 0; i < 7; i++) add(home, new THREE.BoxGeometry(9 - (i % 3) * 1.4, 0.04, 0.35), ebony, { at: [x - (i % 3) * 0.6, 42.64 + (x - 232) * 0.03, y - 6 + i * 1.8], turn: [0, turn, 0] });
      }
      spin(home, ebony, 262, 42, 50, [[3.2, 0], [3.4, 1], [3, 3.8], [1.8, 4.6], [1.9, 5.4], [1.4, 5.2]], 16);
      limb(home, [262, 46, 50], [266, 58, 46], 0.3, paper);
      add(home, frond(12, 3.6, 0.1), paper, { at: [264, 50, 48], turn: [0.3, 0.4, -0.35] });
      tableLamp(home, 200, 42, 50, 19, 7.6, paints(kit, "#4c7355", 0.4));
      books(home, 276, 42, 62, [tint("bold", "leather"), tint("soft", "cloth"), tint("paint", "leather")]);
      chair(home, { x: 224, y: 6, w: 24, h: 22 }, 1, tint("paint", "leather"));
      // An armchair in the corner.
      sofa(home, { x: 238, y: 190, w: 52, h: 52 }, 1, tint("deep", "leather"), tint("deep", "leather"));
      pillow(home, tint("bold", "cloth"), { x: 262, y: 206, w: 10, h: 21 }, 23, 42, 4.4, 1.6);
    },

    bedroom(home) {
      rug(home, { x: 90, y: 60, w: 130, h: 120 }, "cloth", "cream", "soft");
      // A bed with four turned posts and a panelled head.
      block(home, wood, { x: 16, y: 0.4, w: 94, h: 4 }, 0, 54);
      add(home, sheet((u, v) => [17 + u * 92, 54 + v * (3 + 11 * Math.sin(u * Math.PI) ** 0.7), 4.4], 20, 2), wood);
      for (const x of [22, 65]) panel(home, wood, x, x + 39, 33, 52, 4.4);
      for (const x of [15.5, 110.5]) {
        for (const [y, tall] of [[4, 62], [141, 33]]) {
          leg(home, wood, x, y, 2.6, tall);
          spin(home, wood, x, tall, y, [[2.9, 0], [2.9, 0.8], [1.2, 1.6], [2.4, 3.6], [2, 5.4], [0, 6.8]], 12);
        }
      }
      for (const x of [14, 109]) block(home, wood, { x, y: 4, w: 3.4, h: 138 }, 8, 18);
      block(home, wood, { x: 16, y: 139.6, w: 94, h: 3 }, 8, 27);
      for (const x of [20, 64.5]) {
        const board = group(home, [x + 21, 17.5, 142.6]);
        panel(board, wood, -20, 20, -7, 7, 0);
      }
      pillow(home, linen, { x: 17, y: 6, w: 92, h: 133 }, 13, 28, 5);
      const quilt = tint("knit", "cloth");
      // The quilt is stitched in diamonds and hangs over both sides.
      add(home, sheet((u, v) => {
        const wide = (u - 0.5) * 124;
        const over = Math.max(0, Math.abs(wide) - 45.4);
        const [a, b] = [Math.abs(((wide + v * 92) / 11) % 1), Math.abs(((wide - v * 92 + 400) / 11) % 1)];
        const puff = Math.min(a, 1 - a, b, 1 - b) * 3.4;
        const x = 63 + Math.sign(wide) * (Math.min(45.4, Math.abs(wide)) + Math.min(2.4, over * 0.5) + (over > 1 ? puff * 0.5 : 0));
        return [x, 30.6 - Math.max(0, over - 1) + (over > 0 ? 0 : puff), 140.4 - v * 88 + Math.sin(u * 17) * 0.4];
      }, 62, 44), quilt);
      pillow(home, tint("cream", "cloth"), { x: 15.6, y: 44, w: 95, h: 17 }, 15, 34, 4.4, 0.6);
      for (const x of [21, 64]) pillow(home, linen, { x, y: 7, w: 41, h: 27 }, 26, 37, 5.4, 3);
      pillow(home, tint("bold", "cloth"), { x: 50, y: 24, w: 27, h: 13 }, 32, 45, 5, 2.4);
      // The bedside table.
      block(home, wood, { x: 117, y: 0.4, w: 30, h: 28 }, 30, 32.4);
      block(home, edge, { x: 119, y: 1, w: 26, h: 25 }, 15, 30.2);
      drawer(home, wood, 121, 143, 17, 28.6, 26);
      for (const x of [121, 143]) for (const y of [3.4, 24]) leg(home, wood, x, y, 1.5, 16);
      tableLamp(home, 126, 32.4, 12, 17, 7.4, tint("cream", "cloth"));
      books(home, 139, 32.4, 15, [tint("deep", "leather")]);
      // The wardrobe looks to the left.
      const robe = group(home, [262, 0, 138]);
      robe.rotation.y = -Math.PI / 2;
      // From here on: x along its front, z out into the room.
      const back: Wall = { x: -98, y: -38, w: 98, h: 38 };
      feet(robe, dark, back, 3, 5, 5);
      block(robe, wood, { ...back, h: 36 }, 4.6, 107);
      block(robe, wood, { x: -100, y: -38, w: 102, h: 40 }, 4, 8.6);
      block(robe, edge, { x: -99.5, y: -38, w: 101, h: 39.4 }, 106, 109);
      block(robe, edge, { x: -101, y: -38, w: 104, h: 41 }, 109, 113);
      for (const x of [-95.6, -48.4]) {
        block(robe, edge, { x, y: -2.4, w: 44, h: 2 }, 10, 105);
        panel(robe, wood, x + 4, x + 40, 58, 101, -0.4, 1.3);
        panel(robe, wood, x + 4, x + 40, 14, 53, -0.4, 1.3);
      }
      for (const x of [-52.6, -45]) knob(robe, x, 56, 0, 1.4);
      for (const x of [-98, -49.4, -1]) post(robe, wood, x, -0.6, 1.3, 9, 106);
      // A basket of woven cane.
      for (let i = 0; i < 9; i++) add(home, new THREE.TorusGeometry(7.6 + i * 0.24, 1.35, 6, 24).rotateX(Math.PI / 2), i % 2 ? edge : wood, { at: [176, 1.4 + i * 2.5, 24] });
      for (let i = 0; i < 14; i++) {
        const turn = (i / 14) * Math.PI * 2;
        limb(home, [176 + Math.cos(turn) * 8.4, 1, 24 + Math.sin(turn) * 8.4], [176 + Math.cos(turn) * 10.8, 23, 24 + Math.sin(turn) * 10.8], 0.6, wood);
      }
      post(home, dark, 176, 24, 7.8, 9, 14);
      for (const [dx, dy, z] of [[-3, 1, 17], [3, 3, 18], [1, -4, 17]]) {
        add(home, new THREE.DodecahedronGeometry(3.7, 0), paper, { at: [176 + dx, z, 24 + dy], scale: [1, 0.85, 1.1], turn: [dx, dy, z] });
      }
    },

    "music room"(home) {
      rug(home, { x: 120, y: 84, w: 116, h: 112 }, "deep", "cream", "bold");
      // The piano, with cut panels, a stand for music and three pedals.
      block(home, ebony, { x: 28, y: 0, w: 126, h: 30 }, 3, 60);
      block(home, ebony, { x: 25, y: 0, w: 132, h: 34 }, 58.6, 62);
      block(home, ebony, { x: 27, y: 0, w: 128, h: 32 }, 0, 4);
      for (const [from, to] of [[33, 66], [69, 113], [116, 149]]) {
        panel(home, ebony, from, to, 44, 57.4, 30, 0.8);
        panel(home, ebony, from, to, 7, 31, 30, 0.9);
      }
      block(home, ebony, { x: 28, y: 28, w: 126, h: 24 }, 34, 39);
      block(home, ebony, { x: 33, y: 49.6, w: 116, h: 2.2 }, 38.6, 40);
      block(home, tint("paint", "cloth"), { x: 34, y: 33, w: 114, h: 1 }, 39, 41.4);
      for (let i = 0; i < 38; i++) block(home, china, { x: 34.1 + i * 3, y: 34, w: 2.86, h: 15.6 }, 39, 40.6);
      for (let i = 0; i < 37; i++) if (![2, 6].includes(i % 7)) block(home, ebony, { x: 36.2 + i * 3, y: 34, w: 1.6, h: 9.4 }, 40.4, 41.9);
      for (const x of [31, 151]) {
        block(home, ebony, { x: x - 3, y: 28, w: 6, h: 24 }, 34, 43);
        leg(home, ebony, x, 48.6, 2.6, 34);
      }
      block(home, ebony, { x: 66, y: 29, w: 50, h: 4 }, 47.6, 49);
      add(home, softBox(50, 13, 0.8, 0.3), ebony, { at: [91, 55, 31.4], turn: [-0.18, 0, 0] });
      for (const x of [80, 91, 102]) {
        block(home, brass, { x: x - 1.7, y: 30, w: 3.4, h: 8 }, 3, 4);
        ball(home, brass, [x, 3.5, 38], 1.9, [1, 0.3, 1]);
      }
      // Two arms for candles.
      spin(home, brass, 40, 62, 16, [[3.8, 0], [3.8, 0.6], [2.4, 1.2], [0.8, 2.2], [1.3, 3.8], [0.7, 5.6], [1, 7.4], [2.2, 8.2], [2.2, 8.8]], 18);
      candle(home, 40, 70.6, 16, 9);
      books(home, 136, 62, 15, [tint("paint", "leather"), tint("cream", "cloth")]);
      // The stool.
      pillow(home, tint("paint", "leather"), { x: 62, y: 64, w: 56, h: 20 }, 18.6, 24.4, 2.6, 0.8);
      for (let i = 0; i < 4; i++) for (const y of [70, 78]) ball(home, tint("paint", "leather"), [69 + i * 14, 24.9, y], 0.9, [1, 0.5, 1]);
      block(home, ebony, { x: 63, y: 65, w: 54, h: 18 }, 16.4, 19);
      for (const x of [66, 114]) for (const y of [68, 80]) leg(home, ebony, x, y, 1.7, 17);
      sofa(home, { x: 250, y: 84, w: 50, h: 112 }, 2, tint("paint", "leather"), tint("bold", "leather"));
      pillow(home, tint("cream", "knit"), { x: 270, y: 99, w: 11, h: 24 }, 23, 44, 4.6, 2);
      pillow(home, tint("knit", "cloth"), { x: 270, y: 158, w: 11, h: 22 }, 23, 42, 4.6, 2);
      // A cello in the corner.
      const cello = group(home, [270, 0, 24]);
      cello.rotation.set(-0.16, 0.5, 0.08);
      const varnish = tint("edge", { of: "wood", rough: 0.5 });
      const outline = (high: number) => {
        const up = (high - 5) / 45;
        const lower = 12.6 * Math.sqrt(Math.max(0, 1 - ((up - 0.27) / 0.3) ** 2));
        const upper = 9.6 * Math.sqrt(Math.max(0, 1 - ((up - 0.78) / 0.23) ** 2));
        return Math.max(lower, upper, up > 0.3 && up < 0.75 ? 7.4 : 0);
      };
      for (const side of [1, -1]) {
        add(cello, sheet((u, v) => {
          const high = 5 + v * 45;
          const at = (u * 2 - 1) * side;
          return [at * outline(high), high, side * (3 + 2.4 * (1 - at * at) * Math.min(1, outline(high) / 7))];
        }, 14, 26), varnish);
        // Its sides.
        add(cello, sheet((u, v) => {
          const high = 5 + v * 45;
          return [side * outline(high), high, side * (3 - u * 6)] as Vec;
        }, 1, 26), varnish);
        const hole: Vec[] = [[side * 3.4, 24, 5], [side * 4.4, 26, 4.9], [side * 4, 29, 5], [side * 3.4, 32, 5], [side * 4.4, 34, 4.8]];
        add(cello, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hole.map((at) => new THREE.Vector3(...at))), 14, 0.34, 6), ebony);
      }
      block(cello, ebony, { x: -1.4, y: 5.4, w: 2.8, h: 1.2 }, 36, 74);
      block(cello, ebony, { x: -1.6, y: 5.2, w: 3.2, h: 1.2 }, 10, 22);
      block(cello, wood, { x: -1.7, y: 2, w: 3.4, h: 3.4 }, 48, 78);
      add(cello, new THREE.TorusGeometry(2, 1, 8, 16).rotateY(Math.PI / 2), wood, { at: [0, 80.4, 2.6] });
      for (const [side, high] of [[-1, 75], [1, 75], [-1, 78], [1, 78]]) limb(cello, [0, high, 3.4], [side * 4, high + 0.4, 3.4], 0.5, ebony);
      for (const x of [-1, -0.34, 0.34, 1]) limb(cello, [x * 1.3, 20, 6.9], [x * 0.8, 75, 6.7], 0.09, steel);
      block(cello, trim, { x: -4, y: 5, w: 8, h: 1.8 }, 27, 28);
      post(cello, steel, 0, 0, 0.6, 0, 6);
    },

    bathroom(home) {
      rug(home, { x: 54, y: 82, w: 74, h: 42 }, "knit", "cream", "soft");
      // A bath on four claws, with a rolled rim.
      add(home, sheet((u, v) => {
        const turn = u * Math.PI * 2;
        const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.55;
        const share = 0.72 + 0.28 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.5);
        const flare = v > 0.9 ? 1 + (v - 0.9) * 0.32 : 1;
        return [88 - square(Math.cos(turn)) * 68 * share * flare, 6 + v * 28, 35 + square(Math.sin(turn)) * 27.4 * share * flare];
      }, 46, 12), china);
      add(home, sheet((u, v) => {
        const turn = u * Math.PI * 2;
        const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.55;
        const share = 1.03 - v * 0.13;
        return [88 - square(Math.cos(turn)) * 68 * share, 34 + Math.sin(v * Math.PI) * 1.8 - v * 2, 35 + square(Math.sin(turn)) * 27.4 * share];
      }, 46, 5), china);
      add(home, sheet((u, v) => {
        const turn = u * Math.PI * 2;
        const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.55;
        const share = 0.9 - v * 0.9;
        return [88 - square(Math.cos(turn)) * 68 * share, 32 - Math.min(1, v * 5) * 9, 35 + square(Math.sin(turn)) * 27.4 * share];
      }, 40, 10), paints(kit, "#e9e4dc", 0.3));
      for (const x of [40, 136]) {
        for (const y of [18, 52]) {
          ball(home, brass, [x, 2.4, y], 2.6);
          limb(home, [x, 3.6, y], [x + (x < 88 ? 4 : -4), 10, y + (y < 35 ? 3 : -3)], 1.7, brass);
          for (const dx of [-1.4, 0, 1.4]) limb(home, [x + dx, 1.2, y], [x + dx * 1.8, 0.7, y + 2.8], 0.6, brass);
        }
      }
      limb(home, [24, 0, 35], [24, 49, 35], 1.1, brass);
      limb(home, [24, 49, 35], [36, 46.4, 35], 1.2, brass);
      for (const y of [27, 43]) {
        limb(home, [24, 42, 35], [24, 42, y], 0.8, brass);
        for (const [dx, dz] of [[2.6, 0], [0, 2.6]]) limb(home, [24 - dx, 42 - dz, y], [24 + dx, 42 + dz, y], 0.6, brass);
        ball(home, china, [24, 42, y + (y < 35 ? -0.8 : 0.8)], 1);
      }
      // The basin on its foot.
      spin(home, china, 281, 0, 88, [[7.6, 0], [7.8, 1.4], [6, 3], [4.4, 7], [4, 20], [4.6, 29], [7, 34]], 22);
      add(home, sheet((u, v) => {
        const turn = u * Math.PI * 2;
        const share = 0.5 + 0.5 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5);
        return [280 - Math.cos(turn) * 19.6 * share, 33 + v * 13, 88 + Math.sin(turn) * 24 * share];
      }, 30, 8), china);
      add(home, sheet((u, v) => {
        const turn = u * Math.PI * 2;
        const share = 1 - v * 0.98;
        return [280 - Math.cos(turn) * 19.6 * share, 46 + Math.sin(Math.min(1, v * 6) * Math.PI) * 0.7 - Math.max(0, Math.min(1, (v - 0.16) * 2.2)) * 6.4, 88 + Math.sin(turn) * 24 * share];
      }, 30, 12), china);
      block(home, china, { x: 292, y: 70, w: 8, h: 36 }, 40, 47.4);
      spin(home, steel, 279, 40, 88, [[0, 0], [1.6, 0], [1.6, 0.4]], 12);
      limb(home, [295, 46, 88], [295, 54, 88], 1, brass);
      limb(home, [295, 54, 88], [286, 52.6, 88], 1, brass);
      for (const y of [80, 96]) {
        limb(home, [295, 47, y], [295, 50.6, y], 0.8, brass);
        limb(home, [295, 50.8, y - 2.4], [295, 50.8, y + 2.4], 0.55, brass);
      }
      // The cabinet over the basin has mirrors for doors.
      block(home, edge, { x: 291.4, y: 63, w: 9, h: 50 }, 59, 101);
      block(home, edge, { x: 289.4, y: 61.4, w: 11, h: 53.2 }, 100.4, 103);
      for (const y of [64, 88.6]) {
        const door = group(home, [291.3, 0, y]);
        door.rotation.y = -Math.PI / 2;
        // Its x goes along the wall now.
        glass(door, { from: 0.2, to: 23.2, low: 61, high: 99, out: 0, frame: edge, own: "bathroom" });
      }
      for (const y of [85.4, 90.6]) ball(home, brass, [289.4, 78, y], 0.9);
      // A stool with towels.
      spin(home, wood, 199, 22, 23, [[0, 0], [11, 0], [12, 0.8], [12, 2.4], [11, 3], [0, 3]], 26);
      for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) limb(home, [199 + dx * 1.15, 0.8, 23 + dy * 1.15], [199 + dx * 0.8, 22.4, 23 + dy * 0.8], 1.2, wood);
      pillow(home, tint("knit", "rug"), { x: 189, y: 13, w: 20, h: 20 }, 24.8, 28, 1.5, 0.5);
      pillow(home, linen, { x: 189.6, y: 13.6, w: 19, h: 19 }, 27.8, 30.6, 1.4, 0.5);
      // Towels on the left wall.
      limb(home, [6, 66, 118], [6, 66, 182], 0.9, brass);
      for (const y of [118, 182]) {
        limb(home, [0, 66, y], [6, 66, y], 0.9, brass);
        ball(home, brass, [0.6, 66, y], 2, [0.4, 1, 1]);
      }
      for (const [y, low, look] of [[124, 34, linen], [152, 40, tint("bold", "rug")]] as const) {
        add(home, sheet((u, v) => [7.6 + Math.sin(u * 14) * 0.5 * v, 67.4 - v * (67.4 - low), y + u * 24], 14, 8), look);
        add(home, new THREE.CylinderGeometry(1.7, 1.7, 24, 12).rotateX(Math.PI / 2), look, { at: [6, 66, y + 12] });
      }
    },

    "garden room"(home) {
      plant(home, 30, 34, 19, 34, 44, 17);
      plant(home, 268, 34, 19, 34, 32, 13);
      plant(home, 29, 213, 16, 30, 32, 13);
      plant(home, 272, 190, 10, 14, 18, 11);
      // A round table of cast iron with a top of stone.
      spin(home, tint("cream", "marble"), 150, 36.6, 120, [[0, 0], [26.6, 0], [28, 0.8], [28, 2.6], [27.2, 3.4], [0, 3.4]], 36);
      spin(home, iron, 150, 0, 120, [[3, 4], [2.4, 9], [1.8, 14], [3, 17], [1.8, 20], [2, 31], [5, 35], [12, 36.8]], 16);
      for (let i = 0; i < 3; i++) {
        const turn = (i / 3) * Math.PI * 2 + 0.4;
        const at = (far: number, high: number) => new THREE.Vector3(150 + Math.cos(turn) * far, high, 120 + Math.sin(turn) * far);
        add(home, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(1, 12), at(7, 10), at(12, 4), at(16, 1.2), at(18.6, 2.4)]), 16, 1.2, 8), iron);
      }
      spin(home, tint("paint", { of: "plain", rough: 0.4 }), 158, 40, 113, [[0, 0], [2.6, 0], [4.4, 2.4], [4.6, 4], [2.8, 6.6], [2.7, 7.4], [3.6, 8.6], [3.2, 8.4], [2.2, 7]], 22);
      for (let i = 0; i < 9; i++) {
        const turn = i * 2.4;
        const [far, high] = [2.6 + (i % 3) * 2, 57 + ((i * 5) % 4) * 2.4];
        const [x, y] = [158 + Math.cos(turn) * far, 113 + Math.sin(turn) * far];
        limb(home, [158, 47, 113], [x, high, y], 0.3, leaves[0]);
        const petals = i % 2 ? paints(kit, "#ee9a34", 1.4) : linen;
        for (let n = 0; n < 6; n++) ball(home, petals, [x + Math.cos(n * 1.05) * 1.7, high, y + Math.sin(n * 1.05) * 1.7], 1.1, [1, 0.45, 1]);
        ball(home, i % 2 ? soil : brass, [x, high + 0.4, y], 0.9);
      }
      chair(home, { x: 84, y: 108, w: 24, h: 24 }, -1, tint("cloth", "cloth"));
      chair(home, { x: 192, y: 108, w: 24, h: 24 }, 1, tint("cloth", "cloth"));
      // Baskets with plants, high under the ceiling.
      for (const x of [92, 208]) {
        for (let i = 0; i < 3; i++) limb(home, [x, 126, 30], [x + Math.cos(i * 2.1) * 6.6, 98, 30 + Math.sin(i * 2.1) * 6.6], 0.25, iron);
        spin(home, edge, x, 90, 30, [[0, 0], [4, 0.6], [6.4, 4], [7.2, 8], [7.6, 8.4], [7, 8.8], [6.6, 7.6]], 20);
        for (let i = 0; i < 16; i++) {
          const turn = i * 2.4;
          const reach = 8 + (i % 4) * 2;
          const holder = group(home, [x, 97.6, 30]);
          holder.rotation.y = -turn;
          limb(holder, [2, 0, 0], [reach * 0.8, 1.6 - (i % 3), 0], 0.3, leaves[i % 3]);
          limb(holder, [reach * 0.8, 1.6 - (i % 3), 0], [reach, -5 - (i % 5) * 2.4, 0], 0.3, leaves[i % 3]);
          for (let n = 0; n < 5; n++) ball(holder, leaves[(i + n) % 3], [reach * (0.7 + n * 0.08), 1.4 - n * (1.4 + (i % 5) * 0.4), n % 2 ? 1.2 : -1.2], 1.7, [1, 0.35, 0.8]);
        }
      }
      // A watering can.
      const tin = tint("soft", { of: "metal", rough: 1.6 });
      spin(home, tin, 226, 0, 28, [[0, 0], [6, 0], [6.2, 0.6], [5.4, 11], [5.7, 11.6], [4, 11.4]], 20);
      limb(home, [220.6, 3, 28], [212, 13.4, 28], 0.9, tin);
      add(home, turned([[0.9, 0], [2.4, 2], [0, 2.2]], 14), tin, { at: [212.4, 13, 28], turn: [0, 0, 0.7] });
      add(home, new THREE.TorusGeometry(4.6, 0.6, 6, 18, Math.PI * 1.1), tin, { at: [230.4, 7, 28], turn: [0, 0, -1.7] });
    },

    hall(home) {
      const { w } = home.userData as { w: number };
      rug(home, { x: 60, y: 46, w: w - 120, h: 58 }, "paint", "cream", "deep");
      // A tall clock.
      block(home, wood, { x: 289, y: 0, w: 34, h: 18.4 }, 0, 4);
      block(home, wood, { x: 290, y: 0, w: 32, h: 17 }, 4, 26);
      panel(home, wood, 293, 319, 6.4, 24, 17);
      block(home, wood, { x: 294, y: 0, w: 24, h: 14 }, 26, 76);
      block(home, ebony, { x: 298, y: 13.4, w: 16, h: 0.9 }, 30, 72);
      for (const [x, z] of [[306, 40], [302, 48], [310, 52]]) {
        limb(home, [x, 71, 15.4], [x, z, 15.4], 0.2, brass);
        if (x === 306) ball(home, brass, [x, z, 15.6], 4, [1, 1, 0.3]);
        else spin(home, brass, x, z - 5, 15.6, [[0, 0], [1.4, 0.2], [1.4, 7], [0, 7.4]], 12);
      }
      for (const x of [295.4, 316.6]) spin(home, wood, x, 27, 14.4, [[1.6, 0], [1.6, 2], [1, 3], [1.1, 44], [1.6, 45], [1.6, 48]], 10);
      block(home, wood, { x: 289, y: 0, w: 34, h: 18 }, 76, 102);
      block(home, edge, { x: 287.6, y: 0, w: 36.8, h: 19.4 }, 74.6, 77);
      block(home, edge, { x: 287.6, y: 0, w: 36.8, h: 19.4 }, 101, 103.4);
      for (const side of [-1, 1]) {
        const scroll: Vec[] = [[306 + side * 17, 103, 9], [306 + side * 13, 106, 9], [306 + side * 7, 111, 9], [306 + side * 3.4, 111.4, 9], [306 + side * 3.4, 108.4, 9]];
        add(home, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scroll.map((at) => new THREE.Vector3(...at))), 18, 1.6, 8), edge);
        for (const x of [side * 15.4]) spin(home, wood, 306 + x, 77, 18, [[1.5, 0], [1, 1.4], [1.1, 22], [1.5, 24]], 10);
      }
      spin(home, brass, 306, 103.4, 9, [[2, 0], [1, 2], [2.4, 4.6], [1.4, 7], [0.4, 10], [0, 12]], 14);
      add(home, turned([[12.4, 0], [12.4, 1.2], [11, 1.8], [10.4, 1]], 32), brass, { at: [306, 89, 18], turn: [Math.PI / 2, 0, 0] });
      add(home, new THREE.CylinderGeometry(10.8, 10.8, 0.6, 32).rotateX(Math.PI / 2), paper, { at: [306, 89, 18.4] });
      for (let i = 0; i < 12; i++) {
        const turn = (i / 12) * Math.PI * 2;
        add(home, new THREE.BoxGeometry(i % 3 ? 0.35 : 0.7, 2, 0.2), ebony, { at: [306 + Math.sin(turn) * 8.8, 89 + Math.cos(turn) * 8.8, 18.8], turn: [0, 0, -turn] });
      }
      // It is a little past nine.
      add(home, softBox(0.9, 8.4, 0.3, 0.1), ebony, { at: [306.8, 93, 19.1], turn: [0, 0, -0.2] });
      add(home, softBox(6, 1.1, 0.3, 0.1), ebony, { at: [303.2, 89.3, 19.3] });
      ball(home, brass, [306, 89, 19.3], 0.9);

      const front = group(home, [w, 0, HALL]);
      front.rotation.y = Math.PI;
      const on = (x: number) => w - x;
      // A table with a mirror over it.
      block(front, wood, { x: on(341), y: 0, w: 72, h: 18 }, 38, 40);
      block(front, wood, { x: on(338), y: 1, w: 66, h: 14.6 }, 31, 38.4);
      drawer(front, wood, on(336), on(306.4), 32, 37.6, 15.6);
      drawer(front, wood, on(303.6), on(274), 32, 37.6, 15.6);
      for (const x of [on(336), on(274)]) for (const y of [3, 13.6]) leg(front, wood, x, y, 1.9, 32);
      block(front, wood, { x: on(337), y: 2, w: 64, h: 12.6 }, 6, 7.4);
      glass(front, { from: on(305) - 15, to: on(305) + 15, low: 49, high: 91, out: 1.4, frame: brass, own: "hall", oval: true });
      spin(front, tint("bold", { of: "plain", rough: 0.4 }), on(322), 40, 9, [[0, 0], [3, 0], [4.6, 3], [4.8, 5], [2.6, 8.4], [2.4, 9.4], [3.6, 11], [3.2, 10.8], [2, 9]], 22);
      for (let i = 0; i < 11; i++) {
        const turn = i * 2.4;
        const [x, y, high] = [on(322) + Math.cos(turn) * (3 + (i % 3) * 2), 9 + Math.sin(turn) * (2 + (i % 3) * 1.2), 58 + ((i * 7) % 5) * 2];
        limb(front, [on(322), 49, 9], [x, high, y], 0.3, leaves[i % 3]);
        for (let n = 0; n < 5; n++) ball(front, i % 3 ? linen : tint("knit", "cloth"), [x + Math.cos(n * 1.26) * 1.4, high + (n % 2) * 0.4, y + Math.sin(n * 1.26) * 1.4], 1.15);
      }
      // Keys in a dish.
      spin(front, china, on(288), 40, 9, [[0, 0], [3, 0], [5, 1.4], [4.7, 1.6], [2.6, 0.7], [0, 0.6]], 20);
      add(front, new THREE.TorusGeometry(1.3, 0.25, 6, 16).rotateX(Math.PI / 2), brass, { at: [on(288), 41.2, 9] });
      // A bench.
      block(front, wood, { x: on(654), y: 0, w: 54, h: 16 }, 20.6, 23.4);
      pillow(front, tint("cloth", "cloth"), { x: on(653), y: 1, w: 52, h: 14.6 }, 23, 27.4, 1.9, 0.8);
      for (const x of [on(650), on(604)]) for (const y of [3, 13]) leg(front, wood, x, y, 1.8, 21);
      limb(front, [on(650), 6, 8], [on(604), 6, 8], 0.8, wood);

      [[232, 34, 28], [380, 34, 28], [566, 46, 34], [660, 34, 28], [868, 50, 36]].forEach(([x, wide, tall], i) => picture(home, x, wide, tall, i));
      [[232, 34, 28], [382, 34, 28], [627, 46, 32], [868, 44, 32], [56, 44, 32]].forEach(([x, wide, tall], i) => picture(front, on(x), wide, tall, i + 2));

      // The front door is behind you when you come in, and a window is at the other end.
      const start = group(home, [0, 0, HALL]);
      start.rotation.y = Math.PI / 2;
      block(start, trim, { x: 40, y: 0, w: 8, h: 3.4 }, 0, 113);
      block(start, trim, { x: 102, y: 0, w: 8, h: 3.4 }, 0, 113);
      block(start, trim, { x: 38, y: 0, w: 74, h: 4 }, 106, 114);
      const oak = tint("paint", { of: "wood", rough: 1.1 });
      block(start, oak, { x: 48, y: 1, w: 54, h: 3 }, 0, 106);
      for (const x of [52.6, 77.4]) {
        panel(start, oak, x, x + 20, 8, 28, 4, 1.2);
        panel(start, oak, x, x + 20, 31, 51, 4, 1.2);
        block(start, glow, { x: x + 1.4, y: 3.6, w: 17.2, h: 0.6 }, 60, 96);
        for (const z of [59, 71.6, 84.2, 96]) block(start, oak, { x, y: 3.4, w: 20, h: 1.8 }, z, z + 1.8);
        for (const dx of [0, 9.2, 18.4]) block(start, oak, { x: x + dx, y: 3.4, w: 1.8, h: 1.8 }, 59, 97.6);
      }
      block(start, brass, { x: 94.4, y: 3.8, w: 4.4, h: 0.6 }, 44, 60);
      knob(start, 96.6, 53, 4.4, 2);
      block(start, tint("deep", "rug"), { x: 44, y: 12, w: 62, h: 26 }, 0, 1);
      // Coats on hooks, next to the door.
      block(start, wood, { x: 114, y: 0, w: 30, h: 1.8 }, 84, 90);
      for (const [x, look, long] of [[120, tint("deep", "cloth"), 42], [137, tint("bold", "cloth"), 36]] as const) {
        limb(start, [x, 87, 1.6], [x, 86, 5.4], 0.6, brass);
        ball(start, brass, [x, 86.6, 5.8], 1);
        add(start, sheet((u, v) => {
          const wide = 3 + 5.6 * Math.min(1, v * 3.4) + v * 1.6;
          const round = Math.sin(u * Math.PI);
          return [x - (u - 0.5) * 2 * wide, 86 - v * long, 1.2 + round * (3.6 + v * 1.4) + Math.sin(u * 24) * 0.5 * v];
        }, 20, 12), look);
      }
      const end = group(home, [w, 0, 0]);
      end.rotation.y = -Math.PI / 2;
      windowAt(end, { x: 75, w: 74, low: 38, tall: 112 }, tint("cloth", "cloth"));
    },
  };

  return { ...rooms, ...more };
}

/** Somebody under a sheet with folds. Their middle is at the origin. */
export function createLying(kit: Kit) {
  const lumps = [[-34, 0, 11, 10, 13], [-10, 1, 24, 15, 13.4], [18, 1, 27, 12, 11.6], [39, 1, 8, 10, 12.6]];
  const root = new THREE.Group();
  add(root, sheet((u, v) => {
    const [x, y] = [u * 104 - 52, 24 - v * 46];
    let high = 0;
    for (const [cx, cy, rx, ry, up] of lumps) high = Math.max(high, up * Math.max(0, 1 - ((x - cx) / (rx * 1.35)) ** 2 - ((y - cy) / (ry * 1.35)) ** 2) ** 0.6);
    const edgeOf = Math.min(u, 1 - u, v, 1 - v);
    const fold = Math.sin(x * 0.42 + Math.sin(y * 0.21) * 2.4) * 0.5 + Math.sin(y * 0.55 + x * 0.12) * 0.36;
    return [x + Math.sin(v * 15) * 1.6, 1.2 + high + fold * (0.25 + Math.min(1, high / 7)) * Math.min(1, edgeOf * 14), y + Math.sin(u * 23) * 1.4];
  }, 44, 26), paints(kit, "#f1ebe2", 1, "cloth"));
  return root;
}

/** A plain colour, on something. */
function paints(kit: Kit, color: string, rough = 1, of: "plain" | "cloth" = "plain") {
  return kit.plain(color, rough === 1 ? of : { of, rough });
}
