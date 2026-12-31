// Everything on the island that never moves, in 3D. On the map x goes right and
// y goes down; here the same y is z, and up is y.
import * as THREE from "three";

import { seededRandom } from "@/lib/random";
import { ridgePath } from "@/lib/landscape";
import { add, fuse, group, type Vec } from "@/three/shapes";

import { LAMP, MOON } from "../canvas";
import type { Paints } from "../paints";
import {
  bushes,
  flowers,
  type House,
  houses,
  isFree,
  MAP,
  paths,
  type Point,
  rocks,
  type Round,
  temple,
  trees,
  walls,
} from "./map";
import { drawGround, GOLD, type Scenery } from "./scenery";

const WALL = 92;
/** Taller than people, because nobody can shoot over these. */
const FENCE = 82;
const PINES = { x: 390, y: 1190, r: 245 };

/** One shape in many places. */
function scatter<T>(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  list: T[],
  place: (item: T, spot: THREE.Object3D, i: number) => void,
  shadow = true,
) {
  const mesh = new THREE.InstancedMesh(geometry, material, list.length);
  const spot = new THREE.Object3D();
  list.forEach((item, i) => {
    spot.position.set(0, 0, 0);
    spot.rotation.set(0, 0, 0);
    spot.scale.set(1, 1, 1);
    place(item, spot, i);
    spot.updateMatrix();
    mesh.setMatrixAt(i, spot.matrix);
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A roof with two slopes. Its ridge runs along x. */
function gable(long: number, wide: number, rise: number) {
  const shape = new THREE.Shape([
    new THREE.Vector2(-wide / 2, 0),
    new THREE.Vector2(wide / 2, 0),
    new THREE.Vector2(0, rise),
  ]);
  return new THREE.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false })
    .translate(0, 0, -long / 2)
    .rotateY(Math.PI / 2);
}

/** A roof with four slopes that is cut off at the top. */
function hip(bottom: number, top: number, rise: number) {
  return new THREE.CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, rise, 4, 1).rotateY(Math.PI / 4);
}

