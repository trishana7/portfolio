import * as THREE from "three";

import { rest } from "./rest";
import { add, ball, clay, ease, fuseInSteps, group, lock, sheet, softDisc, strand, type Vec } from "./shapes";

// Change these to make her look like someone else. Her clothes and glasses
// change with the theme, so their colours are in globals.css.
const look = {
  skin: "#f0bf9d",
  blush: "#e8675f",
  hair: "#4a2b2c",
  eyes: "#2b1a22",
  lips: "#b04a52",
};

const UP = new THREE.Vector3(0, 1, 0);
const UPPER_ARM = 0.62;
const FOREARM = 0.6;

/** Puts whole stitches on a shape, so that the knitting runs on all the way around it. */
function knitted(geometry: THREE.BufferGeometry, columns: number, rows: number) {
  const { uv } = geometry.attributes;
  // One sheet of the surface has 14 columns and 18 rows.
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * columns) / 14, (uv.getY(i) * rows) / 18);
  geometry.userData.wrapped = true;
  return geometry;
}

/** The edge of a sweater, knitted in ribs. */
function ribbed(radius: number, high: number, ribs: number) {
  const edge = sheet((u, v) => {
    const turn = -u * Math.PI * 2;
    const round = Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.4;
    const r = radius - 0.016 + round * 0.02 + Math.cos(turn * ribs) * 0.0042 * round;
    return [Math.cos(turn) * r, v * high, Math.sin(turn) * r];
  }, ribs * 3, 7);
  return knitted(edge, ribs, 3);
}

function createArm(body: THREE.Group, side: 1 | -1, sweater: THREE.Material, cuff: THREE.Material, skin: THREE.Material) {
  const shoulder = new THREE.Vector3(side * 0.53, 0.8, 0.02);
  /**
   * A sleeve with soft folds that get closer near the elbow. It starts with a round
   * end, which closes the shoulder and the elbow however the arm bends.
   */
  const sleeve = (from: number, to: number, long: number, elbowAt: number) => {
    const cap = from / long;
    const shape = sheet((u, v) => {
      const turn = -u * Math.PI * 2;
      // A third of the rows are in the round end.
      const at = v < 0.3 ? -cap * Math.cos((v / 0.3) * Math.PI * 0.5) : (v - 0.3) / 0.7;
      const near = Math.exp(-(((at - elbowAt) / 0.3) ** 2));
      const fold = Math.sin(at * 46 + Math.sin(turn + 1) * 1.6) * 0.0075 * near + Math.sin(turn * 3 + at * 9) * 0.004;
      const r = (THREE.MathUtils.lerp(from, to, Math.max(0, at)) + fold) * Math.sqrt(Math.max(0, 1 - (Math.min(0, at) / cap) ** 2));
      return [Math.cos(turn) * r, at, Math.sin(turn) * r];
    }, 26, 34);
    return knitted(shape, 12, 11);
  };
  const upper = add(body, sleeve(0.212, 0.168, UPPER_ARM, 1), sweater);
  const lower = add(body, sleeve(0.17, 0.135, FOREARM, 0), sweater);

  // The hand points along +y, in line with the forearm.
  const hand = group(body);
  add(hand, ribbed(0.143, 0.12, 26), cuff, { at: [0, -0.08, 0] });
  add(hand, ball(0.125), skin, { at: [0, 0.13, 0], scale: [1, 1.05, 0.62] });
  // Fingers with knuckles that are a little thicker.
  const finger = lock([[0, -0.09, 0], [0, -0.03, 0.002], [0, 0.03, 0.002], [0, 0.092, 0]], [0.036, 0.037, 0.034, 0.036, 0.031], 10, 10);
  [-0.085, -0.03, 0.028, 0.082].forEach((x, i) =>
    add(hand, finger, skin, { at: [x, 0.28 - Math.abs(i - 1.4) * 0.018, 0], turn: [0, 0, -x * 2.2] }),
  );
  add(hand, finger, skin, { at: [-side * 0.13, 0.16, 0.02], turn: [0, 0, side * 0.75] });

  const bend = new THREE.Vector3();
  const reach = new THREE.Vector3();
  const joint = new THREE.Vector3();

  /** Bends the elbow so that the hand lands on the target. */
  function moveTo(target: THREE.Vector3, elbowTowards: THREE.Vector3, spin = 0) {
    reach.subVectors(target, shoulder);
    const length = Math.min(reach.length(), UPPER_ARM + FOREARM - 0.01);
    reach.normalize();
    const along = (UPPER_ARM ** 2 - FOREARM ** 2 + length ** 2) / (2 * length);
    const out = Math.sqrt(Math.max(0, UPPER_ARM ** 2 - along ** 2));
    bend.copy(elbowTowards).addScaledVector(reach, -elbowTowards.dot(reach)).normalize();
    joint.copy(shoulder).addScaledVector(reach, along).addScaledVector(bend, out);

    upper.position.copy(shoulder);
    upper.quaternion.setFromUnitVectors(UP, bend.subVectors(joint, shoulder).normalize());
    upper.scale.y = UPPER_ARM;
    lower.position.copy(joint);
    lower.quaternion.setFromUnitVectors(UP, bend.subVectors(target, joint).normalize());
    lower.scale.y = FOREARM;
    hand.position.copy(target);
    hand.quaternion.copy(lower.quaternion);
    hand.rotateY(spin);
  }

  return { moveTo, moving: [upper, lower, hand] };
}

