// You and your rivals in 3D, and what they carry.
import * as THREE from "three";

import { add, ease, fuse, group, type Vec } from "@/three/shapes";

import { LAMP } from "../canvas";
import type { Fighter, GunName } from "./engine";
import type { Paints } from "./paints";
import { DANGER } from "./scenery";

const HAIR = ["#4a2b2c", "#2b1a22", "#6b3d2a", "#3a3340", "#8a5a3a"];
const SKIN = ["#f0bf9d", "#c98d66", "#e3aa82", "#a86f4d"];
const TROUSERS = ["#4d4560", "#5b4a3f", "#3e4c5c", "#5d5347"];
const METAL = "#2c2733";
const UP = new THREE.Vector3(0, 1, 0);
const HIPS = 31;
const SHOULDERS = 50;

/** A straight, round piece between two points. */
function limb(parent: THREE.Object3D, from: Vec, to: Vec, thick: number, material: THREE.Material) {
  const start = new THREE.Vector3(...from);
  const way = new THREE.Vector3(...to).sub(start);
  const mesh = add(parent, new THREE.CapsuleGeometry(thick, way.length(), 4, 10), material, {
    at: start.addScaledVector(way, 0.5).toArray(),
  });
  mesh.quaternion.setFromUnitVectors(UP, way.normalize());
}

/** A gun that points along +x, held at its origin. */
export function createGun(paints: Paints, kind: GunName) {
  const gun = new THREE.Group();
  const metal = paints.plain(METAL);
  const part = (size: Vec, at: Vec, material = metal) => add(gun, new THREE.BoxGeometry(...size), material, { at });
  const barrel = (long: number, thick: number, at: Vec) =>
    add(gun, new THREE.CylinderGeometry(thick, thick, long, 8).rotateZ(Math.PI / 2), metal, { at });
  if (kind === "pistol") {
    part([13, 3.4, 2.6], [5, 2.4, 0]);
    part([3.4, 6.5, 2.4], [0, -1.6, 0]);
  } else if (kind === "shotgun") {
    const wood = paints.plain("#8a5233");
    part([13, 4.4, 3], [-7, 0.4, 0], wood);
    part([8, 4.6, 3.4], [3, 1.8, 0]);
    barrel(25, 1.35, [16, 3, 0]);
    part([10, 3, 3.6], [15, 0.6, 0], wood);
  } else {
    const green = paints.plain("#5c6b4e");
    part([12, 4.2, 2.6], [-8, 0.6, 0], green);
    part([16, 5, 3.2], [4, 1.8, 0], green);
    barrel(18, 0.95, [20, 2.4, 0]);
    part([3.4, 9, 2.4], [7, -4, 0]);
    part([3, 6, 2.4], [0, -2.6, 0]);
    barrel(9, 1.5, [4, 6.4, 0]);
  }
  paints.join(gun);
  return gun;
}

/** Where a gun ends, for the flash. */
const ENDS: Record<GunName, number> = { pistol: 12, shotgun: 29, rifle: 30 };

