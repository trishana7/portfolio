// Houses, walls and the pagoda. Everything that sticks out of a wall is for looks only:
// where people and shots have to stop is in map.ts.
import * as THREE from "three";

import { rest } from "@/three/rest";
import { add, framed, group, limb, sheet, softBox, strand, turned, type Vec } from "@/three/shapes";

import { LAMP } from "../canvas";
import { type Paints, smallParts } from "../paints";
import type { Wall } from "../walls";
import { type House, houses, type Point, temple, walls } from "./map";
import { GOLD, type Scenery } from "./scenery";

/** Parts smaller than this are not drawn from further away than that. */
const [SMALL, NEAR] = [7.6, 620];
const WALL = 92;
/** Taller than people, because nobody can shoot over these. */
const FENCE = 82;

/** The wall under a roof with two slopes. Its ridge runs along x. */
function gable(long: number, wide: number, rise: number) {
  const shape = new THREE.Shape([new THREE.Vector2(-wide / 2, 0), new THREE.Vector2(wide / 2, 0), new THREE.Vector2(0, rise)]);
  return new THREE.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false }).translate(0, 0, -long / 2).rotateY(Math.PI / 2);
}

/** One side of a roof that hangs through and turns up at its corners. */
function sweep(bottom: number, top: number, rise: number, lift: number, under: boolean) {
  return sheet((u, v) => {
    const across = (under ? 1 - u : u) * 2 - 1;
    const half = THREE.MathUtils.lerp(bottom, top, v) / 2;
    const corner = Math.abs(across) ** 4 * (1 - v) ** 2;
    return [across * (half + corner * 7), rise * (v * 0.45 + v * v * 0.55) + corner * lift - (under ? 4 : 0), half + corner * 7];
  }, 16, under ? 2 : 6);
}

