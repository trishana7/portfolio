import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A colour, or how to find it among the colours of a game. */
type Pick<C> = string | ((colors: C) => string);

/**
 * How much of each of the three lights reaches a spot. For places where the light never
 * changes, this is worked out once, and drawing them is then very little work.
 */
export type Shine = (at: THREE.Vector3, facing: THREE.Vector3) => number[];

type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;

function sharesOf(geometry: THREE.BufferGeometry, shine: Shine) {
  const { position, normal } = geometry.attributes;
  const shares = new Float32Array(position.count * 3);
  const at = new THREE.Vector3();
  const facing = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    shares.set(shine(at.fromBufferAttribute(position, i), facing.fromBufferAttribute(normal, i)), i * 3);
  }
  return new THREE.BufferAttribute(shares, 3);
}

/** Materials that change colour together when the visitor picks another theme. */
export function createPaints<C>() {
  const used: { material: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial; pick: Pick<C> }[] = [];
  const known = new Map<string, THREE.MeshLambertMaterial>();
  const painted = new THREE.MeshLambertMaterial({ vertexColors: true });
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const joined: {
    colors: THREE.BufferAttribute;
    parts: { material: THREE.MeshLambertMaterial; count: number }[];
    /** Three for every corner, if it has a shine. */
    shares?: ArrayLike<number>;
  }[] = [];

  function keep<M extends THREE.MeshLambertMaterial | THREE.MeshBasicMaterial>(material: M, pick: Pick<C>) {
    used.push({ material, pick });
    return material;
  }

  /**
   * Turns all plain parts into one shape that carries its own colours, which is
   * far less work to draw. What moves on its own stays apart, joined inside.
   */
  function join(root: THREE.Object3D, moving: THREE.Object3D[] = [], shine?: Shine) {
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
        const copy = geometry.clone();
        copy.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, matrixWorld));
        copy.deleteAttribute("uv");
        // Before the corners are copied for every triangle, so that each is only worked out once.
        if (shine) copy.setAttribute("share", sharesOf(copy, shine));
        const flat = copy.index ? copy.toNonIndexed() : copy;
        parts.push({ material, count: flat.attributes.position.count });
        return flat;
      }),
    );
    const colors = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
    geometry.setAttribute("color", colors);
    joined.push({ colors, parts, shares: geometry.attributes.share?.array });
    geometry.deleteAttribute("share");
    for (const solid of solids) solid.removeFromParent();
    const mesh = new THREE.Mesh(geometry, shine ? lit : painted);
    mesh.castShadow = mesh.receiveShadow = !shine;
    root.add(mesh);
  }

  return {
    join,
    /** Matt, and shaded by the light. */
    matt(pick: Pick<C>, options: THREE.MeshLambertMaterialParameters = {}) {
      return keep(new THREE.MeshLambertMaterial(options), pick);
    },
    /** One matt material for each plain colour, however often it is asked for. */
    plain(color: string) {
      const material = known.get(color) ?? new THREE.MeshLambertMaterial({ color });
      known.set(color, material);
      return material;
    },
    /** As bright in the dark as in the light. */
    glow(pick: Pick<C>, options: THREE.MeshBasicMaterialParameters = {}) {
      return keep(new THREE.MeshBasicMaterial(options), pick);
    },
    /** The lights are only for what was joined with a shine. */
    use(colors: C, lights: THREE.Color[] = []) {
      for (const { material, pick } of used) {
        material.color.set(typeof pick === "string" ? pick : pick(colors));
      }
      const [everywhere, lamp, moon] = lights;
      for (const { colors: attribute, parts, shares } of joined) {
        let i = 0;
        for (const { material, count } of parts) {
          const { r, g, b } = material.color;
          for (const end = i + count; i < end; i++) {
            if (!shares) {
              attribute.setXYZ(i, r, g, b);
              continue;
            }
            const [one, two, three] = [shares[i * 3], shares[i * 3 + 1], shares[i * 3 + 2]];
            attribute.setXYZ(
              i,
              r * (everywhere.r * one + lamp.r * two + moon.r * three),
              g * (everywhere.g * one + lamp.g * two + moon.g * three),
              b * (everywhere.b * one + lamp.b * two + moon.b * three),
            );
          }
        }
        attribute.needsUpdate = true;
      }
    },
  };
}

export type Paints<C> = ReturnType<typeof createPaints<C>>;