export function createIsland(paints: Paints<Scenery>) {
  const root = new THREE.Group();
  const still = group(root);

  const wall = paints.matt((p) => p.wall);
  const wood = paints.matt((p) => p.crateEdge);
  const beam = paints.matt((p) => p.trunk);
  const stone = paints.matt((p) => p.stone);
  const roofs = [0, 1, 2].map((i) => paints.matt((p) => p.roofs[i]));
  const gold = paints.matt(GOLD);
  const light = paints.glow(LAMP);

  function buildHouse({ x, y, w, h, roof }: House) {
    const home = group(still, [x + w / 2, 0, y + h / 2]);
    add(home, new THREE.BoxGeometry(w, WALL, h), wall, { at: [0, WALL / 2, 0] });
    add(home, new THREE.BoxGeometry(w + 6, 12, h + 6), stone, { at: [0, 6, 0] });
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        add(home, new THREE.BoxGeometry(7, WALL, 7), beam, { at: [(dx * (w - 4)) / 2, WALL / 2, (dz * (h - 4)) / 2] });
      }
    }
    const long = w > h;
    const top = group(home, [0, WALL, 0]);
    if (!long) top.rotation.y = Math.PI / 2;
    const [length, width] = long ? [w, h] : [h, w];
    // The wall goes up under the roof, and the roof sticks out over it.
    add(top, gable(length - 2, width, width * 0.42), wall);
    for (const side of [-1, 1]) {
      const slope = Math.atan2(width * 0.42, width / 2);
      const down = Math.hypot(width * 0.42, width / 2) + 16;
      add(top, new THREE.BoxGeometry(length + 26, 6, down), roofs[roof], {
        at: [0, width * 0.21 - 2, side * (width / 4 + 3)],
        turn: [side * slope, 0, 0],
      });
    }
    add(top, new THREE.BoxGeometry(length + 30, 7, 8), beam, { at: [0, width * 0.42 + 3, 0] });
    add(top, new THREE.BoxGeometry(15, 40, 15), stone, { at: [length / 2 - 26, width * 0.42 + 4, -10] });

    const pane = (at: Vec, wide: number, tall: number, turned: boolean) => {
      const window = group(home, at);
      if (turned) window.rotation.y = Math.PI / 2;
      add(window, new THREE.BoxGeometry(wide + 7, tall + 7, 3), beam);
      add(window, new THREE.BoxGeometry(wide, tall, 5), light, { shadow: false });
      add(window, new THREE.BoxGeometry(2.4, tall, 6), beam);
      add(window, new THREE.BoxGeometry(wide, 2.4, 6), beam);
    };
    add(home, new THREE.BoxGeometry(32, 62, 4), beam, { at: [0, 37, h / 2] });
    add(home, new THREE.BoxGeometry(25, 56, 6), wood, { at: [0, 34, h / 2] });
    add(home, new THREE.SphereGeometry(2, 8, 6), gold, { at: [8, 36, h / 2 + 4] });
    for (const side of [-1, 1]) {
      if (w > 100) pane([side * w * 0.33, 54, h / 2], 20, 24, false);
      pane([side * w * 0.24, 54, -h / 2], 22, 24, false);
      pane([(side * w) / 2, 54, 0], 24, 24, true);
    }
  }
  houses.forEach(buildHouse);

  for (const { x, y, w, h } of walls) {
    const fence = group(still, [x + w / 2, 0, y + h / 2]);
    if (Math.min(w, h) < 16) {
      // The farm has boards instead of stones.
      for (let i = 0; i < 9; i++) {
        const at: Vec = [((i - 4) * w) / 9, FENCE / 2 - (i % 2) * 2, 0];
        add(fence, new THREE.BoxGeometry(w / 9 - 2, FENCE, 6), wood, { at });
      }
      for (const high of [24, 62]) add(fence, new THREE.BoxGeometry(w, 7, 13), beam, { at: [0, high, 0] });
      continue;
    }
    add(fence, new THREE.BoxGeometry(w, FENCE - 8, h), stone, { at: [0, FENCE / 2 - 4, 0] });
    const count = Math.round(Math.max(w, h) / 26);
    for (let i = 0; i < count; i++) {
      const along = ((i + 0.5) / count - 0.5) * Math.max(w, h);
      add(fence, new THREE.BoxGeometry(w > h ? 15 : w + 4, 15, w > h ? h + 4 : 15), stone, {
        at: [w > h ? along : 0, FENCE - 3, w > h ? 0 : along],
      });
    }
  }

  // The pagoda has three roofs, each smaller than the one below.
  const middle: Vec = [temple.x + temple.w / 2, 0, temple.y + temple.h / 2];
  const pagoda = group(still, middle);
  add(pagoda, new THREE.BoxGeometry(temple.w, 14, temple.h), stone, { at: [0, 7, 0] });
  [
    { at: 14, wide: 164, tall: 88, roof: 262 },
    { at: 142, wide: 112, tall: 46, roof: 190 },
    { at: 222, wide: 72, tall: 36, roof: 126 },
  ].forEach(({ at, wide, tall, roof }, level) => {
    add(pagoda, new THREE.BoxGeometry(wide, tall, wide), wall, { at: [0, at + tall / 2, 0] });
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        add(pagoda, new THREE.BoxGeometry(9, tall, 9), beam, { at: [dx * wide * 0.49, at + tall / 2, dz * wide * 0.49] });
      }
    }
    add(pagoda, new THREE.BoxGeometry(roof + 4, 5, roof + 4), gold, { at: [0, at + tall, 0] });
    add(pagoda, hip(roof * 1.42, wide * 0.94, 42), roofs[0], { at: [0, at + tall + 23, 0] });
    for (const turn of [0, 1, 2, 3]) {
      const face = group(pagoda);
      face.rotation.y = (turn * Math.PI) / 2;
      const count = level === 0 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 48;
        const door = level === 0 && i === 1;
        add(face, new THREE.BoxGeometry(door ? 38 : 26, tall * 0.7 + 6, 4), beam, { at: [x, at + tall * 0.42, wide / 2] });
        add(face, new THREE.BoxGeometry(door ? 30 : 19, tall * 0.7, 6), door ? wood : light, { at: [x, at + tall * 0.42, wide / 2], shadow: false });
      }
    }
  });
  add(pagoda, new THREE.CylinderGeometry(3, 13, 30, 12), gold, { at: [0, 312, 0] });
  add(pagoda, new THREE.SphereGeometry(9, 14, 10), gold, { at: [0, 330, 0] });
  add(pagoda, new THREE.ConeGeometry(4, 26, 10), gold, { at: [0, 348, 0] });

  // Prayer flags from the top of the pagoda to the corners of the square.
  const cloths = ["#4f86b8", "#f4efe6", "#d9605a", "#5f9e6b", "#f2c15f"].map((color) =>
    paints.matt(color, { side: THREE.DoubleSide }),
  );
  const flag = new THREE.PlaneGeometry(11, 14).translate(0, -8, 0);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const from = new THREE.Vector3(middle[0], 318, middle[2]);
    const to = new THREE.Vector3(middle[0] + dx * 232, 96, middle[2] + dz * 236);
    add(still, new THREE.CylinderGeometry(3, 4, 98, 8), beam, { at: [to.x, 49, to.z] });
    const low = from.clone().lerp(to, 0.5).setY(158);
    const rope = new THREE.QuadraticBezierCurve3(from, low, to);
    add(still, new THREE.TubeGeometry(rope, 24, 0.7, 4), beam, { shadow: false });
    for (let i = 3; i < 25; i++) {
      const at = rope.getPoint(i / 25).toArray() as Vec;
      add(still, flag, cloths[i % 5], { at, turn: [0, Math.atan2(-dz, dx) + (i % 2 ? 0.2 : -0.2), 0], shadow: false });
    }
  }
  paints.join(still);
  fuse(still);

  // Plants and rocks.
  const leaf = paints.matt((p) => p.leaf, { flatShading: true });
  const tree = paints.matt((p) => p.tree, { flatShading: true });
  const isPine = ({ x, y }: Point) => Math.hypot(x - PINES.x, y - PINES.y) < PINES.r;
  const pines = trees.filter(isPine);
  const round = trees.filter((spot) => !isPine(spot));
  scatter(root, new THREE.CylinderGeometry(0.62, 0.9, 1, 9), beam, trees, ({ x, y, r }, spot) => {
    spot.position.set(x, 55, y);
    spot.scale.set(r, 110, r);
  });
  const cone = new THREE.ConeGeometry(1, 1, 9);
  for (const [high, wide, tall] of [[122, 3.2, 86], [164, 2.5, 74], [204, 1.7, 64]]) {
    scatter(root, cone, tree, pines, ({ x, y, r }, spot) => {
      spot.position.set(x, high + r, y);
      spot.scale.set(r * wide, tall, r * wide);
      spot.rotation.y = x + high;
    });
  }
  const crown = new THREE.IcosahedronGeometry(1, 1);
  for (const [dx, high, dz, wide] of [[0, 142, 0, 2.7], [1.4, 122, 0.8, 1.9], [-1.3, 126, -0.9, 2]]) {
    scatter(root, crown, high === 142 ? leaf : tree, round, ({ x, y, r }, spot) => {
      spot.position.set(x + dx * r, high + r * 0.6, y + dz * r);
      spot.scale.set(r * wide, r * wide * 0.86, r * wide);
      spot.rotation.y = x + dx;
    });
  }
  scatter(root, new THREE.IcosahedronGeometry(1, 1), paints.matt((p) => p.stone, { flatShading: true }), rocks, ({ x, y, r }, spot, i) => {
    spot.position.set(x, 26, y);
    spot.scale.set(r * 1.08, 58 + r * 0.4, r * 1.08);
    spot.rotation.set(0.12, i * 1.7, 0.1);
  });

  const bushMatt = paints.matt((p) => p.bush, { flatShading: true });
  const lumps: [number, number, number, number][] = [
    [0, 30, 0, 0.8], [0.45, 24, 0.3, 0.62], [-0.42, 26, 0.35, 0.64], [0.1, 22, -0.5, 0.64],
  ];
  const parts = lumps.map(([dx, high, dz, wide], i) =>
    scatter(root, crown, i ? bushMatt : leaf, bushes, ({ x, y, r }, spot) => {
      spot.position.set(x + dx * r, high, y + dz * r);
      spot.scale.set(r * wide, 34, r * wide);
      spot.rotation.y = x;
    }),
  );
  // The bush you hide in is drawn thinner, so that you still see something.
  const thin = group(root);
  const thinLeaf = paints.matt((p) => p.leaf, { flatShading: true, transparent: true, opacity: 0.3, depthWrite: false });
  for (const [dx, high, dz, wide] of lumps) {
    add(thin, crown, thinLeaf, { at: [dx, high, dz], scale: [wide, 34, wide], shadow: false });
  }
  const matrix = new THREE.Matrix4();
  const nothing = new THREE.Matrix4().makeScale(0, 0, 0);
  let hiding: Round | undefined;
  const kept: THREE.Matrix4[] = [];

  function hideIn(bush?: Round) {
    if (bush === hiding) return;
    if (hiding) {
      const i = bushes.indexOf(hiding);
      parts.forEach((part, n) => part.setMatrixAt(i, kept[n]));
    }
    hiding = bush;
    thin.visible = Boolean(bush);
    if (bush) {
      const i = bushes.indexOf(bush);
      parts.forEach((part, n) => {
        part.getMatrixAt(i, matrix);
        kept[n] = matrix.clone();
        part.setMatrixAt(i, nothing);
      });
      thin.position.set(bush.x, 0, bush.y);
      thin.scale.set(bush.r, 1, bush.r);
    }
    for (const part of parts) part.instanceMatrix.needsUpdate = true;
  }
  thin.visible = false;

  scatter(root, new THREE.CylinderGeometry(0.5, 0.7, 11, 4), bushMatt, flowers, ({ x, y }, spot) => spot.position.set(x, 5.5, y), false);
  scatter(root, new THREE.IcosahedronGeometry(1, 1), paints.matt("#ee9a34"), flowers, ({ x, y, r }, spot) => {
    spot.position.set(x, 11, y);
    spot.scale.set(r * 0.72, r * 0.5, r * 0.72);
  }, false);

  // Grass, but not on the paths and the paving.
  const random = seededRandom(91);
  const tufts: Point[] = [];
  const nearPath = ({ x, y }: Point) =>
    paths.some((path) =>
      path.some((to, i) => {
        if (i === 0) return false;
        const from = path[i - 1];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const t = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(from.x + dx * t - x, from.y + dy * t - y) < 32;
      }),
    );
  for (let i = 0; i < 4200; i++) {
    const spot = { x: random() * MAP, y: random() * MAP };
    const paved =
      (spot.x > 945 && spot.x < 1455 && spot.y > 925 && spot.y < 1445) ||
      (spot.x > 1635 && spot.x < 2085 && spot.y > 1655 && spot.y < 2085);
    if (!paved && !nearPath(spot) && isFree(spot.x, spot.y, 22)) tufts.push(spot);
  }
  const blades = new THREE.BufferGeometry();
  const corners = [0, 1, 2, 3].flatMap((i) => {
    const turn = i * 1.7;
    const x = Math.cos(turn);
    const z = Math.sin(turn);
    const left = [x * 2 - z * 1.2, 0, z * 2 + x * 1.2];
    const right = [x * 2 + z * 1.2, 0, z * 2 - x * 1.2];
    const tip = [x * 6, 9 + i * 1.6, z * 6];
    // Both sides, because light from above should reach both.
    return [...left, ...right, ...tip, ...right, ...left, ...tip];
  });
  blades.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
  // Lit from above, like the ground that they stand on.
  blades.setAttribute("normal", new THREE.Float32BufferAttribute(corners.map((_, i) => Number(i % 3 === 1)), 3));
  const grass = paints.matt((p) => p.leaf);
  scatter(root, blades, grass, tufts, ({ x, y }, spot, i) => {
    spot.position.set(x, 0, y);
    spot.rotation.y = i;
    spot.scale.setScalar(0.7 + (i % 5) * 0.14);
  }, false);

  // The ground is a picture, and the sea goes on around it.
  const picture = document.createElement("canvas");
  picture.width = picture.height = 2048;
  const ground = new THREE.CanvasTexture(picture);
  ground.colorSpace = THREE.SRGBColorSpace;
  ground.anisotropy = 8;
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const land = add(root, flat, new THREE.MeshLambertMaterial({ map: ground }), { at: [MAP / 2, 0, MAP / 2], scale: [MAP, 1, MAP] });
  land.castShadow = false;
  add(root, flat, paints.matt((p) => p.sea), { at: [MAP / 2, -3, MAP / 2], scale: [16000, 1, 16000], shadow: false });

  // Mountains all around, on the inside of a very wide tube.
  const view = document.createElement("canvas");
  view.width = 2048;
  view.height = 1024;
  const far = new THREE.CanvasTexture(view);
  far.colorSpace = THREE.SRGBColorSpace;
  far.wrapS = THREE.MirroredRepeatWrapping;
  far.repeat.x = 2;
  const sky = add(
    root,
    new THREE.CylinderGeometry(3300, 3300, 2400, 64, 1, true).translate(0, 900, 0),
    new THREE.MeshBasicMaterial({ map: far, side: THREE.BackSide, fog: false, depthWrite: false }),
    { shadow: false },
  );
  sky.renderOrder = -2;
  const moon = add(sky, new THREE.CircleGeometry(150, 40), new THREE.MeshBasicMaterial({ color: MOON, fog: false }), {
    at: [1700, 1330, -2300],
    shadow: false,
  });
  moon.lookAt(0, 200, 0);
  moon.renderOrder = -1;

  function use(colors: Scenery) {
    const ctx = picture.getContext("2d");
    if (ctx) {
      ctx.setTransform(2048 / MAP, 0, 0, 2048 / MAP, 0, 0);
      drawGround(ctx, colors);
      ground.needsUpdate = true;
    }
    const back = view.getContext("2d");
    if (!back) return;
    const horizon = 896;
    const fade = back.createLinearGradient(0, 0, 0, horizon);
    fade.addColorStop(0, colors.sky[0]);
    fade.addColorStop(0.55, colors.sky[1]);
    fade.addColorStop(1, colors.sky[2]);
    back.fillStyle = fade;
    back.fillRect(0, 0, 2048, 1024);
    back.fillStyle = MOON;
    for (let i = 0; i < 150; i++) {
      back.globalAlpha = (colors.lampOff ? 0.75 : 0.3) * random();
      back.fillRect(random() * 2048, random() * 560, 3, 2.4);
    }
    back.globalAlpha = 1;
    [
      { seed: 11, base: horizon - 60, height: 270 },
      { seed: 29, base: horizon - 20, height: 130 },
    ].forEach((ridge, i) => {
      back.fillStyle = colors.ridges[i];
      back.fill(new Path2D(ridgePath(2048, 1024, ridge)));
    });
    // The far sea is lost in the haze.
    const mist = back.createLinearGradient(0, horizon - 150, 0, horizon);
    mist.addColorStop(0, colors.haze.replace(")", ",0)").replace("rgb(", "rgba("));
    mist.addColorStop(1, colors.haze);
    back.fillStyle = mist;
    back.fillRect(0, horizon - 150, 2048, 278);
    far.needsUpdate = true;
  }

  return { root, sky, hideIn, use };
}
