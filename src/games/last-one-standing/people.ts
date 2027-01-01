// You and your rivals in 3D, and what they carry.
import * as THREE from "three";

import { add, cushion, ease, framed, group, limb, sheet, softBox, strand, turned, type Vec } from "@/three/shapes";

import { LAMP } from "../canvas";
import { type Paints, smallParts } from "../paints";
import type { Fighter, GunName } from "./engine";
import { DANGER, type Scenery } from "./scenery";

const HAIR = ["#4a2b2c", "#2b1a22", "#6b3d2a", "#3a3340", "#8a5a3a"];
const SKIN = ["#f0bf9d", "#c98d66", "#e3aa82", "#a86f4d"];
const TROUSERS = ["#4d4560", "#5b4a3f", "#3e4c5c", "#5d5347"];
const METAL = "#2c2733";
const HIPS = 31;
const SHOULDERS = 50;
/** Parts smaller than this are left out when someone is far away. */
const SMALL = 2.7;

const built = new WeakMap<Paints<Scenery>, Map<GunName, THREE.Group>>();

/** A gun that points along +x, held at its origin. Each kind is built once, and the others share its shapes. */
export function createGun(paints: Paints<Scenery>, kind: GunName) {
  const guns = built.get(paints) ?? new Map<GunName, THREE.Group>();
  built.set(paints, guns);
  const gun = guns.get(kind) ?? buildGun(paints, kind);
  guns.set(kind, gun);
  return gun.clone();
}

