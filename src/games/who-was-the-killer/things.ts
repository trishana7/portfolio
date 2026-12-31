// The clues in 3D, as you find them in the house and as you hold them.
import * as THREE from "three";

import { add, group, limb, type Vec } from "@/three/shapes";

import type { Paints } from "../paints";
import type { Model } from "./cases";
import type { Colors } from "./colors";

const PAPER = "#fbf3e4";
const INK = "#4b3a52";
const BRASS = "#d9a94e";
const STEEL = "#c3c8d2";

/** Something about 20 wide, with its middle at the origin. Flat things face +z. */
export function createThing(paints: Paints<Colors>, model: Model) {
  const root = new THREE.Group();
  const paper = paints.plain(PAPER);
  const ink = paints.plain(INK);
  const brass = paints.plain(BRASS);
  const box = (parent: THREE.Object3D, size: Vec, at: Vec, material: THREE.Material, turn?: Vec) =>
    add(parent, new THREE.BoxGeometry(...size), material, { at, turn });
  const round = (parent: THREE.Object3D, [top, bottom, tall]: Vec, at: Vec, material: THREE.Material, turn?: Vec) =>
    add(parent, new THREE.CylinderGeometry(top, bottom, tall, 24), material, { at, turn });

  /** Lines of writing, on both sides of a sheet, so that it looks right from behind too. */
  function write(parent: THREE.Object3D, wide: number, rows: number[]) {
    rows.forEach((long, i) => {
      for (const side of [-1, 1]) {
        box(parent, [wide * long, 0.5, 0.05], [(wide * (long - 1)) / 2, (rows.length / 2 - i - 0.5) * 2.1, side * 0.13], ink);
      }
    });
  }

  if (model === "letter") {
    box(root, [15, 19, 0.2], [0, 0, 0], paper);
    write(root, 11, [0.4, 1, 0.9, 1, 0.7, 0.3]);
    round(root, [1.6, 1.6, 0.6], [4.6, -7, 0], paints.plain("#a83b46"), [Math.PI / 2, 0, 0]);
  } else if (model === "note") {
    box(root, [15, 12, 0.2], [0, 0, 0], paints.plain("#ffe9a8"));
    write(root, 11, [0.9, 0.6, 0.35]);
    add(root, new THREE.SphereGeometry(0.9, 14, 10), paints.plain("#c4503f"), { at: [0, 5, 0.6] });
  } else if (model === "torn") {
    for (const side of [-1, 1]) {
      const half = group(root, [side * 4.8, side * 0.7, 0]);
      half.rotation.z = side * -0.14;
      box(half, [7.4, 17, 0.2], [0, 0, 0], paper);
      // The torn edge.
      for (let i = 0; i < 6; i++) box(half, [1.7, 1.7, 0.2], [side * -3.7, i * 2.9 - 7.2, 0], paper, [0, 0, Math.PI / 4]);
      write(half, 5.4, side < 0 ? [0.7, 1, 1, 0.8, 1] : [1, 0.8, 1, 1, 0.3]);
    }
  } else if (model === "music") {
    for (const side of [-1, 1]) {
      const page = group(root, [side * 6.6, 0, 0.9]);
      page.rotation.y = side * -0.16;
      box(page, [13, 17, 0.2], [0, 0, 0], paper);
      for (const y of [5.4, 0.6, -4.2]) {
        for (let line = 0; line < 4; line++) box(page, [10.6, 0.13, 0.05], [0, y + line * 0.85 - 1.3, 0.14], ink);
        for (let i = 0; i < 5; i++) {
          const high = ((i * 5 + (side > 0 ? 2 : 0) + Math.round(y)) % 4) * 0.7 - 1.2;
          add(page, new THREE.SphereGeometry(0.55, 8, 6), ink, { at: [i * 2.1 - 4.2, y + high, 0.2], scale: [1.2, 0.9, 0.4] });
          box(page, [0.18, 2.6, 0.08], [i * 2.1 - 3.6, y + high + 1.3, 0.2], ink);
        }
      }
    }
    // What Tara wrote.
    const pen = paints.plain("#b8434f");
    box(root, [7, 0.5, 0.06], [6.8, -7.1, 1.1], pen, [0, -0.16, 0.05]);
  } else if (model === "cups") {
    const china = paints.plain("#fff4e6");
    const tea = paints.plain("#7a4a2c");
    round(root, [11, 10.4, 0.9], [0, -4, 0], paints.matt((p) => p.edge));
    for (const side of [-1, 1]) {
      const cup = group(root, [side * 4.8, -3.4, side * 1.6]);
      round(cup, [3.6, 3.2, 0.5], [0, 0.2, 0], china);
      round(cup, [2.7, 1.7, 4], [0, 2.4, 0], side < 0 ? china : paints.plain("#e4b3b0"));
      round(cup, [2.3, 2.3, 0.1], [0, 4.42, 0], tea);
      add(cup, new THREE.TorusGeometry(1.2, 0.36, 8, 18), side < 0 ? china : paints.plain("#e4b3b0"), { at: [side * 3, 2.5, 0] });
    }
    // Sugar at the bottom of one.
    round(root, [1.4, 1.4, 0.12], [4.8, 1.1, 1.6], china);
  } else if (model === "knife") {
    const blade = new THREE.Shape([
      new THREE.Vector2(0, -1.5),
      new THREE.Vector2(13, -1.5),
      new THREE.Vector2(15.5, 1.4),
      new THREE.Vector2(0, 1.8),
    ]);
    // Dust makes it dull.
    add(root, new THREE.ExtrudeGeometry(blade, { depth: 0.35, bevelEnabled: false }), paints.plain("#a9a49f"), { at: [-4, 0, -0.17] });
    box(root, [8.4, 2.6, 1.3], [-8, 0.1, 0], paints.plain("#5a3a30"));
    for (const x of [-10.4, -8, -5.6]) round(root, [0.35, 0.35, 1.5], [x, 0.1, 0], brass, [Math.PI / 2, 0, 0]);
    for (const [x, y] of [[0, 0.4], [3, -0.6], [6, 0.7], [9, -0.2]]) {
      add(root, new THREE.SphereGeometry(0.8, 8, 6), paints.plain("#c4beb6"), { at: [x, y, 0.2], scale: [1.4, 0.7, 0.3] });
    }
  } else if (model === "pills") {
    round(root, [4.4, 4.4, 11], [0, -1.5, 0], paints.plain("#c9793f"));
    round(root, [4.5, 4.5, 6], [0, -1.8, 0], paper);
    round(root, [4.9, 4.9, 3], [0, 5.4, 0], paints.plain("#fff8ef"));
    box(root, [4, 0.7, 0.2], [0, -0.6, 4.5], ink);
    box(root, [3, 0.5, 0.2], [0, -2.2, 4.5], ink);
    // The seal goes over the lid.
    box(root, [2, 5.4, 10], [0, 4.6, 0], paints.plain("#b8434f"));
  } else if (model === "watch") {
    const strap = paints.plain("#5a3a30");
    box(root, [3.8, 9, 0.9], [0, 8.6, -0.3], strap, [0.18, 0, 0]);
    box(root, [3.8, 9, 0.9], [0, -8.6, -0.3], strap, [-0.18, 0, 0]);
    round(root, [5.6, 5.6, 1.8], [0, 0, 0], brass, [Math.PI / 2, 0, 0]);
    round(root, [4.7, 4.7, 0.3], [0, 0, 0.9], paper, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      box(root, [0.35, i % 3 ? 0.6 : 1.1, 0.1], [Math.sin(turn) * 3.9, Math.cos(turn) * 3.9, 1.1], ink, [0, 0, -turn]);
    }
    // Nine o'clock.
    box(root, [0.35, 3.4, 0.1], [0, 1.6, 1.25], ink);
    box(root, [2.4, 0.5, 0.1], [-1.1, 0, 1.25], ink);
    // The glass is cracked.
    const crack = paints.plain("#8d93a5");
    for (const [x, y, long, turn] of [[1.4, -1, 5, 0.8], [2.4, 0.6, 3.4, -0.4], [0.6, -2.4, 3.2, 1.9], [-1, 1.4, 3, 2.5]]) {
      box(root, [0.14, long, 0.08], [x, y, 1.4], crack, [0, 0, turn]);
    }
  } else {
    round(root, [2, 5.4, 1.6], [0, -10, 0], brass);
    round(root, [1.1, 2, 1.6], [0, -8.4, 0], brass);
    // It is bent where it hit him.
    limb(root, [0, -8, 0], [0, 0, 0], 1.05, brass);
    limb(root, [0, 0, 0], [2.2, 8, 0], 1.05, brass);
    add(root, new THREE.SphereGeometry(1.9, 16, 12), brass, { at: [0, 0, 0] });
    round(root, [3.2, 1.7, 1.8], [2.6, 9.4, 0], brass, [0, 0, -0.27]);
    round(root, [1.2, 1.2, 1.8], [3, 10.8, 0], paints.plain(STEEL), [0, 0, -0.27]);
    for (const [x, y, z] of [[-3, -9.2, 2.6], [1.8, -8.8, 3], [3.6, -9.4, -1]]) {
      add(root, new THREE.SphereGeometry(0.9, 8, 6), paints.plain("#4a3027"), { at: [x, y, z] });
    }
  }
  return root;
}

/** How a clue lies in its room, for those that you can see before you pick them up. */
export const lying: Partial<Record<Model, { lift: number; turn: Vec; size?: number }>> = {
  cups: { lift: -3.4, turn: [0, 0.5, 0] },
  music: { lift: 11, turn: [-0.2, 0, 0] },
  note: { lift: 0, turn: [0, 0, 0.06] },
  candlestick: { lift: 0, turn: [0.3, 0.6, 0.5], size: 0.8 },
};