async function createHead(parent: THREE.Object3D, skin: THREE.Material) {
  // Turns at the top of the neck. Everything below is measured from the
  // middle of the face.
  const pivot = group(parent, [0, 1.16, 0]);
  const head = group(pivot, [0, 0.6, 0.03]);
  const hair = clay(look.hair, { of: "hair", rough: 1, span: 24 });
  const dark = clay(look.eyes, { of: "plain", rough: 0.3 });

  // A round face, a little fuller at the cheeks than at the forehead.
  const face = ball(0.62, 56);
  const position = face.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) / 0.62;
    const full = 1 + 0.07 * Math.exp(-(((y + 0.32) / 0.42) ** 2));
    position.setX(i, position.getX(i) * full);
    position.setZ(i, position.getZ(i) * (1 + (full - 1) * 0.5));
  }
  face.computeVertexNormals();
  add(head, face, skin, { scale: [1.07, 0.97, 0.95] });

  // Hair to the shoulders, with a side parting.
  add(head, ball(0.69, 48), hair, { at: [0, 0.075, -0.17], scale: [1.05, 0.99, 1] });
  add(head, ball(0.7, 32), hair, { at: [0, -0.3, -0.27], scale: [1.08, 0.92, 0.6] });
  for (const side of [-1, 1]) {
    add(
      head,
      lock(
        [[side * 0.36, 0.5, 0.12], [side * 0.66, 0.18, 0.1], [side * 0.77, -0.28, 0.05], [side * 0.74, -0.68, 0.1], [side * 0.56, -0.9, 0.2]],
        [0.05, 0.125, 0.155, 0.15, 0.03],
        18,
        32,
      ),
      hair,
    );
    // A thinner lock in front gives the ends some movement.
    add(
      head,
      lock(
        [[side * 0.6, 0.14, 0.24], [side * 0.73, -0.2, 0.2], [side * 0.72, -0.56, 0.24], [side * 0.79, -0.82, 0.26]],
        [0.03, 0.075, 0.08, 0.018],
        14,
        26,
      ),
      hair,
    );
  }
  const fringe: [Vec[], number[]][] = [
    [[[0.2, 0.62, 0.26], [-0.12, 0.53, 0.49], [-0.42, 0.3, 0.5], [-0.62, -0.02, 0.33]], [0.05, 0.15, 0.14, 0.03]],
    [[[0.2, 0.62, 0.3], [0.02, 0.5, 0.54], [-0.2, 0.38, 0.57], [-0.42, 0.2, 0.5]], [0.05, 0.12, 0.1, 0.02]],
    [[[0.18, 0.63, 0.28], [0.36, 0.47, 0.46], [0.55, 0.2, 0.42], [0.64, -0.06, 0.3]], [0.05, 0.13, 0.12, 0.03]],
  ];
  for (const [points, radii] of fringe) add(head, lock(points, radii, 18, 28), hair);
  await rest();
  // Thin locks over the head, from the parting down to both sides.
  const onHair = (x: number, y: number, z: number, out = 0.992): Vec => {
    const long = Math.hypot(x, y, z);
    return [(x / long) * 0.69 * 1.05 * out, 0.075 + (y / long) * 0.69 * 0.99 * out, -0.17 + (z / long) * 0.69 * out];
  };
  for (let i = 0; i < 9; i++) {
    const back = i * 0.17;
    for (const side of [-1, 1]) {
      const top = side < 0 ? 0.26 : 0.32;
      add(
        head,
        lock(
          [onHair(top, 0.95, 0.42 - back), onHair(side * 0.42 + 0.1, 0.8, 0.5 - back), onHair(side * 0.85, 0.36, 0.42 - back), onHair(side * 0.98, -0.12, 0.3 - back)],
          [0.012, 0.05 + (i % 3) * 0.009, 0.055, 0.02],
          8,
          18,
        ),
        hair,
      );
    }
  }
  // A hair slide.
  add(head, new THREE.CapsuleGeometry(0.028, 0.17, 6, 12), clay("#f3c987", "metal"), {
    at: [0.555, 0.31, 0.47],
    turn: [0.25, 0.5, 0.62],
  });

  await rest();
  const eyes = [-1, 1].map((side) => {
    const eye = group(head, [side * 0.225, -0.04, 0.535]);
    add(eye, ball(0.088), dark, { scale: [0.84, 1.12, 0.5], shadow: false });
    const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    add(eye, ball(0.024, 16), shine, { at: [0.026, 0.038, 0.042], shadow: false });
    add(eye, ball(0.012, 12), shine, { at: [-0.024, -0.036, 0.044], shadow: false });
    return eye;
  });
  const lids = [-1, 1].map((side) => {
    const lash = lock(
      [[-side * 0.085, 0.045, 0.02], [side * 0.005, 0.105, 0.03], [side * 0.09, 0.055, 0.005], [side * 0.13, 0.082, -0.02]],
      [0.006, 0.016, 0.014, 0.004],
      8,
      20,
    );
    const lid = group(head, [side * 0.225, -0.04, 0.555]);
    add(lid, lash, dark, { shadow: false });
    return lid;
  });
  for (const side of [-1, 1]) {
    add(
      head,
      lock([[side * 0.13, 0.222, 0.572], [side * 0.245, 0.252, 0.545], [side * 0.365, 0.2, 0.488]], [0.01, 0.016, 0.005], 8, 16),
      hair,
      { shadow: false },
    );
    add(head, new THREE.CircleGeometry(0.17, 28), softDisc(look.blush, 0.5), {
      at: [side * 0.395, -0.235, 0.535],
      scale: [1, 0.7, 1],
      turn: [0.3, side * 0.62, 0],
      shadow: false,
    });
  }
  add(head, ball(0.045, 24), skin, { at: [0, -0.15, 0.595], scale: [1.05, 0.85, 0.8] });
  add(
    head,
    lock(
      [[-0.125, -0.262, 0.553], [-0.07, -0.303, 0.56], [0, -0.318, 0.562], [0.07, -0.303, 0.56], [0.125, -0.262, 0.553]],
      [0.008, 0.015, 0.018, 0.015, 0.008],
      10,
      24,
    ),
    clay(look.lips, { of: "skin", rough: 0.7 }),
    { shadow: false },
  );

  // Round glasses.
  const frame = clay("--glasses", { of: "plain", rough: 0.35 });
  const glass = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.09, depthWrite: false });
  const glare = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false });
  for (const side of [-1, 1]) {
    const lens = group(head, [side * 0.237, -0.04, 0.655]);
    lens.rotation.y = side * 0.14;
    add(lens, new THREE.TorusGeometry(0.188, 0.02, 10, 56), frame, { shadow: false });
    add(lens, new THREE.CircleGeometry(0.18, 40), glass, { shadow: false });
    add(lens, new THREE.CapsuleGeometry(0.007, 0.06, 4, 8), glare, { at: [-0.105, 0.09, 0.004], turn: [0, 0, -0.75], shadow: false });
    add(head, strand([[side * 0.42, 0.0, 0.62], [side * 0.575, 0.02, 0.36], [side * 0.6, 0.02, 0.05]], [0.017, 0.017, 0.017], 8, 14), frame, { shadow: false });
  }
  add(head, strand([[-0.055, -0.015, 0.68], [0, 0.012, 0.692], [0.055, -0.015, 0.68]], [0.016, 0.016, 0.016], 8, 12), frame, { shadow: false });

  return { pivot, eyes, lids };
}