function buildGun(paints: Paints<Scenery>, kind: GunName) {
  const gun = new THREE.Group();
  const metal = paints.plain(METAL, { of: "metal", rough: 1.5, span: 16 });
  const bright = paints.plain("#8f8a94", { of: "metal", rough: 1.2, span: 16 });
  const grip = paints.plain("#1f1b24", { of: "leather", rough: 0.9, span: 5 });
  const part = (size: Vec, at: Vec, material: THREE.Material = metal, turn?: Vec, soft = 0.45) =>
    add(gun, softBox(...size, Math.min(soft, Math.min(...size) * 0.3)), material, { at, turn });
  /** Something round along the gun: how far along, how thick. */
  const pipe = (profile: [number, number][], at: Vec, material: THREE.Material = metal) =>
    add(gun, turned(profile.map(([x, r]) => [r, x]), 12).rotateZ(-Math.PI / 2), material, { at });
  const guard = (x: number, y: number) => {
    add(gun, new THREE.TorusGeometry(1.5, 0.24, 6, 16, Math.PI * 1.1).rotateZ(Math.PI * 0.95), metal, { at: [x, y, 0] });
    add(gun, strand([[x - 0.3, y + 0.2, 0], [x, y - 0.5, 0], [x + 0.35, y - 1, 0]], [0.26, 0.2], 6, 6), bright);
  };
  if (kind === "pistol") {
    part([13, 2, 2.5], [5, 3.2, 0]);
    part([11.4, 1.8, 2.2], [4.4, 1.5, 0]);
    // Grooves to pull it back with.
    for (let i = 0; i < 6; i++) part([0.3, 1.5, 2.7], [-0.6 + i * 0.6, 3.2, 0], bright);
    part([3.4, 0.6, 1.2], [5.6, 4.1, 0.5], bright);
    pipe([[0, 0.75], [1.5, 0.8], [1.5, 0.45], [0.4, 0.4]], [10.6, 3.2, 0], bright);
    part([3.3, 6.6, 2.3], [-0.3, -1.7, 0], grip, [0, 0, -0.16], 0.8);
    part([3.6, 0.7, 2.6], [0.3, -5, 0], metal, [0, 0, -0.16]);
    guard(3.3, 0.3);
    part([0.7, 0.8, 0.5], [10.8, 4.5, 0]);
    for (const z of [-0.6, 0.6]) part([0.7, 0.8, 0.5], [-0.9, 4.5, z]);
  } else if (kind === "shotgun") {
    const wood = paints.plain("#8a5233", { of: "wood", rough: 0.7, span: 30 });
    // The stock gets wider towards the shoulder.
    add(gun, sheet((u, v) => {
      const turn = -u * Math.PI * 2;
      const shut = Math.min(1, v * 14, (1 - v) * 30);
      const [high, wide] = [1.5 + v * 1.7, 1.1 + v * 0.4];
      return [-1 - v * 13.4, 1.2 - v * 1.9 + Math.cos(turn) * high * shut, Math.sin(turn) * wide * shut];
    }, 18, 16), wood);
    part([0.9, 6.2, 3], [-14.4, -0.8, 0], grip);
    part([9, 4.4, 3], [3, 2, 0], metal, undefined, 0.8);
    part([4, 1.6, 0.4], [3.6, 2.7, 1.5], bright);
    part([2.2, 5, 2], [-0.6, -1.4, 0], wood, [0, 0, -0.5], 0.8);
    pipe([[0, 1.25], [22, 1.15], [22.4, 1.4], [23.6, 1.4], [23.6, 0.85], [20, 0.8]], [7, 3.5, 0]);
    pipe([[0, 1.1], [19, 1.1], [19.4, 0.9], [19.4, 0]], [7, 1.1, 0]);
    add(gun, new THREE.SphereGeometry(0.35, 8, 6), bright, { at: [30, 5.1, 0] });
    // Rings on the part that slides.
    pipe(Array.from({ length: 23 }, (_, i): [number, number] => [i * 0.44, i === 0 || i === 22 ? 1.2 : i % 2 ? 1.95 : 1.65]), [11, 1, 0], wood);
    guard(3, -0.4);
    for (let i = 0; i < 4; i++) pipe([[0, 0.62], [2, 0.62], [2, 0]], [0.2 + i * 1.7, 2.4 - 0.2, -1.9], paints.plain("#b8434f", { of: "plain", rough: 0.6 }));
  } else {
    const green = paints.plain("#5c6b4e", { of: "plain", rough: 1.1 });
    part([11, 3, 2.4], [-8, 1.5, 0], green, undefined, 0.8);
    part([7, 3, 2.2], [-10.4, -0.6, 0], green, [0, 0, 0.2], 0.8);
    part([0.9, 6, 2.6], [-14, 0.2, 0], grip);
    part([16, 4.4, 3], [4, 1.9, 0], green, undefined, 0.8);
    part([5, 1.4, 0.4], [3, 2.9, 1.5], bright);
    for (let i = 0; i < 5; i++) part([0.8, 1.1, 3.2], [8 + i * 1.1, 0.7, 0], metal);
    pipe([[0, 1], [10, 0.95], [10.4, 1.5], [14.4, 1.5], [14.8, 1.1], [14.8, 0.6], [12, 0.5]], [12, 2.4, 0]);
    part([0.8, 3, 0.7], [21, 3.6, 0]);
    // A box of rounds that bends forward.
    for (let i = 0; i < 3; i++) part([3.4, 3.4, 2], [6.6 + i * i * 0.34, -1.6 - i * 2.8, 0], metal, [0, 0, 0.08 + i * 0.09]);
    part([2.6, 6, 2.1], [-0.4, -2.8, 0], grip, [0, 0, -0.22], 0.8);
    guard(2.8, -0.9);
    // The scope, on two rings.
    pipe([[0, 1.7], [0.2, 1.8], [2, 1.7], [3, 1.15], [8, 1.15], [9, 1.75], [11, 1.95], [11, 1.6], [10.4, 1.6]], [-1.6, 6.5, 0]);
    for (const x of [1.8, 5.6]) part([1.1, 2.3, 1.5], [x, 4.8, 0], bright);
    pipe([[0, 0.7], [0.9, 0.7], [0.9, 0]], [4.4, 7.3, 0], bright);
    add(gun, new THREE.CircleGeometry(1.6, 18).rotateY(-Math.PI / 2), paints.plain("#7fb7d6", { of: "plain", rough: 0.2 }), { at: [-1.5, 6.5, 0] });
  }
  paints.join(gun, [], 1.7);
  return gun;
}

