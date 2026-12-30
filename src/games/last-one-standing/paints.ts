import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Scenery } from "./scenery";

type Pick = string | ((colors: Scenery) => string);

type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;

/** Materials that change colour together when the visitor picks another theme. */
export function createPaints() {
  const used: { material: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial; pick: Pick }[] = [];
  const known = new Map<string, THREE.MeshLambertMaterial>();
  const painted = new THREE.MeshLambertMaterial({ vertexColors: true });
  const joined: { colors: THREE.BufferAttribute; parts: { material: THREE.MeshLambertMaterial; count: number }[] }[] = [];

  function keep<M extends THREE.MeshLambertMaterial | THREE.MeshBasicMaterial>(material: M, pick: Pick) {
    used.push({ material, pick });
    return material;
  }

  /**
   * Turns all plain parts into one shape that carries its own colours, which is
   * far less work to draw. What moves on its own stays apart, joined inside.
   */
  function join(root: THREE.Object3D, moving: THREE.Object3D[] = []) {
    root.updateWorldMatrix(true, true);
    const toRoot = root.matrixWorld.clone().invert();
    const solids: Solid[] = [];
    (function collect(parent: THREE.Object3D) {
      for (const child of parent.children) {
        if (moving.includes(child)) {
          join(child, moving);
          continue;
        }
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) {
          if (child.material.side === THREE.FrontSide && !child.material.vertexColors) solids.push(child as Solid);
        }
        collect(child);
      }
    })(root);
    if (solids.length === 0) return;

    const parts: (typeof joined)[number]["parts"] = [];
    const geometry = mergeGeometries(
      solids.map(({ geometry, material, matrixWorld }) => {
        const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
        copy.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, matrixWorld));
        copy.deleteAttribute("uv");
        parts.push({ material, count: copy.attributes.position.count });
        return copy;
      }),
    );
    const colors = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
    geometry.setAttribute("color", colors);
    joined.push({ colors, parts });
    for (const solid of solids) solid.removeFromParent();
    const mesh = new THREE.Mesh(geometry, painted);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  return {
    join,
    /** Matt, and shaded by the light. */
    matt(pick: Pick, options: THREE.MeshLambertMaterialParameters = {}) {
      return keep(new THREE.MeshLambertMaterial(options), pick);
    },
    /** One matt material for each plain colour, however often it is asked for. */
    plain(color: string) {
      const material = known.get(color) ?? new THREE.MeshLambertMaterial({ color });
      known.set(color, material);
      return material;
    },
    /** As bright in the dark as in the light. */
    glow(pick: Pick, options: THREE.MeshBasicMaterialParameters = {}) {
      return keep(new THREE.MeshBasicMaterial(options), pick);
    },
    use(colors: Scenery) {
      for (const { material, pick } of used) {
        material.color.set(typeof pick === "string" ? pick : pick(colors));
      }
      for (const { colors: attribute, parts } of joined) {
        let i = 0;
        for (const { material, count } of parts) {
          for (const end = i + count; i < end; i++) attribute.setXYZ(i, material.color.r, material.color.g, material.color.b);
        }
        attribute.needsUpdate = true;
      }
    },
  };
}

export type Paints = ReturnType<typeof createPaints>;