export type GirlPose = "type" | "rest";

/** She sits behind the desk. Her origin is on the desk top, facing +z. */
export async function createGirl(pose: GirlPose) {
  const root = new THREE.Group();
  const skin = clay(look.skin, "skin");
  const sweater = clay("--knit", { of: "knit", span: 19 });
  const cuff = clay("--knit-trim", { of: "knit", span: 11 });

  const body = group(root);
  const outline = [[0.02, 1.08], [0.2, 1.06], [0.38, 0.99], [0.55, 0.83], [0.62, 0.55], [0.63, 0.1], [0.62, -0.7]];
  const curve = new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  // The sweater has soft folds, and a seam at each shoulder.
  // The place where it closes is at her back.
  const cloth = knitted(new THREE.LatheGeometry(curve.getPoints(36).reverse(), 60, Math.PI), 38, 22);
  const place = cloth.attributes.position;
  for (let i = 0; i < place.count; i++) {
    const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)];
    const turn = Math.atan2(z, x);
    const low = THREE.MathUtils.smoothstep(0.75 - y, 0, 0.5);
    const out = 1 + (Math.sin(turn * 5 + y * 7) * 0.012 + Math.sin(y * 17 + Math.cos(turn * 2) * 2) * 0.009) * low;
    place.setXYZ(i, x * out, y, z * out);
  }
  cloth.computeVertexNormals();
  add(body, cloth, sweater, { scale: [1, 1, 0.7] });
  for (const side of [-1, 1]) {
    add(body, strand([[side * 0.33, 0.99, 0.12], [side * 0.45, 0.9, 0.2], [side * 0.5, 0.74, 0.24], [side * 0.47, 0.55, 0.3]], [0.004, 0.011, 0.011, 0.004], 8, 20), sweater);
  }
  add(body, new THREE.CylinderGeometry(0.17, 0.19, 0.4, 28), skin, { at: [0, 1.13, 0] });
  // A collar in ribs.
  const collar = sheet((u, v) => {
    const [turn, around] = [u * Math.PI * 2, v * Math.PI * 2];
    const thick = 0.062 + Math.cos(turn * 40) * 0.0042;
    const r = 0.205 + Math.cos(around) * thick;
    return [Math.cos(turn) * r, Math.sin(turn) * r, Math.sin(around) * thick];
  }, 160, 9);
  add(body, knitted(collar, 40, 8), cuff, { at: [0, 1.05, 0.01], turn: [Math.PI / 2 - 0.12, 0, 0] });

  await rest();
  const { pivot, eyes, lids } = await createHead(body, skin);
  const left = createArm(body, -1, sweater, cuff, skin);
  await rest();
  const right = createArm(body, 1, sweater, cuff, skin);
  await rest();
  await fuseInSteps(root, { moving: [body, pivot, ...eyes, ...lids, ...left.moving, ...right.moving] });

  const typing = pose === "type";
  const leftHand = new THREE.Vector3(typing ? -0.2 : -0.34, typing ? 0.18 : 0.08, typing ? 0.72 : 0.7);
  const rightHand = leftHand.clone().setX(-leftHand.x);
  const target = new THREE.Vector3();
  const elbowLeft = new THREE.Vector3(-0.9, -0.7, -0.25).normalize();
  const elbowRight = new THREE.Vector3(0.9, -0.7, -0.25).normalize();

  let raised = 0;
  let waveUntil = 0;
  let nextBlink = 1.6;
  let glanceUntil = 0;

  return {
    root,
    wave(time: number) {
      waveUntil = time + 2.8;
    },
    /** lookX and lookY run from -1 to 1, or are null when nobody is pointing. */
    update(time: number, dt: number, lookAt: { x: number; y: number } | null) {
      const waving = time < waveUntil;
      raised = ease(raised, waving ? 1 : 0, 7, dt);

      // Breathing.
      body.position.y = Math.sin(time * 1.6) * 0.012;
      body.rotation.z = Math.sin(time * 0.7) * 0.008;

      // She reads the screen, and looks up now and then.
      if (time > glanceUntil + 5.5) glanceUntil = time + 2.4;
      const reading = pose === "type" && !lookAt && !waving && time > glanceUntil;
      const turn = waving ? 0.06 : lookAt ? lookAt.x * 0.42 : Math.sin(time * 0.5) * 0.07;
      const nod = waving ? -0.02 : lookAt ? lookAt.y * 0.2 : reading ? 0.17 : 0;
      pivot.rotation.y = ease(pivot.rotation.y, turn, 5, dt);
      pivot.rotation.x = ease(pivot.rotation.x, nod, 5, dt);
      pivot.rotation.z = ease(pivot.rotation.z, waving ? -0.1 : Math.sin(time * 0.6) * 0.025, 4, dt);

      if (time > nextBlink + 0.16) nextBlink = time + 1.8 + Math.random() * 3.2;
      const closed = time > nextBlink ? Math.sin(((time - nextBlink) / 0.16) * Math.PI) : 0;
      for (const eye of eyes) eye.scale.y = 1 - Math.min(1, Math.max(0, closed)) * 0.9;
      for (const lid of lids) lid.position.y = -0.04 - Math.max(0, closed) * 0.075;

      // Typing comes in bursts.
      const busy = pose === "type" && Math.sin(time * 0.9) > -0.45 ? 1 : 0;
      const tap = (offset: number) => Math.max(0, Math.sin(time * 13 + offset)) * 0.035 * busy;
      target.copy(leftHand);
      target.y += tap(0);
      target.x += Math.sin(time * 2.3) * 0.02 * busy;
      left.moveTo(target, elbowLeft);

      const wag = Math.sin(time * 9) * raised;
      target.copy(rightHand);
      target.y += tap(2.1) * (1 - raised);
      target.x = THREE.MathUtils.lerp(target.x, 0.98 + wag * 0.11, raised);
      target.y = THREE.MathUtils.lerp(target.y, 1.3, raised);
      target.z = THREE.MathUtils.lerp(target.z, 0.42, raised);
      right.moveTo(target, elbowRight, raised * 0.2);
    },
  };
}