/** Where a gun ends, for the flash. */
const ENDS: Record<GunName, number> = { pistol: 12, shotgun: 29, rifle: 30 };

/** All three guns at one place, with only the right one showing. */
export function createGuns(paints: Paints<Scenery>, parent: THREE.Object3D, at: Vec) {
  const holder = group(parent, at);
  const guns = (["pistol", "shotgun", "rifle"] as const).map((kind) => {
    const gun = createGun(paints, kind);
    holder.add(gun);
    return { kind, gun };
  });
  const flash = add(holder, new THREE.IcosahedronGeometry(4.4, 0), paints.glow(LAMP), { shadow: false });

  return function update({ gun: held, shot }: Fighter) {
    for (const { kind, gun } of guns) gun.visible = kind === held;
    flash.visible = shot < 0.05;
    flash.position.set(ENDS[held] + 3, 2.6, 0);
    flash.rotation.set(shot * 90, shot * 60, 0);
    // The gun kicks back.
    holder.position.x = at[0] - Math.max(0, 0.09 - shot) * 38;
  };
}

/** A closed hand around something that points along +x. The arm comes from behind. */
function addHand(parent: THREE.Object3D, skin: THREE.Material, at: Vec, side: number, size = 1) {
  const hand = group(parent, at);
  hand.scale.setScalar(size);
  add(hand, new THREE.SphereGeometry(2.5, 10, 7), skin, { at: [-1, -0.3, side * 0.7], scale: [1.15, 1.2, 0.8] });
  for (let i = 0; i < 4; i++) {
    const y = 1.5 - i * 1.1;
    add(hand, strand([[-0.6, y, side * 2.1], [1.5, y, side * 2.3], [2.5, y - 0.1, side * 0.6], [1.7, y - 0.2, side * -1.3], [0.5, y - 0.2, side * -1.5]], [0.72, 0.74, 0.66, 0.5], 6, 7), skin);
  }
  add(hand, strand([[-1.8, 1.6, side * 0.8], [-0.4, 2.5, side * -0.6], [1.5, 2.4, side * -1.5]], [0.9, 0.8, 0.55], 6, 6), skin);
}

/** Your arms and gun, as you see them through your own eyes. They point along +x. */
export function createHands(paints: Paints<Scenery>) {
  const root = new THREE.Group();
  const skin = paints.plain(SKIN[0], { of: "skin", span: 12 });
  const coat = paints.matt((p) => p.you, { of: "knit", span: 11 });
  const cuff = paints.plain("#33272c", { of: "leather", span: 9 });
  const arms = group(root);
  const sleeve = (from: Vec, to: Vec, bend: Vec) => {
    add(arms, strand([from, bend, to], [4.2, 3.9, 3.3], 18, 24), coat);
    const back = to.map((value, i) => value + (bend[i] - value) * 0.1) as Vec;
    const on = to.map((value, i) => value - (bend[i] - value) * 0.1) as Vec;
    add(arms, strand([back, to, on], [3.55, 3.6, 3.3], 18, 6), cuff);
  };
  sleeve([-22, -13, 9], [-4.6, -3.8, 1.9], [-13, -8.4, 5.6]);
  addHand(arms, skin, [-1, -1.9, 0], 1);
  sleeve([-20, -14, -17], [2.6, -3.9, -4.4], [-9, -9, -11.4]);
  addHand(arms, skin, [5.6, -1.2, -0.6], -1);
  paints.join(arms);
  const updateGun = createGuns(paints, root, [0, 0, 0]);

  return {
    root,
    update(fighter: Fighter) {
      updateGun(fighter);
      // The arms kick back with the gun.
      arms.position.x = -Math.max(0, 0.09 - fighter.shot) * 38;
    },
  };
}

