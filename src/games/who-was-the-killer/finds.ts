// The clues of the later cases in 3D. Each is about 20 wide, with its middle at the origin.
import * as THREE from "three";

import { add, group, limb, sheet, turned, type Vec } from "@/three/shapes";

import type { Model } from "./cases";
import { hull } from "./more-rooms";
import type { Tools } from "./things";

const FULL = Math.PI * 2;
const UP: Vec = [Math.PI / 2, 0, 0];

/** Dots on a round face, such as the hours of a clock. */
function marks(count: number, put: (turn: number, i: number) => void) {
  for (let i = 0; i < count; i++) put((i / count) * FULL, i);
}

/** A flat star with five points that are higher in the middle. */
function star(r: number, high: number) {
  const positions: number[] = [];
  for (let i = 0; i < 10; i++) {
    const at = (n: number): Vec => {
      const far = n % 2 ? r * 0.46 : r;
      return [Math.sin((n / 10) * FULL) * far, Math.cos((n / 10) * FULL) * far, 0];
    };
    // Its front, and the same from behind.
    positions.push(0, 0, high, ...at(i + 1), ...at(i), 0, 0, -high, ...at(i), ...at(i + 1));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export const finds: Partial<Record<Model, (root: THREE.Group, tools: Tools) => void>> = {
  bell(root, { made, brass, spin }) {
    spin(root, [[0, 9], [1.4, 8.8], [3, 7.6], [4, 5], [4.6, 1.6], [6, -1.4], [7.4, -3], [7.6, -3.8], [7, -3.8], [5.4, -1.8], [4, 1], [3.2, 5], [0, 7.4]], [0, -3, 0], brass);
    spin(root, [[1.2, 0], [1, 0.8], [1.4, 2], [1.9, 4.4], [1.5, 7.4], [1.9, 9], [1.2, 10.2], [0, 10.4]], [0, 5.6, 0], made("#5a3a30", "wood"));
    limb(root, [0, 3.4, 0], [1, -5.4, 0], 0.3, brass);
    add(root, new THREE.SphereGeometry(1.5, 16, 12), brass, { at: [1, -6.2, 0] });
  },

  boat(root, { made, box }) {
    const blue = made("#3f74a8", "wood");
    const inner = made("#d9c39a", "wood");
    const boat = group(root);
    boat.rotation.x = 0.5;
    for (const side of [-1, 1]) {
      const at = hull(0)(side);
      add(boat, sheet((u, v) => at(side > 0 ? u : 1 - u, v).map((n) => n * 24) as Vec, 30, 10), blue);
      add(boat, sheet((u, v) => at(side > 0 ? 1 - u : u, v).map((n) => n * 23.4) as Vec, 30, 10), inner);
    }
    add(boat, sheet((u, v) => hull(0)(u * 2 - 1)(0, v).map((n) => n * 24) as Vec, 12, 8), blue);
    for (const [x, wide] of [[-8, 5], [-1, 6], [5, 4.6]]) box(boat, [1.8, 0.4, wide], [x, 1.5, 0], inner);
    add(boat, new THREE.CircleGeometry(1.2, 9), made("#241a22", "plain"), { at: [2.4, 0.3, 3.06], turn: [0.3, 0, 0] });
    add(boat, new THREE.CircleGeometry(1.2, 9), made("#241a22", "plain"), { at: [2.4, 0.3, 2.7], turn: [0.3, Math.PI, 0] });
  },

  oar(root, { made }) {
    const oak = made("#b98a56", "wood", 1, 30);
    const tilt = group(root);
    tilt.rotation.z = -1.1;
    limb(tilt, [0, -11, 0], [0, 4, 0], 0.75, oak);
    add(tilt, sheet((u, v) => {
      const turn = -u * FULL;
      const wide = 0.8 + Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5) * 1.7;
      const shut = Math.min(1, (1 - v) * 12);
      return [Math.cos(turn) * wide * shut, 3 + v * 9, Math.sin(turn) * (0.75 - v * 0.4) * shut];
    }, 18, 14), oak);
    // Where it broke, splinters stick out.
    for (const [x, z, long] of [[0.3, 0.2, 2.8], [-0.4, 0.1, 1.9], [0, -0.4, 3.4], [0.5, -0.2, 1.2], [-0.2, 0.5, 2.2]]) {
      add(tilt, new THREE.ConeGeometry(0.28, long, 5), made("#dcb782", "wood"), { at: [x, -11.4 - long / 2, z], turn: [Math.PI, 0, x * 0.3] });
    }
  },

  button(root, { made, spin }) {
    spin(root, [[0, 0], [7, 0], [8, 0.7], [8, 1.5], [7.2, 2.2], [5.6, 1.5], [0, 1.3]], [0, 0, -1], made("#e9dcc3", "plain", 0.5), UP);
    for (const [x, y] of [[-1.6, 1.6], [1.6, 1.6], [-1.6, -1.6], [1.6, -1.6]]) add(root, new THREE.CylinderGeometry(0.8, 0.8, 0.3, 16), made("#3a2a30", "plain"), { at: [x, y, 0.4], turn: UP });
    const thread = made("#4b8057", "cloth", 1, 4);
    const line: Vec[] = [[-1.6, 1.6, 0.5], [0, 0.4, 1.3], [1.6, -1.6, 0.7], [4, -4, 1.8], [5, -8, 1.2], [8, -9.4, 0.6], [9.6, -12, 1.2]];
    add(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((at) => new THREE.Vector3(...at))), 50, 0.34, 7), thread);
  },

  cards(root, { made, paper, ink, box }) {
    const red = made("#b8434f", "plain");
    for (let i = 0; i < 5; i++) {
      const card = group(root, [(i - 2) * 3.1, -Math.abs(i - 2) * 0.7, i * 0.24]);
      card.rotation.z = (2 - i) * 0.17;
      box(card, [7, 10.4, 0.14], [0, 0, 0], paper);
      const look = i % 2 ? red : ink;
      box(card, [6, 9.4, 0.06], [0, 0, -0.1], red);
      for (const [x, y] of [[-2.6, 4.2], [2.6, -4.2]]) box(card, [0.7, 1, 0.06], [x, y, 0.1], look);
      for (const y of i % 2 ? [-1.8, 1.8] : [-2.6, 0, 2.6]) {
        for (const x of [-1.2, 1.2]) box(card, [1.1, 1.1, 0.06], [x, y, 0.1], look, [0, 0, Math.PI / 4]);
      }
    }
  },

  ticket(root, { made, ink, box, page, write }) {
    const strip = group(root);
    strip.rotation.z = 0.08;
    page(strip, 10, 18, made("#f6e3c0", "paper"), 2);
    write(strip, 7.4, [0.6, 1, 0.8, 1, 0.5]);
    box(strip, [7.6, 1.5, 0.1], [0, 6.9, 0.16], made("#b8434f", "plain"));
    // Small holes along its ends.
    for (const y of [-8.6, 8.6]) for (let i = 0; i < 7; i++) box(strip, [0.5, 0.5, 0.34], [(i - 3) * 1.4, y, 0.02], ink);
  },

  pan(root, { made, spin }) {
    const iron = made("#3a3644", "metal", 1.6);
    spin(root, [[0, 0], [8, 0], [8.6, 0.5], [9.4, 4], [9.8, 4.4], [9.2, 4.5], [8, 0.9], [0, 0.7]], [-3, -2, 0], iron);
    spin(root, [[8.7, 0], [7, 0.34], [0, 0.4]], [-3, 0.6, 0], made("#8a5634", "plain", 0.5));
    limb(root, [6.2, 1.8, 0], [15, 3.4, 0], 0.95, iron);
    add(root, new THREE.TorusGeometry(0.9, 0.34, 8, 18), iron, { at: [16, 3.5, 0], turn: UP });
    // A spoon in it.
    limb(root, [-6, 1.4, 2], [1, 7, 5], 0.45, made("#c79a62", "wood"));
  },

  book(root, { made, paper, ink, box }) {
    const cover = made("#6b3f45", "leather");
    for (const side of [-1, 1]) {
      const half = group(root, [side * 5.5, 0, 0]);
      half.rotation.y = side * -0.2;
      box(half, [11, 15, 0.6], [0, 0, -0.9], cover);
      box(half, [10.2, 14, 1.1], [side * -0.2, 0, -0.1], paper);
      for (let row = 0; row < 7; row++) {
        const long = [8, 7.4, 8, 6, 7.8, 8, 4][(row + (side > 0 ? 3 : 0)) % 7];
        box(half, [long, 0.34, 0.06], [(long - 8) / 2 - side * 0.2, 5 - row * 1.6, 0.5], row === 6 && side > 0 ? made("#b8434f", "plain") : ink);
      }
    }
    limb(root, [0, -7.4, -0.6], [0, 7.4, -0.6], 0.7, cover);
    box(root, [0.9, 5, 0.1], [0.3, -8.6, 0.2], made("#d9a94e", "cloth"));
  },

  bottle(root, { made, paper, ink, box, round, spin }) {
    spin(root, [[0, 0], [4, 0], [4.6, 0.6], [4.6, 8], [4, 9.6], [1.8, 11], [1.7, 13.4], [2.1, 13.6], [2.1, 14.2]], [0, -8, 0], made("#39664f", "plain", 0.2));
    spin(root, [[1.6, 0], [1.9, 2.4], [0, 2.5]], [0, 5.6, 0], made("#b98a5a", "rug"));
    round(root, [4.7, 4.7, 5.4], [0, -3.6, 0], paper);
    // A skull would be too much, but a cross is clear.
    for (const turn of [0.785, -0.785]) box(root, [0.7, 4, 0.2], [0, -3.2, 4.72], ink, [0, 0, turn]);
    add(root, new THREE.SphereGeometry(1, 16, 10), made("#c0392f", "plain", 0.6), { at: [3, -4.9, 3.66], scale: [0.8, 1.2, 0.3], turn: [0, 0.69, 0.3] });
  },

  clock(root, { made, paper, ink, brass, box, round, spin }) {
    spin(root, [[0, 0], [9, 0], [10, 0.6], [10, 1.6], [9.2, 2.2], [8.4, 1.6]], [0, 0, -1], brass, UP);
    round(root, [8.6, 8.6, 0.3], [0, 0, 0.6], paper, UP);
    marks(12, (turn, i) => box(root, [0.5, i % 3 ? 0.9 : 1.8, 0.1], [Math.sin(turn) * 7.2, Math.cos(turn) * 7.2, 0.8], ink, [0, 0, -turn]));
    box(root, [0.6, 6.4, 0.14], [0, 2.9, 1], ink);
    const turn = (10 / 12) * FULL;
    box(root, [0.9, 4.4, 0.14], [Math.sin(turn) * 2, Math.cos(turn) * 2, 1.1], ink, [0, 0, -turn]);
    add(root, new THREE.SphereGeometry(0.8, 14, 10), brass, { at: [0, 0, 1.2] });
    // Finger marks.
    const smear = made("#b9a58f", "plain", 1.2);
    for (const [x, y] of [[3.4, 4], [4.8, 3], [5.8, 1.6]]) add(root, new THREE.CircleGeometry(1, 16).scale(0.7, 1, 1), smear, { at: [x, y, 1.3], turn: [0, 0, -0.7] });
  },

  key(root, { brass, box }) {
    const key = group(root);
    key.rotation.z = -0.5;
    add(key, new THREE.TorusGeometry(3, 0.8, 12, 32), brass, { at: [-7, 0, 0] });
    add(key, new THREE.TorusGeometry(1.3, 0.5, 10, 24), brass, { at: [-7, 0, 0] });
    limb(key, [-4, 0, 0], [9, 0, 0], 0.75, brass);
    for (const x of [-3.2, -1.6]) add(key, new THREE.TorusGeometry(0.9, 0.35, 8, 20).rotateY(Math.PI / 2), brass, { at: [x, 0, 0] });
    for (const [x, long] of [[5.4, 2.6], [7, 1.8], [8.6, 3]]) box(key, [1, long, 0.8], [x, -long / 2 - 0.4, 0], brass);
  },

  radio(root, { made, paints, paper, ink, brass, box, round, spin }) {
    const wood = paints.plain("#7a4f3a", { of: "wood", span: 30 });
    box(root, [20, 11, 7], [0, 0, 0], wood);
    box(root, [21, 0.8, 7.8], [0, 5.8, 0], wood);
    box(root, [21, 0.8, 7.8], [0, -5.6, 0], wood);
    box(root, [10.4, 8, 0.3], [-4, 0, 3.5], made("#c9ab7a", "rug"));
    for (let i = 0; i < 5; i++) box(root, [0.5, 8, 0.5], [-8 + i * 2, 0, 3.7], wood);
    box(root, [6.4, 2.6, 0.3], [5.6, 2.4, 3.5], paper);
    for (let i = 0; i < 7; i++) box(root, [0.16, i % 2 ? 0.8 : 1.4, 0.1], [3 + i * 0.86, 2.8, 3.7], ink);
    box(root, [0.24, 2.2, 0.12], [6.2, 2.4, 3.76], made("#b8434f", "plain"));
    for (const x of [4, 7.4]) spin(root, [[1.3, 0], [1.3, 0.8], [0.9, 1.2], [0, 1.2]], [x, -2, 3.5], brass, UP);
    round(root, [0.24, 0.24, 10], [8.4, 10, -2], brass, [0, 0, -0.25]);
  },

  compass(root, { made, paper, ink, brass, box, round, spin }) {
    spin(root, [[0, 0], [7.6, 0], [8.4, 0.6], [8.4, 2], [7.8, 2.6], [7, 2]], [0, -1, -1], brass, UP);
    add(root, new THREE.TorusGeometry(1.8, 0.4, 10, 26), brass, { at: [0, 9, 0] });
    round(root, [7.2, 7.2, 0.3], [0, -1, 0.8], paper, UP);
    add(root, star(5.6, 0.3), made("#d6c3a0", "metal"), { at: [0, -1, 1] });
    marks(16, (turn, i) => box(root, [0.3, i % 4 ? 0.7 : 1.5, 0.1], [Math.sin(turn) * 6.2, Math.cos(turn) * 6.2 - 1, 1], ink, [0, 0, -turn]));
    for (const [side, color] of [[1, "#b8434f"], [-1, "#3a4a5e"]] as const) {
      add(root, new THREE.ConeGeometry(0.8, 5, 4).scale(1, 1, 0.3), made(color, "plain", 0.5), { at: [side * 1.5, side * 2 - 1, 1.6], turn: [0, 0, side > 0 ? -0.64 : Math.PI - 0.64] });
    }
    const crack = made("#8d93a5", "plain", 0.4);
    for (const [x, y, long, turn] of [[2, -3, 7, 0.9], [-2.4, -2, 5, -0.5], [3.4, 1.4, 4, 2.1]]) box(root, [0.16, long, 0.08], [x, y, 1.9], crack, [0, 0, turn]);
  },

  pillow(root, { made, ink, box }) {
    const linen = made("#fbf6ee", "cloth");
    for (const side of [1, -1]) {
      add(root, sheet((u, v) => {
        const [x, z] = [u * 2 - 1, (v * 2 - 1) * -side];
        return [x * 11 * (1 - 0.05 * (1 - x * x)), side * 2.6 * ((1 - x ** 4) * (1 - z ** 4)) ** 0.6, z * 7.4];
      }, 24, 18), linen);
    }
    box(root, [4, 1.4, 2.8], [1, 3, 0.6], made("#5a2f2a", "plain", 0.6), [0, 0.4, 0]);
    box(root, [4.1, 0.5, 2.9], [1, 2.9, 0.6], made("#d9a94e", "paper"), [0, 0.4, 0]);
    box(root, [2, 0.1, 0.4], [1, 3.75, 0.6], ink, [0, 0.4, 0]);
  },

  boots(root, { made }) {
    for (const [i, color] of ["#6b432f", "#33404e", "#8a5a3a"].entries()) {
      const leather = made(color, "leather");
      const sole = made("#2b2029", "plain");
      for (const side of [-1, 1]) {
        const boot = group(root, [(i - 1) * 9.4 + side * 2.1, -4, side * 0.3]);
        add(boot, sheet((u, v) => {
          const turn = -u * FULL;
          const r = 1.7 + v * 0.34 - Math.sin(v * Math.PI) * 0.16;
          return [Math.cos(turn) * r, 1 + v * 9, Math.sin(turn) * r * 1.1 - 0.9];
        }, 18, 8), leather);
        add(boot, new THREE.SphereGeometry(1, 18, 12), leather, { at: [0, 1.4, 1.2], scale: [1.8, 1.7, 3.5] });
        add(boot, new THREE.SphereGeometry(1, 18, 8), sole, { at: [0, 0.1, 0.7], scale: [2, 0.6, 4.1] });
        add(boot, new THREE.TorusGeometry(2.05, 0.3, 8, 22).rotateX(Math.PI / 2), made("#d9c8a8", "rug"), { at: [0, 10, -0.9], scale: [1, 1, 1.1] });
        for (let n = 0; n < 4; n++) limb(boot, [-0.9, 3.6 + n * 1.5, 1.3 - n * 0.1], [0.9, 3.9 + n * 1.5, 1.3 - n * 0.1], 0.14, made("#f1e4c8", "cloth"));
      }
    }
  },

  trophy(root, { made, paper, ink, box, spin }) {
    const silver = made("#d3d6de", "metal", 0.8);
    spin(root, [[0, 0], [3, 0], [3.2, 0.6], [1.2, 1.6], [0.9, 4], [1.6, 5], [4, 7], [5.4, 10.6], [5.8, 13.6], [6.2, 14], [5.6, 14], [5, 10.8], [3.4, 7.4], [0, 6]], [0, -4.6, 0], silver);
    for (const side of [-1, 1]) {
      const ear: Vec[] = [[side * 5.5, 8, 0], [side * 8, 8.8, 0], [side * 8.8, 6, 0], [side * 6.6, 3.4, 0], [side * 3.6, 2.6, 0]];
      add(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ear.map((at) => new THREE.Vector3(...at))), 26, 0.5, 10), silver);
    }
    const stone = made("#4a4652", "marble");
    box(root, [8.4, 4.6, 8.4], [0, -6.9, 0], stone);
    // The corner that broke off is lighter inside.
    add(root, new THREE.OctahedronGeometry(1.7), made("#b9b3bf", "stone"), { at: [4, -5, 4] });
    box(root, [5, 1.6, 0.2], [0, -7, 4.3], silver);
    // Typed pages are still around its foot.
    for (const [x, turn] of [[-6, 0.5], [5.4, -0.8]]) {
      const leaf = group(root, [x, -8.6, 2]);
      leaf.rotation.set(-1.2, 0, turn);
      box(leaf, [7, 9, 0.16], [0, 0, 0], paper);
      for (let i = 0; i < 5; i++) box(leaf, [5.2 - (i % 3), 0.3, 0.1], [-(i % 3) / 2, 3 - i * 1.4, 0.12], ink);
    }
  },

  axe(root, { made }) {
    const ash = made("#a87a4c", "wood", 1, 26);
    const steel = made("#8f95a3", "metal", 1.2);
    const tilt = group(root);
    tilt.rotation.z = 1.05;
    limb(tilt, [0, -12, 0], [0, 9, 0], 0.85, ash);
    // A long bent point on one side, and a flat blade on the other.
    add(tilt, sheet((u, v) => {
      const turn = -u * FULL;
      const r = 0.95 * (1 - v) ** 0.7 + 0.03;
      return [v * 10, 9.4 - v * v * 3 + Math.cos(turn) * r, Math.sin(turn) * r * 0.6];
    }, 12, 14), steel);
    add(tilt, sheet((u, v) => {
      const turn = -u * FULL;
      return [-v * 5.4, 9.4 - v * 0.8 + Math.cos(turn) * (0.9 - v * 0.7), Math.sin(turn) * (0.55 + v * 1.9)];
    }, 14, 8), steel);
    add(tilt, new THREE.ConeGeometry(0.7, 4, 12), steel, { at: [0, -13.6, 0], turn: [Math.PI, 0, 0] });
    for (const y of [-6, 2]) add(tilt, new THREE.TorusGeometry(0.95, 0.24, 8, 20).rotateX(Math.PI / 2), made("#c9ab7a", "cloth"), { at: [0, y, 0] });
  },

  star(root, { brass, spin, made }) {
    add(root, star(10, 2.4), brass, { at: [0, 2, 0] });
    spin(root, [[0, 0], [4.6, 0], [4.8, 0.8], [2.4, 1.6], [1.2, 2.6], [1, 4]], [0, -11, 0], brass);
    for (const [x, y] of [[3, 5], [-4, 0.6]]) add(root, new THREE.SphereGeometry(0.5, 8, 6), made("#8a6a3a", "rug"), { at: [x, y, 1.6] });
  },

  record(root, { made, paints, paper, ink, box, round }) {
    const cover = group(root, [-3.4, -0.6, -0.8]);
    box(cover, [17, 17, 0.5], [0, 0, 0], paints.plain("#7a5290", { of: "paper", span: 20 }));
    box(cover, [13, 2, 0.1], [0, 6, 0.3], paper);
    for (let i = 0; i < 9; i++) box(cover, [1.1, 6, 0.1], [(i - 4) * 1.3, -3.4, 0.3], paper);
    for (const i of [0, 1, 3, 4, 5, 7]) box(cover, [0.7, 3.6, 0.12], [(i - 3.5) * 1.3, -2.2, 0.36], ink);
    const black = made("#1f1a24", "plain", 0.3);
    round(root, [8, 8, 0.3], [5, 0.6, 0], black, UP);
    for (const r of [7.2, 6.3, 5.4, 4.5, 3.7]) add(root, new THREE.TorusGeometry(r, 0.07, 6, 60), made("#4a4452", "plain", 0.3), { at: [5, 0.6, 0.18] });
    round(root, [2.7, 2.7, 0.36], [5, 0.6, 0.02], made("#d9a94e", "paper"), UP);
    round(root, [0.4, 0.4, 0.42], [5, 0.6, 0.02], ink, UP);
  },

  phone(root, { made, paper, ink, brass, box, round }) {
    const black = made("#2b2530", "plain", 0.35);
    add(root, turned([[0, 0], [8, 0], [8.4, 0.8], [7.4, 3], [5, 6], [4, 7.4], [0, 7.6]], 4).rotateY(Math.PI / 4), black, { at: [0, -5, 0], scale: [1.1, 1, 0.9] });
    const dial = group(root, [0, -1.4, 4.3]);
    dial.rotation.x = -0.72;
    round(dial, [3.5, 3.5, 0.6], [0, 0, 0], brass, UP);
    marks(10, (turn) => round(dial, [0.62, 0.62, 0.3], [Math.sin(turn) * 2.5, Math.cos(turn) * 2.5, 0.3], paper, UP));
    round(dial, [1.3, 1.3, 0.3], [0, 0, 0.34], paper, UP);
    // What you hold to your ear.
    limb(root, [-7, 5.6, 0], [7, 5.6, 0], 1, black);
    for (const side of [-1, 1]) {
      add(root, turned([[0, 0], [2, 0], [2.3, 0.8], [1.5, 2.6], [0, 2.8]], 22), black, { at: [side * 7.6, 3.4, 0], turn: [0, 0, side * 0.24] });
      limb(root, [side * 2.6, 2, 0], [side * 3.2, 4.8, 0], 0.55, brass);
    }
    const card = group(root, [5, -3.6, 5.4]);
    card.rotation.set(-0.5, 0.3, 0.1);
    box(card, [7, 4.4, 0.16], [0, 0, 0], paper);
    for (let i = 0; i < 2; i++) box(card, [5 - i * 1.6, 0.4, 0.1], [-i * 0.8, 0.7 - i * 1.4, 0.12], ink);
  },

  photo(root, { made, paper, ink, box, round }) {
    box(root, [22, 15, 0.3], [0, 0, 0], paper);
    const grey = (light: number) => made(`#${new THREE.Color(light, light * 0.9, light * 0.78).getHexString()}`, "paper");
    box(root, [20, 13, 0.1], [0, 0, 0.16], grey(0.62));
    // The hotel, with a star over its door.
    box(root, [15, 8.4, 0.1], [0, 1.4, 0.24], grey(0.34));
    for (let i = 0; i < 10; i++) box(root, [1.3, 1.5, 0.1], [-6 + (i % 5) * 3, i < 5 ? 3.6 : 0.9, 0.3], grey(0.8));
    add(root, star(1.2, 0.1), grey(0.9), { at: [0, 6.3, 0.3] });
    // Four of them stand, and one sits at a piano.
    for (const [i, x] of [-7.2, -4.4, -1.8, 0.9].entries()) {
      box(root, [1.8, 4.4, 0.12], [x, -3.6 + (i % 2) * 0.3, 0.36], grey(i % 2 ? 0.16 : 0.1));
      round(root, [0.85, 0.85, 0.14], [x, -0.6 + (i % 2) * 0.3, 0.38], grey(0.75), UP);
    }
    box(root, [4, 3.4, 0.14], [7.2, -3.8, 0.38], ink);
    box(root, [1.5, 0.5, 0.16], [4.8, -3.4, 0.4], grey(0.9));
    box(root, [1.7, 3, 0.12], [3.6, -4, 0.4], grey(0.2));
    round(root, [0.85, 0.85, 0.14], [3.8, -1.7, 0.42], grey(0.75), UP);
  },

  napkins(root, { made }) {
    const linen = made("#fbf6ee", "cloth");
    for (let i = 0; i < 3; i++) {
      // Good ones on the left, a heap on the right.
      const fan = group(root, [-6.5 + (i % 2) * 4, -3, i * 4 - 4]);
      for (let n = 0; n < 7; n++) {
        add(fan, new THREE.ConeGeometry(1.5, 8, 4).scale(1, 1, 0.3), linen, { at: [(n - 3) * 0.95, 3.4 - Math.abs(n - 3) * 0.35, 0], turn: [0, 0, (3 - n) * 0.28] });
      }
    }
    for (const [x, y, z, r, turn] of [[5, -2, 0, 3.6, 0.3], [8, -2.4, 3, 2.8, 1.2], [4.4, -2.5, 4.6, 2.7, 2.1], [8.2, -2.3, -3, 3, 0.8], [6.4, 0.4, 0.8, 2.6, 1.7]]) {
      add(root, sheet((u, v) => {
        const [a, b] = [-u * FULL, v * Math.PI];
        const far = r * (1 + Math.sin(a * 3 + b * 4 + turn) * 0.2 + Math.sin(a * 5 - b * 3) * 0.12);
        return [Math.cos(a) * Math.sin(b) * far, -Math.cos(b) * far * 0.62, Math.sin(a) * Math.sin(b) * far];
      }, 22, 14), linen, { at: [x, y, z], turn: [0, turn, 0] });
    }
  },

  wine(root, { made, paper, ink, box, round, spin }) {
    spin(root, [[0, 0.6], [2.6, 0], [3.4, 0.4], [3.5, 8], [3, 10], [1.5, 12.6], [1.2, 15.4], [1.5, 15.6], [1.5, 16.2], [0, 16.2]], [0, -9, 0], made("#2f4a38", "plain", 0.2));
    spin(root, [[1.7, 0], [1.4, 3.6], [1.9, 4], [1.9, 5], [1.2, 6], [0, 6.2]], [0, 3.2, 0], made("#d9a94e", "metal", 1.3));
    round(root, [3.6, 3.6, 4.4], [0, -4.4, 0], paper);
    add(root, star(1.3, 0.3), made("#d9a94e", "metal"), { at: [0, -3.6, 3.6] });
    box(root, [3, 0.4, 0.2], [0, -5.7, 3.56], ink);
  },
};
