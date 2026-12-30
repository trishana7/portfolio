import * as THREE from "three";

import { readPalette } from "@/lib/theme";

type Colored = THREE.Material & { color: THREE.Color };

/** Keeps everything made with a theme colour, such as clay("--wood"), in that colour. */
export function createPainter(scene: THREE.Scene) {
  const goals = new Map<Colored, THREE.Color>();
  let left = 0;

  /** Looks the colours up again. They change over the next second. */
  function mix() {
    const color = readPalette();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const { paint } = object.material.userData;
      if (paint) goals.set(object.material, new THREE.Color(color(paint)));
    });
    left = 1;
  }

  /** Without a time step, the new colours are there at once. */
  function update(dt: number) {
    if (left <= 0) return;
    left = dt ? left - dt : 0;
    const amount = left > 0 ? 1 - Math.exp(-7 * dt) : 1;
    for (const [material, goal] of goals) material.color.lerp(goal, amount);
  }

  mix();
  update(0);
  return { mix, update };
}
