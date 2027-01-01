// The clues in 3D, as you find them in the house and as you hold them.
import * as THREE from "three";

import { add, group, limb, sheet, softBox, turned, type Vec } from "@/three/shapes";
import type { Surface } from "@/three/surfaces";

import type { Paints } from "../paints";
import type { Model, Thing } from "./cases";
import type { Colors } from "./colors";
import { finds } from "./finds";

const PAPER = "#fbf3e4";
const INK = "#4b3a52";
const BRASS = "#d9a94e";
const STEEL = "#c3c8d2";

/** What all clues are put together from. */
export function createTools(paints: Paints<Colors>, color = INK) {
  // What you hold is close to your eyes, so its surfaces are finer than those of a room.
  const made = (color: string, of: Surface, rough = 1, span = 14) => paints.plain(color, { of, rough, span });
  const paper = made(PAPER, "paper");
  const ink = made(color, "plain");
  const brass = made(BRASS, "metal", 1, 16);
  const box = (parent: THREE.Object3D, size: Vec, at: Vec, material: THREE.Material, turn?: Vec) =>
    add(parent, softBox(...size, Math.min(0.35, Math.min(...size) * 0.3)), material, { at, turn });
  const round = (parent: THREE.Object3D, [top, bottom, tall]: Vec, at: Vec, material: THREE.Material, turn?: Vec) =>
    add(parent, new THREE.CylinderGeometry(top, bottom, tall, 28), material, { at, turn });
  const spin = (parent: THREE.Object3D, profile: [number, number][], at: Vec, material: THREE.Material, turn?: Vec) =>
    add(parent, turned(profile, 32), material, { at, turn });
  /** A sheet that was folded and is not quite flat any more. It looks right from both sides. */
  const page = (parent: THREE.Object3D, wide: number, tall: number, material: THREE.Material, folds: number, at: Vec = [0, 0, 0], ragged?: (v: number) => number) => {
    for (const side of [1, -1]) {
      const geometry = sheet((u, v) => {
        const x = (u - 0.5) * wide;
        const y = (v - 0.5) * tall;
        const crease = folds ? Math.abs(((v * folds + 0.5) % 1) - 0.5) * 0.16 - 0.04 : 0;
        // The corners curl a little.
        const curl = ((x / wide) * (y / tall)) ** 2 * 7;
        const edge = ragged && u === 0 ? ragged(v) : 0;
        return [side * x + (side > 0 ? edge : 0) + (ragged && side < 0 && u === 1 ? ragged(v) : 0), y, crease + curl + side * 0.05];
      }, 10, 24);
      add(parent, geometry, material, { at });
    }
  };

  /** Lines of writing, on both sides of a sheet, so that it looks right from behind too. */
  function write(parent: THREE.Object3D, wide: number, rows: number[]) {
    rows.forEach((long, i) => {
      for (const side of [-1, 1]) {
        box(parent, [wide * long, 0.5, 0.05], [(wide * (long - 1)) / 2, (rows.length / 2 - i - 0.5) * 2.1, side * 0.13], ink);
      }
    });
  }
  return { paints, made, paper, ink, brass, box, round, spin, page, write };
}

export type Tools = ReturnType<typeof createTools>;