/** All three guns at one place, with only the right one showing. */
export function createGuns(paints: Paints, parent: THREE.Object3D, at: Vec) {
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

/** Your arms and gun, as you see them through your own eyes. They point along +x. */
export function createHands(paints: Paints) {
  const root = new THREE.Group();
  const skin = paints.plain(SKIN[0]);
  const coat = paints.matt((p) => p.you);
  const arms = group(root);
  limb(arms, [-22, -13, 9], [-4, -3.4, 1.2], 3.4, coat);
  add(arms, new THREE.SphereGeometry(3, 12, 10), skin, { at: [-0.4, -1.8, 0.2], scale: [1.1, 1.15, 1] });
  limb(arms, [-20, -14, -17], [3, -3.6, -3.4], 3.2, coat);
  add(arms, new THREE.SphereGeometry(3, 12, 10), skin, { at: [5.4, -1.9, -1.2], scale: [1.2, 0.9, 1.1] });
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
export function createPerson(paints: Paints, id: number) {
  const yours = id === 0;
  const root = new THREE.Group();
  const skin = paints.plain(yours ? SKIN[0] : SKIN[id % SKIN.length]);
  const hair = paints.plain(HAIR[id % HAIR.length]);
  const coat = paints.matt(yours ? (p) => p.you : (p) => p.jackets[id % p.jackets.length]);
  const trousers = paints.plain(TROUSERS[id % TROUSERS.length]);
  const boots = paints.plain("#33272c");
  const bag = paints.matt(yours ? (p) => p.crate : (p) => p.crateEdge);

  const legs = [-1, 1].map((side) => {
    const leg = group(root, [0, HIPS, side * 5]);
    limb(leg, [0, -2, 0], [0.5, -23, 0], 4.3, trousers);
    add(leg, new THREE.SphereGeometry(4.6, 10, 8), boots, { at: [2.2, -27.4, 0], scale: [1.5, 0.8, 1] });
    return leg;
  });

  const body = group(root, [0, HIPS, 0]);
  add(body, new THREE.CapsuleGeometry(9.2, 11, 6, 14), coat, { at: [0, 9, 0], scale: [0.78, 1, 1.12] });
  add(body, new THREE.CylinderGeometry(9.4, 9.4, 3, 14), boots, { at: [0, 0.5, 0], scale: [0.8, 1, 1.12] });
  add(body, new THREE.CylinderGeometry(3.2, 3.6, 6, 10), skin, { at: [0, 21.5, 0] });
  // A backpack, which is most of what you see of yourself.
  add(body, new THREE.BoxGeometry(8, 17, 15), bag, { at: [-10, 10, 0] });
  add(body, new THREE.BoxGeometry(3, 7, 11), coat, { at: [-14.6, 7, 0] });
  add(body, new THREE.CylinderGeometry(3, 3, 17, 10).rotateX(Math.PI / 2), trousers, { at: [-10, 20.4, 0] });

  const head = group(body, [0.6, 31, 0]);
  add(head, new THREE.SphereGeometry(8.4, 20, 16), skin, { scale: [0.96, 1.04, 0.96] });
  add(head, new THREE.SphereGeometry(9.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, { at: [-1.1, 0.7, 0], turn: [0, 0, 0.36] });
  add(head, new THREE.SphereGeometry(8.6, 18, 12), hair, { at: [-2.4, 0.2, 0], scale: [0.86, 1.02, 1.02] });
  if (yours || id % 2) add(head, new THREE.CapsuleGeometry(5.8, 7, 5, 12), hair, { at: [-4.6, -6.4, 0], scale: [0.72, 1, 1.36] });
  if (!yours && id % 3 === 0) {
    const wool = paints.matt((p) => p.roofs[id % p.roofs.length]);
    add(head, new THREE.SphereGeometry(9.7, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), wool, { at: [-0.8, 1.6, 0], turn: [0, 0, 0.14] });
    add(head, new THREE.SphereGeometry(2.6, 10, 8), wool, { at: [-2, 12, 0] });
  }
  const dark = paints.plain("#2b1a22");
  for (const side of [-1, 1]) {
    add(head, new THREE.SphereGeometry(1.25, 10, 8), dark, { at: [7.6, 0.2, side * 3.1], scale: [0.6, 1.25, 1], shadow: false });
    add(head, new THREE.BoxGeometry(0.8, 0.8, 3), hair, { at: [7.7, 3, side * 3.2], turn: [side * 0.16, 0, 0], shadow: false });
  }
  add(head, new THREE.SphereGeometry(1.2, 8, 6), skin, { at: [8.2, -1.7, 0] });
  add(head, new THREE.BoxGeometry(0.7, 0.7, 3), paints.plain("#a8504e"), { at: [7.4, -4.2, 0], shadow: false });

  // Both hands on the gun. The arms go up and down with the aim.
  const arms = group(body, [0, SHOULDERS - HIPS - 1, 0]);
  limb(arms, [0, 0, 10.4], [7, -7, 9.6], 3.1, coat);
  limb(arms, [7, -7, 9.6], [14, -4.4, 5.6], 2.8, coat);
  limb(arms, [0, 0, -10.4], [10, -5.6, -6.4], 3.1, coat);
  limb(arms, [10, -5.6, -6.4], [20, -3.4, 3.4], 2.8, coat);
  add(arms, new THREE.SphereGeometry(2.9, 10, 8), skin, { at: [15, -4, 5] });
  add(arms, new THREE.SphereGeometry(2.9, 10, 8), skin, { at: [21, -3.4, 4] });
  const updateGun = createGuns(paints, arms, [15, -2, 5]);
  const holder = arms.children[arms.children.length - 1];
  paints.join(root, [...legs, body, head, arms, holder]);

  let last: { x: number; y: number } | undefined;
  let stride = 0;
  let pace = 0;
  let raised = 0;

  return {
    root,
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
export function createLoot(paints: Paints, kind: "shotgun" | "rifle" | "health") {
  const root = new THREE.Group();
  const item = group(root, [0, 24, 0]);
  if (kind === "health") {
    add(item, new THREE.BoxGeometry(26, 20, 14), paints.plain("#fbf6f1"));
    for (const [w, h] of [[5, 13], [13, 5]]) add(item, new THREE.BoxGeometry(w, h, 15.4), paints.plain(DANGER), { shadow: false });
    add(item, new THREE.BoxGeometry(12, 4, 4), paints.plain("#e4d6cf"), { at: [0, 12, 0] });
  } else {
    const gun = createGun(paints, kind);
    gun.scale.setScalar(1.35);
    gun.position.x = -6;
    item.add(gun);
    // The gun turns on its crate.
    add(root, new THREE.BoxGeometry(34, 12, 24), paints.matt((p) => p.crateEdge), { at: [0, 6, 0] });
    for (const x of [-14, 14]) add(root, new THREE.BoxGeometry(4, 13, 25.4), paints.matt((p) => p.crate), { at: [x, 6, 0] });
  }
  // A thin beam of light shows it from far away.
  const beam = paints.glow(kind === "health" ? "#ffffff" : LAMP, { transparent: true, opacity: 0.17, depthWrite: false });
  paints.join(root, [item]);
  add(root, new THREE.CylinderGeometry(7, 15, 130, 14, 1, true), beam, { at: [0, 65, 0], shadow: false });
  return { root, item };
}

/** The parachute, which hangs above you on the way down. */
export function createParachute(paints: Paints) {
  const root = new THREE.Group();
  const panels = 12;
  const cloths = [paints.matt((p) => p.wall, { side: THREE.DoubleSide }), paints.matt((p) => p.you, { side: THREE.DoubleSide })];
  const rope = paints.plain("#4b3a40");
  for (let i = 0; i < panels; i++) {
    const wide = (Math.PI * 2) / panels;
    add(root, new THREE.SphereGeometry(92, 3, 8, i * wide, wide, 0, Math.PI * 0.42), cloths[i % 2], { at: [0, 108, 0], shadow: false });
    if (i % 2) continue;
    const x = -Math.cos(i * wide) * 89;
    const z = Math.sin(i * wide) * 89;
    limb(root, [0, 50, 0], [x, 131, z], 0.4, rope);
  }
  fuse(root);
  return root;
}
