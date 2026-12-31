// The guests in 3D. They stand still, look at you and blink.
import * as THREE from "three";

import { add, group, limb, sheet, strand, turned, type Vec } from "@/three/shapes";

import type { Paints } from "../paints";
import type { Look } from "./cases";
import { COAT, type Colors, HAIR } from "./colors";

const DARK = "#2b1a22";
const FULL = Math.PI * 2;

/** How wide a coat is, from its hem to the shoulders: how high, how wide. */
const CUT: [number, number][] = [[11, 12.2], [18, 11.2], [26, 9.8], [32, 9], [38, 9.4], [43, 9.7], [46, 9.2], [48.4, 7.4], [49.8, 4.6]];

function widthAt(high: number) {
  const next = Math.max(1, CUT.findIndex(([y]) => y >= high));
  const [[y, r], [y2, r2]] = [CUT[next - 1], CUT[next]];
  return THREE.MathUtils.lerp(r, r2, THREE.MathUtils.smoothstep(high, y, y2));
}

/** A place on the coat: how far around from the front, how high, and how far off the cloth. */
function onCoat(turn: number, high: number, off = 0): Vec {
  const r = widthAt(high) + off;
  return [Math.cos(turn) * r * 0.82, high, Math.sin(turn) * r * 1.08];
}