/** Something about 20 wide, with its middle at the origin. Flat things face +z. */
export function createThing(paints: Paints<Colors>, { model, hour = 9, ink: color }: Pick<Thing, "model" | "hour" | "ink">) {
  const root = new THREE.Group();
  const tools = createTools(paints, color);
  const find = finds[model];
  if (find) {
    find(root, tools);
    return root;
  }
  const { made, paper, ink, brass, box, round, spin, page, write } = tools;

  if (model === "letter") {
    page(root, 15, 19, paper, 3);
    write(root, 11, [0.4, 1, 0.9, 1, 0.7, 0.3]);
    // A seal of wax that ran before it was pressed.
    const wax = made("#a83b46", "plain", 0.6);
    for (const [x, y, r] of [[4.6, -7, 1.7], [5.7, -7.7, 0.9], [3.8, -8, 0.8], [5, -5.9, 0.7]]) {
      add(root, new THREE.SphereGeometry(r, 20, 12), wax, { at: [x, y, 0.1], scale: [1, 1, 0.34] });
    }
    add(root, new THREE.TorusGeometry(1.05, 0.16, 8, 28), wax, { at: [4.6, -7, 0.62] });
    for (const turn of [0, Math.PI / 3, -Math.PI / 3]) box(root, [0.22, 1.5, 0.2], [4.6, -7, 0.62], wax, [0, 0, turn]);
  } else if (model === "note") {
    page(root, 15, 12, made("#ffe9a8", "paper"), 0);
    write(root, 11, [0.9, 0.6, 0.35]);
    const pin = made("#c4503f", "plain", 0.5);
    spin(root, [[0, 0], [0.9, 0], [1, 0.3], [0.55, 0.7], [0.5, 1.3], [0.85, 1.6], [0.8, 2], [0, 2.2]], [0, 5, 0.3], pin, [Math.PI / 2, 0, 0]);
  } else if (model === "torn") {
    for (const side of [-1, 1]) {
      const half = group(root, [side * 4.8, side * 0.7, 0]);
      half.rotation.z = side * -0.14;
      // The edge in the middle is torn. The other half turns around, so that its edge is there too.
      const torn = group(half);
      if (side < 0) torn.rotation.z = Math.PI;
      page(torn, 7.4, 17, paper, 2, [0, 0, 0], (v) => Math.sin(v * 21) * 0.34 + Math.sin(v * 47 + side) * 0.3 - 0.3);
      write(half, 5.4, side < 0 ? [0.7, 1, 1, 0.8, 1] : [1, 0.8, 1, 1, 0.3]);
    }
  } else if (model === "music") {
    for (const side of [-1, 1]) {
      const half = group(root, [side * 6.6, 0, 0.9]);
      half.rotation.y = side * -0.16;
      page(half, 13, 17, paper, 0);
      for (const y of [5.4, 0.6, -4.2]) {
        for (let line = 0; line < 5; line++) box(half, [10.6, 0.09, 0.05], [0, y + line * 0.7 - 1.4, 0.14], ink);
        for (let i = 0; i < 5; i++) {
          const high = ((i * 5 + (side > 0 ? 2 : 0) + Math.round(y)) % 4) * 0.7 - 1.2;
          add(half, new THREE.SphereGeometry(0.55, 12, 8), ink, { at: [i * 2.1 - 4.2, y + high, 0.2], scale: [1.2, 0.9, 0.4], turn: [0, 0, 0.35] });
          box(half, [0.16, 2.6, 0.08], [i * 2.1 - 3.6, y + high + 1.3, 0.2], ink);
          if (i % 2) box(half, [2.1, 0.34, 0.08], [i * 2.1 - 4.6, y + high + 2.5, 0.2], ink, [0, 0, 0.1]);
        }
      }
    }
    // What Tara wrote.
    const pen = made("#b8434f", "plain");
    const line = [[3.6, -7.2], [4.2, -6.2], [4.6, -7.4], [5.4, -6.5], [6, -7.3], [6.7, -6.6], [7.3, -7.3], [8.2, -6.7], [10.2, -6.9]];
    add(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 1.12 + (x - 6.8) * 0.16))), 60, 0.14, 6), pen);
  } else if (model === "cups") {
    const china = made("#fff4e6", "plain", 0.3);
    const tea = made("#7a4a2c", "plain", 0.15);
    const tray = paints.matt((p) => p.edge, { of: "wood", span: 24 });
    spin(root, [[0, 0], [10.4, 0], [11.4, 1.1], [11.1, 1.3], [10.2, 0.6], [0, 0.6]], [0, -4.4, 0], tray);
    for (const side of [-1, 1]) {
      const cup = group(root, [side * 4.8, -3.4, side * 1.6]);
      const glaze = side < 0 ? china : made("#e4b3b0", "plain", 0.3);
      spin(cup, [[0, 0], [1.8, 0], [2, 0.25], [3.9, 0.8], [3.9, 1], [1.8, 0.5], [0, 0.5]], [0, -0.2, 0], china);
      spin(cup, [[1.2, 0], [1.4, 0.4], [1.1, 0.7], [2, 1.5], [2.6, 3], [2.85, 4.4], [2.7, 4.5], [2.4, 3.2], [1.6, 1.6], [0, 1.1]], [0, 0.3, 0], glaze);
      spin(cup, [[2.62, 0], [0, 0.02]], [0, 4.1, 0], tea);
      add(cup, new THREE.TorusGeometry(2.79, 0.09, 6, 36).rotateX(Math.PI / 2), brass, { at: [0, 4.75, 0] });
      const ear: Vec[] = [[side * 2.5, 4, 0], [side * 3.9, 4.2, 0], [side * 4.3, 3, 0], [side * 3.3, 1.8, 0], [side * 2.2, 1.9, 0]];
      add(cup, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ear.map((at) => new THREE.Vector3(...at))), 20, 0.3, 8), glaze);
      limb(cup, [side * -3.2, 1, 1.4], [side * -1.8, 1.2, 3.4], 0.2, brass);
    }
    // Sugar at the bottom of one.
    for (const [x, z] of [[4.4, 1.2], [5.3, 1.9], [4.7, 2.3]]) box(root, [0.7, 0.4, 0.7], [x, 0.8, z], china, [0, x, 0]);
  } else if (model === "knife") {
    const blade = new THREE.Shape([
      new THREE.Vector2(0, -1.5),
      new THREE.Vector2(13, -1.5),
      new THREE.Vector2(15.5, 1.4),
      new THREE.Vector2(0, 1.8),
    ]);
    // Dust makes it dull.
    add(root, new THREE.ExtrudeGeometry(blade, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.3, bevelSegments: 1 }), made("#a9a49f", "metal", 1.7), { at: [-4, 0, -0.05] });
    box(root, [1.1, 3.4, 1.5], [-3.9, 0.1, 0], made(STEEL, "metal"));
    const handle = made("#5a3a30", "wood", 1, 20);
    add(root, sheet((u, v) => {
      const turn = -u * Math.PI * 2;
      const grip = 1 + Math.sin(v * Math.PI * 4 - 0.8) * 0.09 + (v > 0.86 ? (v - 0.86) * 1.6 : 0);
      const shut = Math.min(1, (1 - v) * 14 + 0.02);
      return [-4.2 - v * 8.4, 0.1 + Math.cos(turn) * 1.4 * grip * shut, Math.sin(turn) * 0.78 * grip * shut];
    }, 20, 20), handle);
    for (const x of [-10.6, -8.2, -5.8]) round(root, [0.36, 0.36, 1.75], [x, 0.1, 0], brass, [Math.PI / 2, 0, 0]);
    for (const [x, y] of [[0, 0.4], [3, -0.6], [6, 0.7], [9, -0.2]]) {
      add(root, new THREE.SphereGeometry(0.8, 12, 8), made("#c4beb6", "rug"), { at: [x, y, 0.2], scale: [1.4, 0.7, 0.3] });
    }
  } else if (model === "pills") {
    spin(root, [[0, 0], [3.9, 0], [4.4, 0.5], [4.4, 10], [3.8, 11], [3.8, 12]], [0, -7, 0], made("#c9793f", "plain", 0.25));
    round(root, [4.5, 4.5, 6], [0, -1.8, 0], paper);
    const lid = made("#fff8ef", "plain", 0.6);
    spin(root, [[4.8, 0], [4.9, 0.2], [4.9, 2.7], [4.5, 3.1], [0, 3.1]], [0, 3.9, 0], lid);
    for (let i = 0; i < 32; i++) {
      const turn = (i / 32) * Math.PI * 2;
      box(root, [0.34, 2.3, 0.4], [Math.sin(turn) * 4.9, 5.3, Math.cos(turn) * 4.9], lid, [0, turn, 0]);
    }
    box(root, [4, 0.7, 0.2], [0, -0.6, 4.5], ink);
    box(root, [3, 0.5, 0.2], [0, -2.2, 4.5], ink);
    // The seal goes over the lid.
    const band = made("#b8434f", "paper");
    box(root, [2, 0.14, 10.4], [0, 7.1, 0], band);
    for (const side of [-1, 1]) box(root, [2, 5.6, 0.14], [0, 4.4, side * 5.2], band);
  } else if (model === "watch") {
    const strap = made("#5a3a30", "leather", 1, 9);
    for (const side of [-1, 1]) {
      const end = group(root, [0, side * 8.6, -0.3]);
      end.rotation.x = side * 0.18;
      box(end, [3.8, 9, 0.8], [0, 0, 0], strap);
      // The stitches.
      for (const x of [-1.5, 1.5]) for (let i = 0; i < 9; i++) box(end, [0.14, 0.6, 0.1], [x, i - 4, 0.42], made("#c9a06f", "plain"));
      box(end, [4.4, 0.7, 1.2], [0, side * 2.6, 0], brass);
    }
    spin(root, [[0, 0], [5, 0], [5.6, 0.5], [5.6, 1.3], [5.2, 1.9], [4.7, 1.7]], [0, 0, -0.9], brass, [Math.PI / 2, 0, 0]);
    spin(root, [[0, 0], [0.9, 0.1], [0.9, 1.2], [0.5, 1.5], [0, 1.5]], [5.4, 0, 0], brass, [0, 0, -Math.PI / 2]);
    round(root, [4.7, 4.7, 0.3], [0, 0, 0.9], paper, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      box(root, [0.35, i % 3 ? 0.6 : 1.1, 0.1], [Math.sin(turn) * 3.9, Math.cos(turn) * 3.9, 1.1], ink, [0, 0, -turn]);
    }
    box(root, [0.35, 3.4, 0.1], [0, 1.6, 1.25], ink);
    const turn = (hour / 12) * Math.PI * 2;
    box(root, [0.5, 2.4, 0.1], [Math.sin(turn) * 1.1, Math.cos(turn) * 1.1, 1.3], ink, [0, 0, -turn]);
    // The glass is cracked.
    const crack = made("#8d93a5", "plain", 0.4);
    for (const [x, y, long, turn] of [[1.4, -1, 5, 0.8], [2.4, 0.6, 3.4, -0.4], [0.6, -2.4, 3.2, 1.9], [-1, 1.4, 3, 2.5]]) {
      box(root, [0.14, long, 0.08], [x, y, 1.4], crack, [0, 0, turn]);
    }
  } else {
    // One long profile, bent where it hit him.
    const profile = [
      [0, -10.8], [5.6, -10.8], [5.8, -10.4], [5.2, -9.9], [4.4, -9.8], [3.8, -9.3], [2, -8.8], [1.3, -8], [1.9, -7.4], [1.2, -6.8], [0.9, -5],
      [1.1, -3], [1.5, -1.6], [2.1, -0.6], [2.1, 0.4], [1.4, 1.2], [0.9, 2.4], [1, 4.4], [1.5, 6.4], [2, 7], [1.4, 7.6], [1.8, 8.4],
      [3.4, 9.2], [3.6, 9.8], [2.8, 9.9], [1.7, 9.4], [1.7, 11], [1.4, 11], [1.3, 9.6], [0, 9.6],
    ];
    add(root, sheet((u, v) => {
      const place = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(place));
      const [r, y] = [0, 1].map((n) => profile[i][n] + (profile[i + 1][n] - profile[i][n]) * (place - i));
      const turn = -u * Math.PI * 2;
      const bend = Math.max(0, y) * 0.27;
      return [Math.cos(turn) * r + bend * (y > 0 ? 1 + y * 0.012 : 1), y - Math.cos(turn) * r * (y > 1 ? 0.24 : 0), Math.sin(turn) * r];
    }, 32, (profile.length - 1) * 2), brass);
    // Earth from the pot.
    const earth = made("#4a3027", "rug");
    for (const [x, y, z, r] of [[-3, -9.4, 2.6, 0.9], [1.8, -8.9, 3, 0.8], [3.6, -9.6, -1, 1], [-1.6, -8.9, -2.6, 0.6], [4.4, -9.7, 1.6, 0.5]]) {
      add(root, new THREE.IcosahedronGeometry(r, 1), earth, { at: [x, y, z], scale: [1, 0.6, 1] });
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
  button: { lift: -14.6, turn: [-Math.PI / 2, 0, 0.4], size: 0.3 },
  cards: { lift: -7, turn: [-Math.PI / 2, 0, 0.2], size: 0.8 },
  ticket: { lift: -5.6, turn: [-Math.PI / 2, 0, 0.3], size: 0.5 },
  pan: { lift: -5.4, turn: [0, -0.5, 0] },
  radio: { lift: 0.6, turn: [0, 0.2, 0] },
  boots: { lift: -1, turn: [0, Math.PI, 0], size: 0.8 },
  axe: { lift: 0, turn: [0, -Math.PI / 2, 0] },
  record: { lift: -2, turn: [-0.3, -Math.PI / 2, 0], size: 0.9 },
  phone: { lift: 0.6, turn: [0, Math.PI, 0], size: 0.8 },
  photo: { lift: 0, turn: [-0.2, 0, 0], size: 0.6 },
  napkins: { lift: -3.4, turn: [0, 0.3, 0], size: 0.8 },
  wine: { lift: 2, turn: [0, 0, 0] },
};
