import * as THREE from "three";

import { add, ball, clay, ease, fuse, group, strand, type Vec } from "./shapes";

/** A ginger cat, curled up asleep. Its origin is on the desk, facing left. */
export function createCat() {
  const root = new THREE.Group();
  const fur = clay("#e39a68", { roughness: 0.95 });
  const stripe = clay("#c26c3c", { roughness: 0.95 });
  const cream = clay("#fdeedb", { roughness: 0.95 });
  const pink = clay("#cf737c");
  const line = clay("#4b2b33");

  const body = group(root);
  add(body, ball(1, 40), fur, { at: [0.16, 0.33, 0], scale: [0.64, 0.38, 0.44] });
  for (const x of [-0.02, 0.18, 0.38, 0.56]) {
    const size = Math.sqrt(1 - ((x - 0.16) / 0.64) ** 2);
    const points = [-1, -0.5, 0, 0.5, 1].map(
      (angle): Vec => [x, 0.325 + Math.cos(angle) * 0.38 * size, Math.sin(angle) * 0.44 * size],
    );
    add(body, strand(points, [0.004, 0.028, 0.03, 0.028, 0.004], 8), stripe, { shadow: false });
  }

  const tail = group(root, [0.72, 0.1, 0.06]);
  add(tail, strand([[0, 0, 0], [0.02, 0, 0.36], [-0.36, 0, 0.5], [-0.74, -0.01, 0.44]], [0.06, 0.09, 0.09, 0.075]), fur);
  add(tail, ball(0.078), cream, { at: [-0.75, -0.01, 0.44], scale: [1.4, 1, 1] });

  const head = group(root, [-0.46, 0.29, 0.2]);
  add(head, ball(0.31, 40), fur, { scale: [1.1, 0.92, 0.95] });
  const ears = [-1, 1].map((side) => {
    const ear = group(head, [side * 0.2, 0.2, 0]);
    ear.rotation.z = side * -0.3;
    add(ear, new THREE.ConeGeometry(0.115, 0.22, 20), fur, { at: [0, 0.07, 0], scale: [1, 1, 0.6] });
    add(ear, new THREE.ConeGeometry(0.07, 0.15, 16), pink, { at: [0, 0.055, 0.042], scale: [1, 1, 0.5], shadow: false });
    return ear;
  });
  add(head, ball(0.14), cream, { at: [0, -0.09, 0.235], scale: [1.15, 0.8, 0.6] });
  add(head, ball(0.028, 16), pink, { at: [0, -0.035, 0.325], scale: [1.3, 0.9, 0.8], shadow: false });
  for (const [x, height] of [[-0.09, 0.055], [0, 0.075], [0.09, 0.055]]) {
    add(head, strand([[x, 0.17, 0.235], [x, 0.17 + height, 0.19], [x, 0.2 + height, 0.14]], [0.004, 0.018, 0.004], 8), stripe, { shadow: false });
  }
  const asleep = group(head);
  const awake = group(head);
  for (const side of [-1, 1]) {
    add(asleep, strand([[side * 0.07, 0.04, 0.278], [side * 0.13, 0.005, 0.272], [side * 0.19, 0.04, 0.25]], [0.006, 0.011, 0.006], 8), line, { shadow: false });
    add(awake, ball(0.05, 20), clay("#dcd77c", { roughness: 0.2 }), { at: [side * 0.13, 0.03, 0.25], scale: [1, 1, 0.6], shadow: false });
    add(awake, ball(0.03, 16), line, { at: [side * 0.13, 0.03, 0.276], scale: [0.55, 1.2, 0.5], shadow: false });
    add(head, ball(0.07), fur, { at: [side * 0.13 + 0.12, -0.23, 0.26], scale: [1.4, 0.7, 1] });
  }
  awake.visible = false;
  fuse(root, { moving: [body, tail, head, ears[1], asleep, awake] });

  let wokenUntil = 0;
  return {
    root,
    wake(time: number) {
      wokenUntil = time + 2.5;
    },
    update(time: number, dt: number) {
      const up = time < wokenUntil;
      awake.visible = up;
      asleep.visible = !up;
      const breath = 1 + Math.sin(time * 1.3) * 0.025;
      body.scale.set(1, breath, breath);
      head.position.y = ease(head.position.y, up ? 0.38 : 0.29, 6, dt);
      head.rotation.z = ease(head.rotation.z, up ? 0 : 0.08, 6, dt);
      tail.rotation.y = Math.sin(time * 0.9) * 0.05 + (up ? Math.sin(time * 6) * 0.08 : 0);
      // One ear twitches every few seconds.
      ears[1].rotation.x = time % 4.7 < 0.3 ? Math.sin(time * 40) * 0.22 : 0;
    },
  };
}
