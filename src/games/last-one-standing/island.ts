// Everything on the island that never moves, in 3D. On the map x goes right and
// y goes down; here the same y is z, and up is y.
import * as THREE from "three";

import { seededRandom } from "@/lib/random";
import { ridgePath } from "@/lib/landscape";
import type { Shared } from "@/three/dress";
import { IN_MIRROR, type Mirror } from "@/three/mirror";
import { rest } from "@/three/rest";
import { add, fuse, strand, turned, type Vec } from "@/three/shapes";
import type { Surfaces } from "@/three/surfaces";

import { MOON } from "../canvas";
import { type Paints, smallParts } from "../paints";
import { createBuildings } from "./buildings";
import { createLand, createWater } from "./land";
import { temple } from "./map";
import { createPlants, type Sight } from "./plants";
import type { Scenery } from "./scenery";

/** For water that is far away, which only shows the sky. */
export const SKY_ONLY = 2;

type Parts = {
  surfaces: Surfaces;
  mirror: Mirror;
  /** From above, from below and from the sun. */
  light: Shared<THREE.Color[]>;
  sun: THREE.Vector3;
  /** Called for each part that is built, so that its shaders can be prepared while the next one is made. */
  ready: (part: THREE.Object3D) => void;
};

export async function createIsland(paints: Paints<Scenery>, { surfaces, mirror, light, sun, ready }: Parts) {
  const root = new THREE.Group();
  const buildings = await createBuildings(paints);
  const still = buildings.root;
  const homes = buildings.parts;
  root.add(still);
  const beam = paints.matt((p) => p.trunk, "wood");

  // Prayer flags from the top of the pagoda to the corners of the square.
  const middle: Vec = [temple.x + temple.w / 2, 0, temple.y + temple.h / 2];
  const cloths = ["#4f86b8", "#f4efe6", "#d9605a", "#5f9e6b", "#f2c15f"].map((color) =>
    paints.matt(color, "cloth", { side: THREE.DoubleSide }),
  );
  const flag = new THREE.PlaneGeometry(11, 14, 3, 5).translate(0, -8, 0);
  // They hang a little loose.
  const { position } = flag.attributes;
  for (let i = 0; i < position.count; i++) {
    const down = -position.getY(i) / 15;
    position.setZ(i, Math.sin(position.getX(i) * 0.5 + down * 3) * down * 1.7);
  }
  flag.computeVertexNormals();
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const from = new THREE.Vector3(middle[0], 345, middle[2]);
    const to = new THREE.Vector3(middle[0] + dx * 232, 96, middle[2] + dz * 236);
    add(still, turned([[6, 0], [6, 3], [4, 5], [3.4, 90], [4.4, 92], [4.4, 95], [2, 98], [0, 99]], 12), beam, { at: [to.x, 0, to.z] });
    const low = from.clone().lerp(to, 0.5).setY(172);
    const rope = new THREE.QuadraticBezierCurve3(from, low, to);
    add(still, strand([0, 0.25, 0.5, 0.75, 1].map((at) => rope.getPoint(at).toArray() as Vec), [0.7, 0.7], 5, 24), beam, { shadow: false });
    for (let i = 3; i < 25; i++) {
      const at = rope.getPoint(i / 25).toArray() as Vec;
      add(still, flag, cloths[i % 5], { at, turn: [0, Math.atan2(-dz, dx) + (i % 2 ? 0.2 : -0.2), 0], shadow: false });
    }
  }
  // The houses are joined already, each on its own.
  for (const home of homes) home.removeFromParent();
  paints.join(still);
  fuse(still);
  await rest();
  for (const home of homes) {
    still.add(home);
    fuse(home, { moving: smallParts(home) });
  }
  // Lit windows are as bright in the water.
  still.traverse((part) => {
    if (part instanceof THREE.Mesh && part.material instanceof THREE.MeshBasicMaterial) part.layers.enable(IN_MIRROR);
  });

  ready(still);
  await rest();
  const land = createLand(surfaces);
  const water = createWater({ surfaces, mirror, light, sun });
  root.add(land.root, water.mesh);
  ready(root);
  await rest();
  const plants = await createPlants(paints, light, sun);
  ready(plants.root);
  await rest();
  root.add(plants.root);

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
  for (const part of [sky, moon]) {
    part.layers.enable(IN_MIRROR);
    part.layers.enable(SKY_ONLY);
  }
  const random = seededRandom(91);

  function use(colors: Scenery) {
    land.use(colors);
    water.use(colors);
    plants.use();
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

  return {
    root,
    sky,
    use,
    thin: plants.thin,
    hideIn: plants.hideIn,
    /** Only draws what can be seen, and only gives the water what it can show. */
    update(time: number, sight: Sight, near: boolean) {
      water.update(time);
      plants.update(sight, near);
      buildings.update(sight);
    },
  };
}