/** Someone who stands on the ground and looks along +x. */
export function createPerson(paints: Paints<Scenery>, id: number) {
  const yours = id === 0;
  const root = new THREE.Group();
  const skin = paints.plain(yours ? SKIN[0] : SKIN[id % SKIN.length], "skin");
  const hair = paints.plain(HAIR[id % HAIR.length], "hair");
  const coat = paints.matt(yours ? (p) => p.you : (p) => p.jackets[id % p.jackets.length], { of: "cloth", span: 15 });
  const trousers = paints.plain(TROUSERS[id % TROUSERS.length], { of: "cloth", span: 15 });
  const boots = paints.plain("#33272c", { of: "leather", rough: 0.8, span: 14 });
  const sole = paints.plain("#1d1719", "plain");
  const bag = paints.matt(yours ? (p) => p.crate : (p) => p.crateEdge, { of: "cloth", span: 20 });
  const brass = paints.plain("#d9a94e", "metal");
  const FULL = Math.PI * 2;
  /** Something round that stands up: how thick, how high, and how it is pushed in or out. */
  const round = (parent: THREE.Object3D, material: THREE.Material, profile: [number, number][], squash = 1, at?: Vec) =>
    add(parent, turned(profile, 14), material, { at, scale: [squash, 1, 1] });

  const legs = [-1, 1].map((side) => {
    const leg = group(root, [0, HIPS, side * 5]);
    // Trousers with a knee, pushed into boots with laces.
    add(leg, sheet((u, v) => {
      const turn = u * FULL;
      const knee = Math.exp(-(((v - 0.48) / 0.12) ** 2));
      const r = 5 - v * 1.3 + Math.sin(v * 26) * 0.12;
      return [Math.cos(turn) * r + knee * Math.max(0, Math.cos(turn)) * 0.7, 1 - v * 22, Math.sin(turn) * r];
    }, 12, 8), trousers);
    round(leg, boots, [[3.6, -29], [3.9, -26], [3.9, -20.5], [4.3, -19.4], [4.2, -18.4], [3.4, -18]]);
    add(leg, new THREE.SphereGeometry(1, 12, 8), boots, { at: [2.6, -27.2, 0], scale: [6.4, 3.2, 3.9] });
    round(leg, sole, [[0, -31], [1, -31], [1.02, -29.4], [0.95, -29.3]], 1, [2.2, 0, 0]).scale.set(7, 1, 4.2);
    for (let i = 0; i < 4; i++) limb(leg, [3.9 + Math.max(0, 1 - i) * 0.8, -24.4 + i * 1.5, -1.3], [3.9 + Math.max(0, 1 - i) * 0.8, -23.8 + i * 1.5, 1.3], 0.3, bag);
    // A pocket at the side.
    add(leg, cushion(4.4, 5.4, 1.4, 0.7), trousers, { at: [0, -9.4, side * 4.3] });
    return leg;
  });

  const body = group(root, [0, HIPS, 0]);
  add(body, sheet((u, v) => {
    const turn = -u * FULL;
    const wide = [9.6, 9, 8.7, 9.6, 10.2, 9.2, 5, 3.2];
    const place = v * (wide.length - 1);
    const i = Math.min(wide.length - 2, Math.floor(place));
    const r = THREE.MathUtils.lerp(wide[i], wide[i + 1], THREE.MathUtils.smoothstep(place - i, 0, 1)) + Math.cos(turn * 6 + v * 9) * 0.16;
    return [Math.cos(turn) * r * 0.78, -3.4 + v * 23.6, Math.sin(turn) * r * 1.12];
  }, 20, 12), coat);
  add(body, strand([[7.6, -3, 0.2], [7.1, 5, 0.2], [7.9, 12, 0.2], [6.2, 17.6, 0.2]], [0.36, 0.36], 6, 16), brass);
  for (const side of [-1, 1]) {
    add(body, cushion(1.6, 5, 5.4, 0.7), coat, { at: [7, 11.4, side * 4.4], turn: [0, side * -0.42, 0.06] });
    add(body, cushion(1.6, 5.4, 6, 0.7), coat, { at: [6.6, 2.4, side * 4.7], turn: [0, side * -0.5, 0] });
    // Straps of the backpack.
    add(body, strand([[-6, 17, side * 5.4], [0, 20, side * 6], [6.2, 15.6, side * 5.8], [6, 8, side * 7], [0, 3.4, side * 9.4], [-6, 3, side * 6.4]], [0.95, 0.95], 5, 16), boots);
  }
  add(body, new THREE.TorusGeometry(8.9, 1.05, 6, 20).rotateX(Math.PI / 2), boots, { at: [0, 0.6, 0], scale: [0.82, 1.4, 1.14] });
  add(body, framed(4, 3.4, [[0, 0], [0, 0.8], [0.3, 1.1], [0.9, 1.1], [1.1, 0.4]]).rotateY(Math.PI / 2), brass, { at: [7.8, 0.6, 0] });
  // A collar that stands up around the neck.
  round(body, coat, [[5.8, 17.4], [5.4, 21.6], [4.9, 22], [4.6, 18]], 0.86, [0.3, 0, 0]);
  add(body, new THREE.CylinderGeometry(3.2, 3.6, 7, 14), skin, { at: [0.2, 21.5, 0] });

  // A backpack, which is most of what you see of yourself.
  const pack = group(body, [-11, 10, 0]);
  add(pack, cushion(8.6, 18, 16, 2.6, 0.6), bag);
  add(pack, cushion(9.6, 5, 16.8, 2.2), bag, { at: [-0.3, 7.6, 0] });
  add(pack, cushion(3.4, 7.6, 11, 1.4, 0.4), coat, { at: [-5, -3.4, 0] });
  for (const z of [-3.8, 3.8]) {
    add(pack, softBox(0.7, 12, 1.5, 0.2), boots, { at: [-5, 3.8, z], turn: [0, 0, 0.02] });
    add(pack, softBox(0.7, 1.7, 2.3, 0.2), brass, { at: [-5.4, 1.6, z] });
  }
  for (const side of [-1, 1]) add(pack, cushion(6, 8, 2.8, 1.2, 0.3), bag, { at: [0, -4, side * 8.4] });
  // A rolled blanket on top, with straps around it.
  const roll = [0, 0.7, 1.4, 2.1, 2.8, 3.1].map((r): [number, number] => [r, -9.6 + r * 0.05]);
  add(pack, turned([...roll, [3.2, -9.2], [3.2, 9.2], ...roll.map(([r, z]): [number, number] => [r, -z]).reverse()], 12).rotateX(Math.PI / 2), trousers, { at: [0.6, 12.2, 0] });
  for (const z of [-4.6, 4.6]) add(pack, new THREE.TorusGeometry(3.3, 0.45, 5, 12), boots, { at: [0.6, 12.2, z] });

  const head = group(body, [0.6, 31, 0]);
  const face = new THREE.SphereGeometry(8.2, 20, 16);
  const spots = face.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i) / 8.2, spots.getY(i) / 8.2, spots.getZ(i) / 8.2];
    const front = Math.max(0, x);
    const chin = 0.07 * Math.exp(-(((y + 0.84) / 0.2) ** 2) - (z / 0.28) ** 2) * front;
    const hollow = 0.05 * Math.exp(-(((y - 0.06) / 0.16) ** 2) - ((Math.abs(z) - 0.38) / 0.17) ** 2) * front;
    const out = 1 + chin - hollow;
    spots.setXYZ(i, x * 7.9 * out, y * 8.6, z * 7.8 * out * (y < 0 ? 1 - 0.16 * y * y : 1));
  }
  face.computeVertexNormals();
  add(head, face, skin);
  const lock = (points: Vec[], radii: number[]) => add(head, strand(points, radii, 6, 8), hair);
  add(head, new THREE.SphereGeometry(9, 18, 10, 0, FULL, 0, Math.PI * 0.54), hair, { at: [-1.1, 0.7, 0], turn: [0, 0, 0.38] });
  add(head, new THREE.SphereGeometry(8.6, 14, 10), hair, { at: [-2.4, 0.2, 0], scale: [0.86, 1.02, 1.02] });
  for (let i = 0; i < 6; i++) {
    const back = i * 2.1;
    for (const side of [-1, 1]) {
      lock([[4.2 - back, 8.8 - Math.max(0, i - 3) * 0.6, 1.4], [5.4 - back, 7.9, side * 4.2], [4.2 - back, 4.6, side * 7.6], [2.6 - back * 0.86, 1.4, side * 8.5]], [0.7, 1.4, 1.25, 0.3]);
    }
  }
  if (yours || id % 2) {
    add(head, new THREE.CapsuleGeometry(5.8, 7, 4, 12), hair, { at: [-4.6, -6.4, 0], scale: [0.72, 1, 1.36] });
    for (let i = 0; i < 9; i++) {
      const turn = ((i - 4) / 4) * 1.35;
      const [x, z] = [-4 - Math.cos(turn) * 4.4, Math.sin(turn) * 8.4];
      lock([[x, 1, z], [x - 0.5, -6, z * 1.02], [x + 0.3, -14.6 - (i % 3), z * 0.82]], [1.2, 1.7, 0.3]);
    }
  }
  if (!yours && id % 3 === 0) {
    const wool = paints.matt((p) => p.roofs[id % p.roofs.length], { of: "knit", span: 16 });
    const cap = group(head, [-0.8, 1.6, 0]);
    cap.rotation.z = 0.14;
    add(cap, new THREE.SphereGeometry(9.7, 18, 8, 0, FULL, 0, Math.PI * 0.46), wool);
    add(cap, new THREE.TorusGeometry(9.5, 1.3, 7, 22).rotateX(Math.PI / 2), wool, { at: [0, 1.2, 0], scale: [1, 1.5, 1] });
    add(cap, new THREE.IcosahedronGeometry(2.7, 1), paints.plain("#fbf6ee", "rug"), { at: [-0.6, 11, 0] });
  }
  const dark = paints.plain("#2b1a22", { of: "plain", rough: 0.4 });
  const white = paints.plain("#fffaf4", { of: "plain", rough: 0.3 });
  const iris = paints.plain(id % 2 ? "#6b7f4a" : "#6a4128", { of: "plain", rough: 0.3 });
  for (const side of [-1, 1]) {
    const eye = group(head, [7.1, 0.3, side * 3]);
    add(eye, new THREE.SphereGeometry(1.6, 9, 7), white, { at: [-0.4, 0, 0], scale: [0.6, 0.86, 1] });
    add(eye, new THREE.SphereGeometry(1.05, 9, 6), iris, { at: [0.26, 0, side * -0.1], scale: [0.42, 1, 0.94] });
    add(eye, new THREE.SphereGeometry(0.62, 7, 5), dark, { at: [0.52, 0, side * -0.1], scale: [0.42, 1, 0.94] });
    add(head, strand([[7.7, 0.7, side * 1.4], [8, 1.7, side * 3], [7, 0.8, side * 4.7]], [0.14, 0.26, 0.12], 6, 10), dark);
    add(head, strand([[7.8, 2.7, side * 1.4], [7.6, 3.3, side * 3], [6.6, 2.9, side * 4.7]], [0.34, 0.44, 0.14], 7, 10), hair);
    add(head, new THREE.SphereGeometry(1.7, 12, 9), skin, { at: [-0.2, -0.4, side * 7.7], scale: [0.72, 1.25, 0.5] });
    add(head, new THREE.TorusGeometry(1.3, 0.3, 5, 9, Math.PI * 1.5), skin, { at: [-0.2, -0.1, side * 8.3], scale: [0.75, 1.2, 1], turn: [0, 0, -0.6] });
  }
  add(head, strand([[7.6, 1.6, 0], [8.4, -0.2, 0], [9, -1.7, 0], [8, -2.4, 0]], [0.6, 0.8, 1.15, 0.5], 8, 7), skin);
  const lips = paints.plain("#a8504e", { of: "skin", rough: 0.8 });
  add(head, strand([[7, -4.2, -1.8], [7.7, -4.5, 0], [7, -4.2, 1.8]], [0.12, 0.44, 0.12], 8, 12), lips);

  // Both hands on the gun. The arms go up and down with the aim.
  const arms = group(body, [0, SHOULDERS - HIPS - 1, 0]);
  add(arms, strand([[-0.6, 0.4, 8], [1.4, -1.6, 11.2], [7, -7, 10], [11.4, -6, 7.4], [13.6, -4.4, 5.8]], [2.8, 3.7, 3.2, 2.7], 10, 12), coat);
  add(arms, strand([[-0.6, 0.4, -8], [2, -2, -11], [10, -6.2, -7], [15, -4.8, -1.6], [19.4, -3.6, 2.8]], [2.8, 3.7, 3.1, 2.6], 10, 13), coat);
  add(arms, strand([[12.4, -5, 6.4], [13.6, -4.4, 5.6]], [3, 3], 10, 2), boots);
  add(arms, strand([[17.6, -4.2, 0.9], [19, -3.7, 2.4]], [2.9, 2.9], 10, 2), boots);
  addHand(arms, skin, [15.4, -3.6, 5], 1, 0.86);
  addHand(arms, skin, [21, -2.8, 4.8], -1, 0.86);
  const updateGun = createGuns(paints, arms, [15, -2, 5]);
  const holder = arms.children[arms.children.length - 1];
  paints.join(root, [...legs, body, head, arms, holder], SMALL);
  const small = smallParts(root);

  let last: { x: number; y: number } | undefined;
  let stride = 0;
  let pace = 0;
  let raised = 0;

  return {
    root,
    /** From nearby, you also see laces, fingers and eyes. */
    detail(near: boolean) {
      for (const part of small) part.visible = near;
    },
    /** Aim is how far up the gun points. High is how far above the ground they are. */
    update(fighter: Fighter, dt: number, aim: number, high: number) {
      const { x, y, face, target, shot, hurt, safe, health } = fighter;
      const dx = last ? x - last.x : 0;
      const dy = last ? y - last.y : 0;
      const moved = Math.min(20, Math.hypot(dx, dy));
      last = { x, y };
      // Walking backwards moves the legs the other way.
      const forward = dx * Math.cos(face) + dy * Math.sin(face) < -0.01 ? -1 : 1;
      stride += moved * 0.085 * forward;
      if (dt > 0) pace = ease(pace, Math.min(1, moved / dt / 120), 12, dt);
      legs.forEach((leg, i) => {
        leg.rotation.z = high > 0 ? 0.35 - i * 0.6 : Math.sin(stride + i * Math.PI) * 0.72 * pace;
      });
      body.position.y = HIPS + Math.abs(Math.cos(stride)) * 1.6 * pace;
      body.rotation.z = -0.07 * pace * forward + (hurt < 0.15 ? 0.14 : 0);

      const ready = yours || target !== undefined || shot < 1.5;
      if (dt > 0) raised = ease(raised, ready ? 1 : 0, 9, dt);
      arms.rotation.z = aim - (1 - raised) * 0.62;
      head.rotation.z = aim * 0.6;

      root.position.set(x, high, y);
      root.rotation.y = -face;
      // They blink while nobody can hurt them.
      root.visible = health > 0 && !(safe > 0 && high === 0 && Math.sin(safe * 22) > 0.72);
      updateGun(fighter);
    },
  };
}