/** Someone who stands at the origin and looks along +x. Their eyes are at the height of yours. */
export function createGuest(paints: Paints<Colors>, { skin: tone, cut, hair: shade, coat: cloth, wears }: Look) {
  const root = new THREE.Group();
  const skin = paints.plain(tone, "skin");
  const lid = paints.plain(`#${new THREE.Color(tone).multiplyScalar(0.8).getHexString()}`, "skin");
  const hair = paints.plain(HAIR[shade], "hair");
  const coat = paints.plain(COAT[cloth], { of: "cloth", span: 15 });
  const lining = paints.plain(`#${new THREE.Color(COAT[cloth]).multiplyScalar(0.62).getHexString()}`, { of: "cloth", span: 15 });
  const light = paints.plain("#f6ead9", { of: "cloth", span: 12 });
  const dark = paints.plain(DARK, { of: "plain", rough: 0.5 });
  const leather = paints.plain("#3a2520", { of: "leather", rough: 0.7, span: 14 });
  const horn = paints.plain("#e9dcc3", { of: "plain", rough: 0.5 });
  const trousers = paints.plain("#4d4560", { of: "cloth", span: 15 });
  const ball = (parent: THREE.Object3D, r: number, material: THREE.Material, at: Vec, scale?: Vec, turn?: Vec) =>
    add(parent, new THREE.SphereGeometry(r, r < 2 ? 12 : 22, r < 2 ? 8 : 16), material, { at, scale, turn });

  for (const side of [-1, 1]) {
    const z = side * 4.6;
    // Trousers with a crease, over a shoe with a sole and laces.
    add(root, sheet((u, v) => {
      const turn = -u * FULL;
      const r = 3.5 + v * 0.8 + (v < 0.12 ? 0.3 : 0);
      const crease = Math.max(0, Math.cos(turn)) ** 6 * 0.7;
      return [Math.cos(turn) * (r + crease) + v * 0.2, 3.6 + v * 22, z + Math.sin(turn) * r];
    }, 18, 5), trousers);
    ball(root, 1, leather, [2.6, 2.4, z], [6.4, 2.5, 3.3]);
    ball(root, 1, leather, [-0.6, 3, z], [3.6, 3, 3]);
    add(root, sheet((u, v) => {
      const turn = -u * FULL;
      const r = v < 0.5 ? 1 : 0.94;
      return [2.4 + Math.cos(turn) * 7 * r, v * 1.2, z + Math.sin(turn) * (3.4 + Math.cos(turn) * 0.3) * r];
    }, 24, 2), dark);
    for (let i = 0; i < 3; i++) limb(root, [3.2 + i * 1.1, 4.7 - i * 0.42, z - 1.1], [3.2 + i * 1.1, 4.7 - i * 0.42, z + 1.1], 0.24, horn);
  }

  const body = group(root);
  // A long coat with folds. Its right side goes over the left.
  add(body, sheet((u, v) => {
    const high = 11 + v * 38.8;
    const turn = -u * FULL;
    const loose = Math.max(0, 1 - v * 1.7);
    const fold = Math.cos(turn * 9 + Math.sin(v * 5)) * 0.55 * loose + Math.cos(turn * 4 + 1) * 0.5 * loose;
    return onCoat(turn, high, fold);
  }, 56, 22), coat);
  add(body, sheet((u, v) => onCoat(u * FULL, 11 + v * 5, -0.35), 40, 1), lining);
  add(body, strand([[0.04, 47], [0.03, 40], [0.02, 32], [0.03, 24], [0.05, 11.2]].map(([turn, high]) => onCoat(turn, high, 0.1)), [0.34, 0.34, 0.34], 6, 26), coat);
  for (const y of [40, 34.6, 29.2, 23.8]) {
    const [x, , z] = onCoat(0.13, y, 0.35);
    add(body, turned([[0.98, 0], [1, 0.25], [0.7, 0.42], [0, 0.34]], 14), horn, { at: [x, y, z], turn: [0, 0, -Math.PI / 2] });
  }
  // A collar, and what is under it.
  add(body, new THREE.CylinderGeometry(3.4, 5.4, 7, 18, 1, true), light, { at: [1.6, 47.6, 0], scale: [0.8, 1, 0.92] });
  add(body, new THREE.CylinderGeometry(3.1, 3.6, 8, 18), skin, { at: [0, 51.4, 0] });
  for (const side of [-1, 1]) {
    add(body, sheet((u, v) => {
      // From the back of the neck down to the first button.
      const turn = side * (2.7 - u * 2.62);
      const high = 50.6 - u * u * 8.6;
      const wide = 1.4 + Math.sin(u * Math.PI) * 2.6;
      const [x, y, z] = onCoat(turn, Math.min(49.6, high), 0.6 + v * 1.1);
      const at = side > 0 ? v : 1 - v;
      return [x * (1 + at * 0.05) + at * u * 0.8, y - at * wide + (1 - at) * 1.2, z * (1 + at * 0.12)];
    }, 18, 4), coat);
    add(body, strand([0.55, 0.75, 0.95].map((turn) => onCoat(side * turn, 25.4, 0.5)), [0.3, 0.42, 0.3], 6, 10), coat);
    // The arms hang down, and the hands meet in front.
    add(body, strand([[-0.6, 47, side * 7.4], [-0.8, 43.6, side * 10.6], [-0.8, 38, side * 11.8], [0, 33.6, side * 11.8], [3.4, 30.6, side * 9], [8, 28.7, side * 4.6]], [2.6, 3.6, 3.3, 3.1, 2.8, 2.5], 16, 30), coat);
    add(body, strand([[6.6, 29.2, side * 5.9], [7.6, 28.8, side * 4.9]], [2.95, 2.95], 16, 3), coat);
    ball(body, 0.42, horn, [6.6, 29, side * 8.6]);
    ball(body, 2.05, skin, [9.2, 28.2, side * 2.8], [1.05, 0.75, 1.1]);
    for (let i = 0; i < 4; i++) {
      const low = 29 - i * 0.9;
      add(body, strand([[9.8, low, side * 2.6], [10.9 - i * 0.12, low - 0.2, side * 0.9], [10.7 - i * 0.12, low - 0.3, side * -1.2]], [0.62, 0.6, 0.44], 8, 8), skin);
    }
    add(body, strand([[8.8, 29.4, side * 2.6], [10, 30, side * 1.2], [10.6, 29.8, side * -0.1]], [0.7, 0.66, 0.5], 8, 8), skin);
  }

  const head = group(root, [0.4, 59, 0]);
  // A face with cheeks, a chin and hollows for the eyes.
  const face = new THREE.SphereGeometry(8, 36, 28);
  const spots = face.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i) / 8, spots.getY(i) / 8, spots.getZ(i) / 8];
    const front = Math.max(0, x);
    const jaw = y < 0 ? 1 - 0.2 * y * y : 1;
    const cheek = 0.05 * Math.exp(-(((y + 0.28) / 0.25) ** 2) - ((Math.abs(z) - 0.5) / 0.25) ** 2) * front;
    const chin = 0.07 * Math.exp(-(((y + 0.86) / 0.2) ** 2) - (z / 0.26) ** 2) * front;
    const hollow = 0.055 * Math.exp(-(((y - 0.1) / 0.16) ** 2) - ((Math.abs(z) - 0.38) / 0.17) ** 2) * front;
    const brow = 0.03 * Math.exp(-(((y - 0.38) / 0.12) ** 2)) * front;
    const out = 1 + cheek + chin - hollow + brow;
    spots.setXYZ(i, x * 7.7 * out, y * 8.7 * (1 + chin * 0.4), z * 7.5 * jaw * out);
  }
  face.computeVertexNormals();
  add(head, face, skin);
  for (const side of [-1, 1]) {
    ball(head, 1.8, skin, [-0.4, -0.5, side * 7.4], [0.72, 1.25, 0.5], [0, side * 0.35, 0]);
    add(head, new THREE.TorusGeometry(1.35, 0.32, 8, 18, Math.PI * 1.5), skin, { at: [-0.4, -0.1, side * 8.1], scale: [0.75, 1.2, 1], turn: [0, 0, -0.6] });
    ball(head, 0.7, lid, [0, -0.5, side * 8], [0.8, 1.2, 0.3]);
    // Eyebrows, and lids that show when they blink.
    add(head, strand([[7.5, 3.1, side * 1.3], [7.3, 3.8, side * 2.9], [6.4, 3.3, side * 4.6]], [0.3, 0.42, 0.14], 8, 12), hair);
    ball(head, 1.72, lid, [6.62, 0.6, side * 2.95], [0.52, 0.95, 1.08]);
    add(head, strand([[7.2, 0.9, side * 1.2], [7.65, 2.05, side * 2.8], [6.9, 1.1, side * 4.8]], [0.14, 0.26, 0.12], 6, 12), dark);
  }
  // A nose with a ridge, and lips.
  add(head, strand([[7.35, 2, 0], [8.1, 0, 0], [8.8, -1.7, 0], [7.9, -2.5, 0]], [0.62, 0.85, 1.2, 0.5], 12, 14), skin);
  for (const side of [-1, 1]) ball(head, 0.74, skin, [7.9, -1.9, side * 0.95], [1, 0.85, 0.9]);
  const lips = paints.plain("#a8504e", { of: "skin", rough: 0.8 });
  const mouth = cut === "beard" ? 8.1 : 7.3;
  add(head, strand([[mouth - 0.5, -4.3, -1.9], [mouth + 0.12, -4.15, -0.7], [mouth + 0.02, -4.25, 0], [mouth + 0.12, -4.15, 0.7], [mouth - 0.5, -4.3, 1.9]], [0.12, 0.42, 0.34, 0.42, 0.12], 8, 18), lips);
  add(head, strand([[mouth - 0.5, -4.4, -1.8], [mouth + 0.12, -4.95, 0], [mouth - 0.5, -4.4, 1.8]], [0.12, 0.5, 0.12], 8, 14), lips);

  // Hair: a cap over the head, and then what makes each cut different.
  const cap = (r: number, down: number, tilt: number, at: Vec) =>
    add(head, new THREE.SphereGeometry(r, 34, 20, 0, FULL, 0, Math.PI * down), hair, { at, turn: [0, 0, tilt] });
  const lock = (points: Vec[], radii: number[]) => add(head, strand(points, radii, 10, 20), hair);
  cap(8.9, 0.52, 0.4, [-0.8, 0.9, 0]);
  ball(head, 8.3, hair, [-1.9, 0.3, 0], [0.88, 1.04, 0.99]);
  if (cut !== "curly") {
    // Locks from the parting to both sides.
    for (let i = 0; i < 6; i++) {
      const back = i * 2.1;
      lock([[4.6 - back, 8.9 - Math.max(0, i - 3) * 0.6, 1.6], [5.6 - back, 8, 4.8], [4.4 - back, 4.8, 7.7], [2.8 - back * 0.86, 1.6 + i * 0.2, 8.5]], [0.7, 1.35, 1.25, 0.3]);
      lock([[4.6 - back, 8.9 - Math.max(0, i - 3) * 0.6, 1.4], [5.9 - back, 8.4, -2.4], [4.8 - back, 5.6, -6.9], [2.8 - back * 0.86, 1.8 + i * 0.2, -8.5]], [0.7, 1.45, 1.35, 0.3]);
    }
  }
  if (cut === "long") {
    add(head, new THREE.CapsuleGeometry(6.2, 13, 8, 24), hair, { at: [-4.4, -8.6, 0], scale: [0.62, 1, 1.28] });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const back = i * 1.5;
        lock([[1.4 - back, 3, side * 8], [0.8 - back, -4, side * (8.6 - i * 0.2)], [-0.8 - back * 0.9, -11, side * (8 - i * 0.7)], [0 - back, -17 - (i % 3), side * (7.4 - i)]], [1.2, 1.7, 1.5, 0.2]);
      }
    }
  } else if (cut === "bob") {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const back = i * 1.5;
        lock([[1.8 - back, 3, side * 8], [1.6 - back, -2, side * 8.8], [1 - back * 0.94, -6.6, side * (7.6 - i * 0.5)]], [1.3, 2, 0.5]);
      }
    }
    add(head, new THREE.CapsuleGeometry(6, 4, 8, 24), hair, { at: [-3.4, -3.6, 0], scale: [0.72, 1, 1.4] });
    // A fringe.
    for (let i = 0; i < 9; i++) {
      const z = (i - 4) * 1.5;
      lock([[3.4, 9, z * 0.6], [7.4, 7, z * 0.9], [7.9 - Math.abs(z) * 0.16, 4, z * 1.08]], [0.7, 1.15, 0.3]);
    }
  } else if (cut === "bun") {
    ball(head, 4, hair, [-3.6, 10, 0]);
    add(head, new THREE.TorusGeometry(3.1, 1.2, 8, 24).rotateX(Math.PI / 2), hair, { at: [-3.4, 8.4, 0] });
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * FULL;
      lock([[-3.6 + Math.cos(turn) * 3, 8, Math.sin(turn) * 3], [-3.6 + Math.cos(turn + 0.9) * 4.3, 10.4, Math.sin(turn + 0.9) * 4.3], [-3.6 + Math.cos(turn + 1.9) * 1.4, 13.6, Math.sin(turn + 1.9) * 1.4]], [0.5, 1, 0.4]);
    }
  } else if (cut === "curly") {
    for (let i = 0; i < 74; i++) {
      const up = 1 - (i / 73) * 1.3;
      const turn = i * 2.4;
      const flat = Math.sqrt(Math.max(0, 1 - up * up)) * 9;
      const x = Math.cos(turn) * flat;
      // Leave the face free.
      if (x > 3 && up < 0.62) continue;
      const at: Vec = [x - 1, up * 9.4 + 0.6, Math.sin(turn) * flat];
      if (i % 2) ball(head, 1.9, hair, at);
      else add(head, new THREE.TorusGeometry(1.5, 0.8, 7, 14), hair, { at, turn: [i, i * 1.7, 0] });
    }
  } else if (cut === "beard") {
    add(head, new THREE.SphereGeometry(8.3, 30, 16, 0, FULL, Math.PI * 0.58, Math.PI * 0.42), hair, { at: [0.5, -0.2, 0], scale: [1.02, 1.16, 0.97] });
    for (let i = 0; i < 13; i++) {
      const turn = ((i - 6) / 6) * 1.35;
      const [x, z] = [Math.cos(turn) * 7.8 + 0.4, Math.sin(turn) * 7.4];
      lock([[x, -2.8 - Math.cos(turn) * 2.4, z], [x * 1.02, -6.2, z * 0.92], [x * 0.72, -9.6, z * 0.6]], [0.5, 1.1, 0.4]);
    }
    for (const side of [-1, 1]) lock([[8.6, -3, side * 0.2], [8.5, -3.2, side * 1.6], [7.3, -4.4, side * 3.4]], [0.6, 0.7, 0.2]);
  }

  if (wears === "glasses") {
    const frame = paints.plain("#3a2520", { of: "plain", rough: 0.3 });
    for (const side of [-1, 1]) {
      add(head, new THREE.TorusGeometry(2.3, 0.3, 10, 32), frame, { at: [8.3, 0.5, side * 3], turn: [0, Math.PI / 2, 0] });
      add(head, strand([[8, 1.2, side * 5.2], [4, 1.3, side * 7.6], [0.2, 1, side * 8.2], [-1.4, -0.6, side * 8.1]], [0.26, 0.26, 0.26], 8, 16), frame);
      ball(head, 0.4, frame, [8.1, -0.6, side * 0.9]);
    }
    add(head, strand([[8.4, 0.9, -0.8], [8.8, 1.3, 0], [8.4, 0.9, 0.8]], [0.26, 0.26, 0.26], 8, 8), frame);
  } else if (wears === "a hat") {
    const felt = paints.plain("#3b4a5e", { of: "rug", span: 60 });
    const hat = group(head, [-0.5, 5.4, 0]);
    hat.rotation.z = 0.09;
    // The brim turns up at the back, and the top has a dent.
    for (const side of [1, -1]) {
      add(hat, sheet((u, v) => {
        const turn = side * u * -FULL;
        const r = 8.4 + v * 5;
        const back = Math.max(0, -Math.cos(turn));
        return [Math.cos(turn) * r, side * 0.22 + v * v * (back * 1.7 - 0.5 * Math.max(0, Math.cos(turn))), Math.sin(turn) * r];
      }, 40, 5), felt);
    }
    add(hat, new THREE.TorusGeometry(13.3, 0.4, 8, 44).rotateX(Math.PI / 2), felt, { at: [-0.1, 0.35, 0] });
    add(hat, sheet((u, v) => {
      const turn = -u * FULL;
      const side = Math.min(1, v * 1.5);
      const top = Math.max(0, (v - 0.667) * 3);
      const r = (8.7 - side * 1.4) * (1 - top ** 1.6);
      const dent = Math.exp(-((Math.sin(turn) * r) ** 2) / 5) * 1.9 * top ** 0.5;
      return [Math.cos(turn) * r, side * 8.6 + Math.sin(Math.min(1, top * 2) * Math.PI) * 0.4 - dent, Math.sin(turn) * r];
    }, 36, 16), felt);
    add(hat, new THREE.CylinderGeometry(8.5, 8.85, 2.1, 36, 1, true), paints.plain("#f2c15f", { of: "cloth", span: 10 }), { at: [0, 1.4, 0] });
  } else if (wears === "a scarf") {
    const wool = paints.plain("#f2c15f", { of: "knit", span: 13 });
    for (const [y, r, thick] of [[47.8, 5.3, 1.9], [49.8, 4.7, 1.7]]) {
      add(body, new THREE.TorusGeometry(r, thick, 12, 32), wool, { at: [0.6, y, 0], turn: [Math.PI / 2, -0.16, 0], scale: [1, 1.1, 1] });
    }
    add(body, strand([[6, 47.6, 2.6], [8.4, 45, 3], [8.6, 39, 3.3], [8.9, 32.6, 3.7]], [1.2, 1.7, 1.9, 1.9], 10, 16), wool, { scale: [1, 1, 1] });
    for (let i = 0; i < 6; i++) limb(body, [8.9 + Math.cos(i) * 1.1, 32.6, 3.7 + Math.sin(i) * 1.3], [9 + Math.cos(i) * 1.4, 29.8, 3.8 + Math.sin(i) * 1.7], 0.24, wool);
  }

  const eyes = group(head, [7.1, 0.6, 0]);
  const white = paints.plain("#fffaf4", { of: "plain", rough: 0.3 });
  const iris = paints.plain(shade === "brown" ? "#6b7f4a" : "#6a4128", { of: "plain", rough: 0.3 });
  for (const side of [-1, 1]) {
    ball(eyes, 1.7, white, [-0.32, 0, side * 2.95], [0.6, 0.9, 1.02]);
    ball(eyes, 1.12, iris, [0.36, 0, side * 2.82], [0.42, 1, 0.94]);
    ball(eyes, 0.68, dark, [0.62, 0, side * 2.8], [0.42, 1, 0.94]);
    ball(eyes, 0.24, white, [0.86, 0.42, side * 2.8 + 0.34], [0.5, 1, 1]);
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
