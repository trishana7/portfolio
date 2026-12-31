// The guests in 3D. They stand still, look at you and blink.
import * as THREE from "three";

import { add, group, limb } from "@/three/shapes";

import type { Paints } from "../paints";
import type { Look } from "./cases";
import { COAT, type Colors, HAIR } from "./colors";

const DARK = "#2b1a22";

/** Someone who stands at the origin and looks along +x. Their eyes are at the height of yours. */
export function createGuest(paints: Paints<Colors>, { skin: tone, cut, hair: shade, coat: cloth, wears }: Look) {
  const root = new THREE.Group();
  const skin = paints.plain(tone);
  const hair = paints.plain(HAIR[shade]);
  const coat = paints.plain(COAT[cloth]);
  const light = paints.plain("#f6ead9");
  const dark = paints.plain(DARK);
  const trousers = paints.plain("#4d4560");
  const ball = (parent: THREE.Object3D, r: number, material: THREE.Material, at: [number, number, number], scale?: [number, number, number]) =>
    add(parent, new THREE.SphereGeometry(r, 20, 14), material, { at, scale });

  for (const side of [-1, 1]) {
    limb(root, [0, 24, side * 4.4], [0, 5, side * 4.6], 3.7, trousers);
    ball(root, 4.2, dark, [2, 2.2, side * 4.8], [1.55, 0.62, 1]);
  }
  const body = group(root);
  // A long coat, open at the neck.
  add(body, new THREE.CylinderGeometry(8.4, 11.6, 24, 22), coat, { at: [0, 24, 0], scale: [0.82, 1, 1.05] });
  add(body, new THREE.CapsuleGeometry(8.7, 9, 8, 22), coat, { at: [0, 39, 0], scale: [0.8, 1, 1.16] });
  add(body, new THREE.CylinderGeometry(3, 5.6, 8, 14), light, { at: [2.7, 46.6, 0], scale: [0.7, 1, 0.9] });
  add(body, new THREE.CylinderGeometry(3.1, 3.5, 7, 14), skin, { at: [0, 51, 0] });
  for (const y of [40, 34.5, 29]) ball(body, 0.75, light, [7.2 + (40 - y) * 0.12, y, 0], [0.6, 1, 1]);
  // The arms hang down, and the hands meet in front.
  for (const side of [-1, 1]) {
    limb(body, [-0.4, 45, side * 9.6], [-0.6, 34, side * 11.6], 2.9, coat);
    limb(body, [-0.6, 34, side * 11.6], [8, 28.6, side * 4.4], 2.6, coat);
    ball(body, 2.6, skin, [9.4, 28, side * 2]);
  }

  const head = group(root, [0.4, 59, 0]);
  ball(head, 8, skin, [0, 0, 0], [0.96, 1.08, 0.94]);
  for (const side of [-1, 1]) ball(head, 1.7, skin, [-0.2, -0.6, side * 7.5], [0.7, 1.2, 0.6]);
  ball(head, 1.1, skin, [7.9, -1.4, 0], [1, 1.1, 0.9]);
  for (const side of [-1, 1]) {
    add(head, new THREE.BoxGeometry(0.7, 0.7, 2.8), hair, { at: [7.2, 3.6, side * 3], turn: [side * 0.18, 0, 0] });
  }

  // Hair: a cap over the head, and then what makes each cut different.
  const cap = (r: number, down: number, tilt: number, at: [number, number, number]) =>
    add(head, new THREE.SphereGeometry(r, 26, 16, 0, Math.PI * 2, 0, Math.PI * down), hair, { at, turn: [0, 0, tilt] });
  cap(8.9, 0.52, 0.4, [-0.8, 0.9, 0]);
  ball(head, 8.3, hair, [-1.9, 0.3, 0], [0.88, 1.04, 0.99]);
  if (cut === "long") {
    add(head, new THREE.CapsuleGeometry(6.2, 13, 8, 18), hair, { at: [-4.4, -8.6, 0], scale: [0.62, 1, 1.28] });
    for (const side of [-1, 1]) limb(head, [0.6, 1, side * 7.7], [-0.8, -13, side * 7.4], 2.1, hair);
  } else if (cut === "bob") {
    for (const side of [-1, 1]) limb(head, [1, 1.6, side * 7.7], [0.6, -5, side * 7.6], 2.5, hair);
    add(head, new THREE.CapsuleGeometry(6, 4, 8, 18), hair, { at: [-3.4, -3.6, 0], scale: [0.72, 1, 1.4] });
    // A fringe.
    ball(head, 6.4, hair, [3.4, 5.2, 0], [0.8, 0.42, 1.06]);
  } else if (cut === "bun") {
    ball(head, 4, hair, [-3.6, 10, 0]);
  } else if (cut === "curly") {
    for (let i = 0; i < 26; i++) {
      const up = 1 - (i / 25) * 1.25;
      const turn = i * 2.4;
      const flat = Math.sqrt(Math.max(0, 1 - up * up)) * 8.6;
      const x = Math.cos(turn) * flat;
      // Leave the face free.
      if (x > 3 && up < 0.62) continue;
      ball(head, 2.9, hair, [x - 1, up * 9 + 0.6, Math.sin(turn) * flat]);
    }
  } else if (cut === "beard") {
    add(head, new THREE.SphereGeometry(8.3, 24, 14, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42), hair, { at: [0.5, -0.2, 0], scale: [1.02, 1.16, 0.97] });
    add(head, new THREE.CapsuleGeometry(0.75, 3.6, 4, 8), hair, { at: [7.7, -3, 0], turn: [Math.PI / 2, 0, 0] });
  }
  add(head, new THREE.CapsuleGeometry(0.42, 2, 4, 8), paints.plain("#a8504e"), { at: [cut === "beard" ? 7.9 : 7.1, -4.5, 0], turn: [Math.PI / 2, 0, 0] });

  if (wears === "glasses") {
    for (const side of [-1, 1]) {
      add(head, new THREE.TorusGeometry(2.3, 0.34, 8, 24), dark, { at: [8.2, 0.5, side * 3], turn: [0, Math.PI / 2, 0] });
      limb(head, [7.8, 1, side * 5.1], [0.4, 0.8, side * 7.9], 0.28, dark);
    }
    limb(head, [8.5, 0.9, -0.8], [8.5, 0.9, 0.8], 0.3, dark);
  } else if (wears === "a hat") {
    const felt = paints.plain("#3b4a5e");
    add(head, new THREE.CylinderGeometry(12.6, 13, 0.9, 30), felt, { at: [-0.4, 5.4, 0], turn: [0, 0, 0.09] });
    add(head, new THREE.CylinderGeometry(7.4, 8.9, 8, 26), felt, { at: [-0.8, 9.4, 0], turn: [0, 0, 0.09] });
    add(head, new THREE.CylinderGeometry(8.75, 9.05, 2, 26), paints.plain("#f2c15f"), { at: [-0.5, 6.8, 0], turn: [0, 0, 0.09] });
  } else if (wears === "a scarf") {
    const wool = paints.plain("#f2c15f");
    add(body, new THREE.TorusGeometry(4.9, 2.2, 12, 26), wool, { at: [0.6, 48.4, 0], turn: [Math.PI / 2, -0.16, 0], scale: [1, 1.1, 1] });
    add(body, new THREE.BoxGeometry(1.6, 15, 4), wool, { at: [7.9, 40, 3], turn: [0.06, 0, 0.09] });
  }

  const eyes = group(head, [7.1, 0.6, 0]);
  for (const side of [-1, 1]) {
    ball(eyes, 1.7, paints.plain("#fffaf4"), [-0.35, 0, side * 3], [0.55, 0.92, 1]);
    ball(eyes, 1.05, dark, [0.4, 0, side * 3 - side * 0.15], [0.5, 1.05, 1]);
  }
  paints.join(root, [body, head, eyes]);

  // Everybody blinks at their own time.
  const own = [...tone, ...cloth].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  let looking = 0;
  return {
    root,
    /** Aside is how far to the side you are from where they face. */
    update(time: number, dt: number, { x, y, face }: { x: number; y: number; face: number }, aside: number, talking: boolean) {
      root.position.set(x, 0, y);
      root.rotation.y = -face;
      looking += (Math.max(-0.9, Math.min(0.9, aside)) - looking) * Math.min(1, dt * 6);
      const breath = Math.sin(time * 1.5 + own);
      body.scale.y = 1 + breath * 0.004;
      head.position.y = 59 + breath * 0.16;
      head.rotation.set(0, -looking, talking ? Math.sin(time * 3.1) * 0.035 : 0);
      eyes.scale.y = (time * 0.31 + own * 0.37) % 1 < 0.04 ? 0.12 : 1;
    },
  };
}