/** What lies on the ground: a gun on a crate, or a box with health. */
export function createLoot(paints: Paints<Scenery>, kind: "shotgun" | "rifle" | "health") {
  const root = new THREE.Group();
  const item = group(root, [0, 24, 0]);
  if (kind === "health") {
    const shell = paints.plain("#fbf6f1", { of: "plain", rough: 0.7 });
    const trim = paints.plain("#b9aeb0", "metal");
    add(item, softBox(26, 20, 14, 2), shell);
    for (const side of [-1, 1]) {
      for (const [w, h] of [[5, 13], [13, 5]]) add(item, softBox(w, h, 1.4, 0.4), paints.plain(DANGER, { of: "plain", rough: 0.6 }), { at: [0, 0, side * 7], shadow: false });
      add(item, softBox(1.6, 21, 15, 0.6), trim, { at: [side * 9.6, 0, 0] });
      limb(item, [side * 5.4, 10, 0], [side * 5.4, 13.6, 0], 0.9, trim);
    }
    limb(item, [-5.4, 13.6, 0], [5.4, 13.6, 0], 1.4, paints.plain("#33272c", { of: "leather", span: 10 }));
  } else {
    const gun = createGun(paints, kind);
    gun.scale.setScalar(1.35);
    gun.position.x = -6;
    item.add(gun);
    // The gun turns on its crate, which is made of boards and has iron corners.
    const boards = paints.matt((p) => p.crateEdge, { of: "wood", span: 40 });
    const frame = paints.matt((p) => p.crate, { of: "wood", span: 40 });
    const iron = paints.plain("#3a3644", { of: "metal", rough: 1.8 });
    add(root, softBox(31, 10, 21, 0.5), boards, { at: [0, 5.6, 0] });
    for (let i = 0; i < 4; i++) add(root, softBox(33, 1.6, 5.4, 0.5), boards, { at: [0, 11.6, (i - 1.5) * 5.9] });
    for (const x of [-14.6, 0, 14.6]) {
      for (const z of [-11.4, 11.4]) add(root, softBox(3.6, 11.4, 1.6, 0.5), frame, { at: [x, 5.9, z] });
    }
    for (const z of [-11.6, 11.6]) for (const y of [2, 9.6]) add(root, softBox(33, 2.8, 1.4, 0.5), frame, { at: [0, y, z] });
    for (const x of [-16, 16]) {
      for (const y of [2, 9.6]) add(root, softBox(1.4, 2.8, 24, 0.5), frame, { at: [x, y, 0] });
      for (const z of [-11.6, 11.6]) for (const y of [1.6, 11.4]) add(root, softBox(3, 3, 3, 0.6), iron, { at: [x, y, z] });
    }
  }
  // A thin beam of light shows it from far away.
  const beam = paints.glow(kind === "health" ? "#ffffff" : LAMP, { transparent: true, opacity: 0.17, depthWrite: false });
  paints.join(root, [item], 3.4);
  add(root, new THREE.CylinderGeometry(7, 15, 130, 14, 1, true), beam, { at: [0, 65, 0], shadow: false });
  return { root, item };
}

