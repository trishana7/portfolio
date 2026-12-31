import * as THREE from "three";

import { rest } from "./rest";
import { add, ball, clay, ease, fuseInSteps, group, strand, type Vec } from "./shapes";

/** A ginger cat, curled up asleep. Its origin is on the desk, facing left. */
export async function createCat() {
  const root = new THREE.Group();
  const fur = clay("#e39a68", "fur");
  const stripe = clay("#c26c3c", "fur");
  const cream = clay("#fdeedb", "fur");
  const white = clay("#fdeedb");
  const pink = clay("#cf737c", "skin");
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

  // A back leg, tucked under the body.
  add(body, ball(0.2), fur, { at: [0.45, 0.18, 0.24], scale: [1.15, 0.86, 0.8] });
  const tail = group(root, [0.72, 0.1, 0.06]);
  add(tail, strand([[0, 0, 0], [0.02, 0, 0.36], [-0.36, 0, 0.5], [-0.74, -0.01, 0.44]], [0.06, 0.09, 0.09, 0.075]), fur);
  add(tail, ball(0.078), cream, { at: [-0.75, -0.01, 0.44], scale: [1.4, 1, 1] });

  await rest();
  const head = group(root, [-0.46, 0.29, 0.2]);
  add(head, ball(0.31, 40), fur, { scale: [1.1, 0.92, 0.95] });
  const ears = [-1, 1].map((side) => {
    const ear = group(head, [side * 0.2, 0.2, 0]);
    ear.rotation.z = side * -0.3;
    add(ear, new THREE.ConeGeometry(0.115, 0.22, 20), fur, { at: [0, 0.07, 0], scale: [1, 1, 0.6] });
    add(ear, new THREE.ConeGeometry(0.07, 0.15, 16), pink, { at: [0, 0.055, 0.042], scale: [1, 1, 0.5], shadow: false });
    // Long hair inside the ears.
    for (const x of [-0.03, 0, 0.03]) {
      add(ear, strand([[x - side * 0.02, -0.02, 0.07], [x, 0.04, 0.085], [x + side * 0.015, 0.09, 0.07]], [0.012, 0.01, 0.002], 6, 8), cream, { shadow: false });
    }
    return ear;
  });
  // A muzzle in two halves, with whiskers.
  add(head, ball(0.14), white, { at: [0, -0.09, 0.235], scale: [1.15, 0.8, 0.6] });
  for (const side of [-1, 1]) {
    add(head, ball(0.075, 20), white, { at: [side * 0.062, -0.085, 0.282], scale: [1, 0.8, 0.6] });
    for (const i of [-1, 0, 1]) {
      const y = -0.08 + i * 0.022;
      add(head, strand([[side * 0.09, y, 0.31], [side * 0.24, y + 0.012 + i * 0.02, 0.33], [side * 0.4, y - 0.02 + i * 0.045, 0.29]], [0.0034, 0.0028, 0.0008], 5, 10), white, { shadow: false });
    }
  }
  add(head, strand([[-0.05, -0.115, 0.327], [-0.022, -0.128, 0.333], [0, -0.108, 0.335], [0.022, -0.128, 0.333], [0.05, -0.115, 0.327]], [0.003, 0.0055, 0.0055, 0.0055, 0.003], 6, 16), line, { shadow: false });
  add(head, strand([[0, -0.055, 0.336], [0, -0.108, 0.335]], [0.004, 0.0045], 6, 4), line, { shadow: false });
  add(head, ball(0.028, 16), pink, { at: [0, -0.035, 0.325], scale: [1.3, 0.9, 0.8], shadow: false });
  for (const [x, height] of [[-0.09, 0.055], [0, 0.075], [0.09, 0.055]]) {
    add(head, strand([[x, 0.17, 0.235], [x, 0.17 + height, 0.19], [x, 0.2 + height, 0.14]], [0.004, 0.018, 0.004], 8), stripe, { shadow: false });
  }
  const asleep = group(head);
  const awake = group(head);
  for (const side of [-1, 1]) {
    add(asleep, strand([[side * 0.07, 0.04, 0.278], [side * 0.13, 0.005, 0.272], [side * 0.19, 0.04, 0.25]], [0.006, 0.011, 0.006], 8), line, { shadow: false });
    add(awake, ball(0.05, 20), clay("#dcd77c", { of: "plain", rough: 0.3 }), { at: [side * 0.13, 0.03, 0.25], scale: [1, 1, 0.6], shadow: false });
    add(awake, ball(0.03, 16), line, { at: [side * 0.13, 0.03, 0.276], scale: [0.55, 1.2, 0.5], shadow: false });
    const paw = group(head, [side * 0.13 + 0.12, -0.23, 0.26]);
    add(paw, ball(0.07), fur, { scale: [1.4, 0.7, 1] });
    for (const x of [-0.045, 0, 0.045]) add(paw, ball(0.03, 12), fur, { at: [x, -0.008, 0.055], scale: [0.85, 0.8, 0.9] });
  }
  awake.visible = false;
  await rest();
  await fuseInSteps(root, { moving: [body, tail, head, ears[1], asleep, awake] });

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