export async function createBuildings(paints: Paints<Scenery>) {
  const root = new THREE.Group();
  const wall = paints.matt((p) => p.wall, { of: "plaster", span: 110 });
  const wood = paints.matt((p) => p.crateEdge, "wood");
  const beam = paints.matt((p) => p.trunk, "wood");
  const blocks = paints.matt((p) => p.stone, { of: "block", span: 96 });
  const stone = paints.matt((p) => p.stone, { of: "stone", span: 80 });
  const brick = paints.matt((p) => p.crateEdge, "brick");
  const roofs = [0, 1, 2].map((i) => paints.matt((p) => p.roofs[i], "roof"));
  const cloths = [0, 1, 2].map((i) => paints.matt((p) => p.roofs[i], { of: "wood", rough: 0.8 }));
  const gold = paints.matt(GOLD, "metal");
  const iron = paints.plain("#3a3644", { of: "metal", rough: 1.8 });
  const light = paints.glow(LAMP);

  /** The same without soft edges, for small parts that there are many of. */
  const stick = (parent: THREE.Object3D, material: THREE.Material, size: Vec, at: Vec, turn?: Vec) =>
    add(parent, new THREE.BoxGeometry(...size), material, { at, turn });
  const box = (parent: THREE.Object3D, material: THREE.Material, size: Vec, at: Vec, turn?: Vec, soft = 0.8) =>
    add(parent, softBox(...size, Math.min(soft, Math.min(...size) * 0.3)), material, { at, turn });

  /** A window with a sill, bars and a shutter on both sides. Looks towards +z. */
  function pane(home: THREE.Object3D, at: Vec, turn: number, wide: number, tall: number, shutter?: THREE.Material) {
    const window = group(home, at);
    window.rotation.y = turn;
    add(window, framed(wide + 9, tall + 9, [[0, 0], [0, 2.6], [0.8, 3.4], [3.2, 3.4], [4.5, 1]], true), beam);
    add(window, new THREE.PlaneGeometry(wide, tall), light, { at: [0, 0, 0.8], shadow: false });
    stick(window, beam, [1.6, tall, 1.6], [0, 0, 1.6]);
    for (const y of [-tall / 6, tall / 6]) stick(window, beam, [wide, 1.4, 1.4], [0, y, 1.6]);
    box(window, stone, [wide + 15, 3, 7], [0, -tall / 2 - 5.6, 2.6]);
    if (!shutter) return;
    for (const side of [-1, 1]) {
      const leaf = group(window, [side * (wide / 2 + 5 + wide * 0.26), 0, 1.6]);
      leaf.rotation.y = side * -0.12;
      add(leaf, framed(wide * 0.5, tall + 6, [[0, 0], [0, 1.4], [0.4, 1.8], [2, 1.8], [2.4, 0.9]]), shutter);
      for (let i = 0; i < 6; i++) {
        add(leaf, new THREE.PlaneGeometry(wide * 0.5 - 4.4, 3.6), shutter, { at: [0, (i - 2.5) * ((tall + 1) / 6), 1.5], turn: [-0.5, 0, 0] });
      }
    }
  }

  function buildHouse({ x, y, w, h, roof }: House) {
    const home = group(root, [x + w / 2, 0, y + h / 2]);
    box(home, wall, [w, WALL, h], [0, WALL / 2, 0]);
    box(home, blocks, [w + 6, 15, h + 6], [0, 7.5, 0], undefined, 1.6);
    box(home, stone, [w + 8, 2.6, h + 8], [0, 15.6, 0], undefined, 1);
    // A frame of beams: corners, rails and braces.
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) box(home, beam, [8, WALL - 16, 8], [(dx * (w - 5)) / 2, WALL / 2 + 8, (dz * (h - 5)) / 2]);
    }
    for (const side of [-1, 1]) {
      for (const [long, turn, out] of [[w, 0, h / 2], [h, Math.PI / 2, w / 2]]) {
        const face = group(home);
        face.rotation.y = turn + (side < 0 ? Math.PI : 0);
        box(face, beam, [long, 6, 3], [0, WALL - 4, out + 0.4]);
        for (const dx of [-1, 1]) box(face, beam, [4.4, 30, 2.4], [dx * (long / 2 - 14), WALL - 18, out + 0.2], [0, 0, dx * -0.72]);
      }
    }

    const long = w > h;
    const top = group(home, [0, WALL, 0]);
    if (!long) top.rotation.y = Math.PI / 2;
    const [length, width] = long ? [w, h] : [h, w];
    const rise = width * 0.42;
    // The wall goes up under the roof, and the roof sticks out over it.
    add(top, gable(length - 2, width, rise), wall);
    const slope = Math.atan2(rise, width / 2);
    const down = Math.hypot(rise, width / 2) + 16;
    for (const side of [-1, 1]) {
      const plate = group(top, [0, width * 0.21 - 2, side * (width / 4 + 3)]);
      plate.rotation.x = side * slope;
      box(plate, beam, [length + 24, 3, down - 2], [0, -1.6, 0]);
      box(plate, roofs[roof], [length + 26, 4.4, down], [0, 1.6, 0], undefined, 1.4);
      // The last row of tiles, and the ends of the rafters under it.
      const edge = side * (down / 2);
      const tiles = Math.round((length + 24) / 9);
      for (let i = 0; i < tiles; i++) {
        const at = ((i + 0.5) / tiles - 0.5) * (length + 24);
        add(plate, new THREE.CylinderGeometry(4, 4, 9, 7, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), roofs[roof], { at: [at, 1, edge - side * 3] });
      }
      for (let i = 0; i < 6; i++) stick(plate, beam, [4, 4.4, 13], [((i + 0.5) / 6 - 0.5) * (length + 8), -4.6, edge - side * 9]);
      for (const dx of [-1, 1]) box(plate, beam, [3, 7.4, down + 1], [dx * (length / 2 + 13), 0, 0]);
    }
    const caps = Math.round((length + 28) / 13);
    for (let i = 0; i < caps; i++) {
      const at = ((i + 0.5) / caps - 0.5) * (length + 28);
      add(top, new THREE.CylinderGeometry(4.4, 5, 14, 9).rotateZ(Math.PI / 2), roofs[roof], { at: [at, rise + 2.6, 0] });
    }
    for (const side of [-1, 1]) {
      const face = group(top, [(side * (length - 2)) / 2, 0, 0]);
      face.rotation.y = (side * Math.PI) / 2;
      box(face, beam, [5, rise - 8, 2.6], [0, rise / 2 - 6, 0.6]);
      box(face, beam, [width * 0.56, 5, 2.6], [0, rise * 0.36, 0.8]);
      add(face, turned([[7, 0], [7, 2.6], [5, 3], [4.6, 1]], 18).rotateX(Math.PI / 2), beam, { at: [0, rise * 0.62, 0.4] });
      add(face, new THREE.CircleGeometry(4.7, 18), light, { at: [0, rise * 0.62, 1.8], shadow: false });
    }
    const chimney = group(top, [length / 2 - 26, rise + 2, -10]);
    box(chimney, brick, [15, 42, 15], [0, 2, 0]);
    box(chimney, stone, [19, 3.4, 19], [0, 23.6, 0]);
    for (const z of [-3.6, 3.6]) add(chimney, turned([[2.6, 0], [2.4, 5], [3, 6], [2.9, 7], [1.8, 7], [1.8, 3]], 12), roofs[0], { at: [0, 25, z] });

    // The door, with a small roof, a step and a lantern.
    const door = group(home, [0, 0, h / 2]);
    add(door, framed(36, 72, [[0, 0], [0, 3.4], [0.8, 4.2], [4, 4.2], [4.8, 1.6]], true), beam, { at: [0, 36, 0] });
    box(door, wood, [27.4, 67, 3], [0, 34.4, 0.8]);
    for (const [low, high] of [[8, 32], [37, 61]]) {
      for (const dx of [-6.4, 6.4]) add(door, framed(10.6, high - low, [[0, 0], [0.8, -0.7], [1.6, -0.7], [3, 0.5]]), wood, { at: [dx, (low + high) / 2, 2.4] });
    }
    add(door, turned([[1.9, 0], [1.9, 0.4], [0.8, 0.7], [0.8, 1.8], [1.9, 2.6], [1.5, 3.8], [0, 4.1]], 12).rotateX(Math.PI / 2), gold, { at: [10.4, 33, 2.2] });
    box(door, stone, [40, 4, 11], [0, 2, 5.6], undefined, 1.2);
    for (const side of [-1, 1]) {
      box(door, roofs[roof], [25, 2.6, 17], [side * 11, 80.4, 7.6], [0.16, 0, side * -0.36]);
      limb(door, [side * 17, 66, 1.4], [side * 17, 77, 13], 1.3, beam);
    }
    limb(door, [25, 63, 0], [25, 63, 8], 0.7, iron);
    add(door, turned([[0, 0], [2.4, 0.4], [2.6, 1], [2.2, 1.4], [2.2, 6.4], [3.2, 7], [1, 9.4], [0.5, 10.6], [0, 10.6]], 8), iron, { at: [25, 51.8, 8] });
    add(door, turned([[2.5, 0], [2.5, 4.4]], 8), light, { at: [25, 53.4, 8], shadow: false });

    const shutters = cloths[(roof + 1) % 3];
    for (const side of [-1, 1]) {
      if (w > 100) pane(home, [side * w * 0.36, 54, h / 2], 0, w > 125 ? 18 : 15, 25, undefined);
      pane(home, [side * w * 0.25, 54, -h / 2], Math.PI, 20, 25, w > 110 ? shutters : undefined);
      pane(home, [(side * w) / 2, 54, 0], (side * Math.PI) / 2, 24, 25, shutters);
    }
    return home;
  }

  function buildWall({ x, y, w, h }: Wall, seed: number) {
    const fence = group(root, [x + w / 2, 0, y + h / 2]);
    if (Math.min(w, h) < 16) {
      // The farm has boards instead of stones.
      for (let i = 0; i < 18; i++) {
        const tall = FENCE - 3 + ((i * 7) % 5);
        const board = sheet((u, v) => {
          const half = w / 36 - 0.7;
          const side = Math.floor(u * 4 + 0.001) % 4;
          const [dx, dz] = [[-1, 1], [1, 1], [1, -1], [-1, -1]][side];
          const cut = v > 0.9 ? 0.35 : 1;
          return [dx * half * cut, v > 0.9 ? tall : v * (tall - 6) * 2, dz * 2];
        }, 4, 2);
        add(fence, board.toNonIndexed(), wood, { at: [((i - 8.5) * w) / 18, 0, 0] }).geometry.computeVertexNormals();
      }
      for (const high of [22, 62]) for (const z of [-4, 4]) box(fence, beam, [w, 7, 3.4], [0, high, z]);
      for (const dx of [-1, 0, 1]) box(fence, beam, [8, FENCE + 6, 13], [(dx * (w - 8)) / 2, FENCE / 2 + 3, 0], undefined, 1.4);
      return fence;
    }
    const long = Math.max(w, h);
    const line = group(fence);
    if (h > w) line.rotation.y = Math.PI / 2;
    const thick = Math.min(w, h);
    box(line, blocks, [long, FENCE - 10, thick], [0, FENCE / 2 - 5, 0], undefined, 1.4);
    box(line, stone, [long + 3, 9, thick + 5], [0, 4.5, 0], undefined, 2);
    const slabs = Math.round(long / 25);
    for (let i = 0; i < slabs; i++) {
      const at = ((i + 0.5) / slabs - 0.5) * long;
      const loose = Math.sin(i * 5.3 + seed);
      box(line, stone, [long / slabs - 0.7, 6, thick + 6 + loose], [at, FENCE - 8, loose * 0.5], [0, loose * 0.02, 0], 1.6);
      box(line, stone, [15 + loose, 11, thick + 1], [at, FENCE + 0.2, 0], [0, loose * 0.03, 0], 1.8);
    }
    return fence;
  }

  function buildPagoda() {
    // Three roofs, each smaller than the one below.
    const pagoda = group(root, [temple.x + temple.w / 2, 0, temple.y + temple.h / 2]);
    box(pagoda, blocks, [temple.w, 11, temple.h], [0, 5.5, 0], undefined, 1.4);
    box(pagoda, stone, [temple.w + 5, 4, temple.h + 5], [0, 12.4, 0], undefined, 1.6);
    const levels = [
      { at: 14, wide: 164, tall: 88, roof: 262 },
      { at: 142, wide: 112, tall: 46, roof: 190 },
      { at: 222, wide: 72, tall: 36, roof: 126 },
    ];
    levels.forEach(({ at, wide, tall, roof }, level) => {
      const eaves = roof * 1.42;
      const lift = 15 - level * 3;
      box(pagoda, wall, [wide, tall, wide], [0, at + tall / 2, 0]);
      add(pagoda, new THREE.BoxGeometry(roof + 4, 5, roof + 4), beam, { at: [0, at + tall, 0] });
      for (const turn of [0, 1, 2, 3]) {
        const face = group(pagoda, [0, at, 0]);
        face.rotation.y = (turn * Math.PI) / 2;
        const out = wide / 2;
        // Round posts with a foot, and a beam with blocks that carry the roof.
        const posts = level === 0 ? 4 : 2;
        for (let i = 0; i < posts; i++) {
          const x = (i / (posts - 1) - 0.5) * wide * 0.98;
          add(face, turned([[7, 0], [7, 2], [5.6, 3.4], [4.6, 4.4], [4.5, tall - 9], [5.6, tall - 8], [6.4, tall - 5], [6.4, tall]], 10), cloths[0], { at: [x, 0, out] });
        }
        box(face, beam, [wide, 5, 5], [0, tall - 5, out]);
        box(face, gold, [wide, 1.6, 5.6], [0, tall - 9, out], undefined, 0.4);
        const carriers = Math.round(wide / 20);
        for (let i = 0; i < carriers; i++) {
          const x = ((i + 0.5) / carriers - 0.5) * wide;
          stick(face, i % 2 ? cloths[0] : beam, [5, 5, 14], [x, tall - 1, out + 6]);
          stick(face, gold, [5.6, 2, 5], [x, tall - 4, out + 11]);
        }

        // The roof, with rafters, a golden edge and a ridge down each corner.
        const roofing = group(face, [0, tall + 3, 0]);
        add(roofing, sweep(eaves, wide * 0.94, 42, lift, false), roofs[0]);
        add(roofing, sweep(eaves - 3, wide * 0.94, 42, lift, true), beam);
        const rim = (across: number): Vec => {
          const corner = Math.abs(across) ** 4;
          return [across * (eaves / 2 + corner * 7), corner * lift - 1.4, eaves / 2 + corner * 7];
        };
        add(roofing, strand([-1, -0.8, -0.55, 0, 0.55, 0.8, 1].map(rim), [2.4, 2.4], 5, 20), gold);
        const rafters = Math.round(eaves / 17);
        for (let i = 1; i < rafters; i++) {
          const [x, y, z] = rim((i / rafters) * 2 - 1);
          stick(roofing, beam, [3.6, 3.6, 34], [x * 0.96, y + 0.6, z - 19], [0.14, 0, 0]);
        }
        const ridge = [0, 0.12, 0.3, 0.6, 1].map((v): Vec => {
          const half = THREE.MathUtils.lerp(eaves, wide * 0.94, v) / 2 + (1 - v) ** 2 * 7;
          return [half, 42 * (v * 0.45 + v * v * 0.55) + (1 - v) ** 2 * lift + 1.6, half];
        });
        add(roofing, strand([[ridge[0][0] + 5, ridge[0][1] + 6, ridge[0][2] + 5], ...ridge], [1, 3.4, 3.4], 6, 14), gold);
        const [bx, by, bz] = ridge[0];
        limb(roofing, [bx, by - 2, bz], [bx, by - 9, bz], 0.4, iron);
        add(roofing, turned([[3.2, 0], [3, 0.8], [2.4, 4], [1, 6], [0, 6.2]], 12), gold, { at: [bx, by - 15, bz] });

        const count = level === 0 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * 48;
          const door = level === 0 && i === 1;
          const [wideness, high] = [door ? 32 : 22, tall * 0.7];
          const middle = tall * 0.42;
          add(face, framed(wideness + 8, high + 8, [[0, 0], [0, 3], [1, 3.8], [3.4, 3.8], [4, 1.4]], true), cloths[0], { at: [x, middle, out] });
          if (door) {
            for (const side of [-1, 1]) {
              box(face, wood, [wideness / 2 - 0.4, high, 2.4], [x + side * wideness * 0.25, middle, out + 0.8]);
              for (let n = 0; n < 12; n++) {
                add(face, new THREE.SphereGeometry(1, 6, 4), gold, { at: [x + side * (3.4 + (n % 3) * 4.6), middle + (Math.floor(n / 3) - 1.5) * 13, out + 2.2], scale: [1, 1, 0.7] });
              }
            }
            continue;
          }
          add(face, new THREE.PlaneGeometry(wideness, high), light, { at: [x, middle, out + 0.7], shadow: false });
          for (const share of [-0.25, 0, 0.25]) stick(face, beam, [1.3, high, 1.4], [x + share * wideness, middle, out + 1.5]);
          const bars = Math.round(high / 9);
          for (let n = 1; n < bars; n++) stick(face, beam, [wideness, 1.3, 1.4], [x, middle + (n / bars - 0.5) * high, out + 1.5]);
        }
      }
    });
    add(pagoda, turned([
      [14, 0], [14, 3], [10, 5], [11.5, 9], [8, 13], [9, 17], [5.6, 21], [6.4, 24], [3.4, 28], [3, 32], [7.4, 36], [9, 42], [7, 48], [3, 52],
      [4.4, 55], [2.4, 58], [3, 62], [1.4, 66], [0.4, 78], [0, 78],
    ], 20), gold, { at: [0, 299, 0] });
    return pagoda;
  }

  // That is much work, so the page gets a turn in between.
  const parts: THREE.Group[] = [];
  for (const build of [...houses.map((house) => () => buildHouse(house)), ...walls.map((wall, seed) => () => buildWall(wall, seed)), buildPagoda]) {
    const home = build();
    await rest();
    paints.join(home, [], SMALL);
    parts.push(home);
    await rest();
  }
  const small = parts.map(smallParts);

  return {
    root,
    parts,
    /** Small things on a house are only drawn from nearby. */
    update(eye: Point) {
      parts.forEach(({ position }, i) => {
        const near = Math.hypot(position.x - eye.x, position.z - eye.y) < NEAR;
        for (const part of small[i]) part.visible = near;
      });
    },
  };
}