/** The parachute, which hangs above you on the way down. */
export function createParachute(paints: Paints<Scenery>) {
  const root = new THREE.Group();
  const panels = 12;
  const cloths = [paints.matt((p) => p.wall, "cloth", { side: THREE.DoubleSide }), paints.matt((p) => p.you, "cloth", { side: THREE.DoubleSide })];
  const rope = paints.plain("#4b3a40", "cloth");
  const wide = (Math.PI * 2) / panels;
  const open = Math.PI * 0.42;
  for (let i = 0; i < panels; i++) {
    // Every panel is pushed out by the air, and pulled in where the ropes are.
    const cloth = sheet((u, v) => {
      const turn = -(i + u) * wide;
      const down = v * open;
      const full = 1 + Math.sin(u * Math.PI) * 0.07 * Math.sin(v * Math.PI * 0.5);
      const edge = v > 0.95 ? Math.sin(u * Math.PI) * 5 : 0;
      return [Math.cos(turn) * Math.sin(down) * 92 * full, Math.cos(down) * 92 * full + edge, Math.sin(turn) * Math.sin(down) * 92 * full];
    }, 8, 14);
    add(root, cloth, cloths[i % 2], { at: [0, 108, 0], shadow: false });
    const seam = Array.from({ length: 6 }, (_, n): Vec => {
      const down = (n / 5) * open;
      return [Math.cos(i * wide) * Math.sin(down) * 92.4, 108 + Math.cos(down) * 92.4, -Math.sin(i * wide) * Math.sin(down) * 92.4];
    });
    add(root, strand(seam, [0.5, 0.5], 5, 14), rope, { shadow: false });
    const [x, y, z] = seam[5];
    limb(root, [Math.cos(i * wide) * 3, 58, -Math.sin(i * wide) * 9], [x, y, z], 0.34, rope);
  }
  for (const side of [-1, 1]) limb(root, [0, 48, side * 7], [0, 58, side * 9], 0.8, rope);
  paints.join(root);
  return root;
}
