import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { type Baked, dress, type Place, type Shared, write } from "@/three/dress";
import { IN_MIRROR } from "@/three/mirror";
import { type Made, read, unroll } from "@/three/surfaces";

/** A colour, or how to find it among the colours of a game. */
type Pick<C> = string | ((colors: C) => string);

/**
 * How much of each of the three lights reaches a spot. For places where the light never
 * changes, this is worked out once, and drawing them is then very little work.
 */
export type Shine = (at: THREE.Vector3, facing: THREE.Vector3) => number[];

type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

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

/** How large a part is in the world, from its middle. */
function sizeOf({ geometry, matrixWorld }: Solid) {
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  return (geometry.boundingSphere?.radius ?? 0) * matrixWorld.getMaxScaleOnAxis();
}

/** Too small to be seen from another room, and too small to be seen in a mirror. */
const [FINE, SMALL] = [2.4, 4];

function madeOf(material: THREE.Material): Made {
  return material.userData.made ?? "plain";
}

/** The light of a room, and how the room looks in it and in a mirror. */
type Inside = { shine: Shine; look: THREE.Material; echo: THREE.Material };

type Options = {
  place: Place;
  /** How things look in a mirror, if there is one. */
  echo?: THREE.Material;
};

/** The parts of something that are too small to be seen from far away. */
export function smallParts(root: THREE.Object3D) {
  const parts: THREE.Object3D[] = [];
  root.traverse((part) => {
    if (part.userData.small) parts.push(part);
  });
  return parts;
}

/** Materials that change colour together when the visitor picks another theme. */
export function createPaints<C>({ place, echo }: Options) {
  const used: { material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial; pick: Pick<C> }[] = [];
  const known = new Map<string, THREE.MeshStandardMaterial>();
  const painted = dress(new THREE.MeshStandardMaterial({ vertexColors: true }), place);
  const joined: { colors: THREE.BufferAttribute; parts: { material: THREE.MeshStandardMaterial; count: number }[] }[] = [];
  let parts = 0;

  function keep<M extends THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>(material: M, pick: Pick<C>) {
    used.push({ material, pick });
    return material;
  }

  /**
   * Turns all plain parts into one shape that carries its own colours and surfaces, which
   * is far less work to draw. What moves on its own stays apart, joined inside. A room
   * brings its own light. Parts smaller than fine stay apart, to hide them from far away.
   */
  function join(root: THREE.Object3D, moving: THREE.Object3D[] = [], fine = 0) {
    const { solids, copy, finish } = start(root, moving, fine);
    return finish(solids.map(copy));
  }

  /** The same for a room. That is much work, so the page gets a turn whenever it needs one. */
  async function joinRoom(root: THREE.Object3D, room: Inside, rest: () => Promise<void>) {
    const { solids, copy, finish } = start(root, [], FINE, room);
    const copies: THREE.BufferGeometry[] = [];
    for (const solid of solids) {
      copies.push(copy(solid));
      await rest();
    }
    return finish(copies);
  }

  function start(root: THREE.Object3D, moving: THREE.Object3D[], fine: number, room?: Inside) {
    root.updateWorldMatrix(true, true);
    const toRoot = root.matrixWorld.clone().invert();
    const solids: Solid[] = [];
    const scale = new THREE.Vector3();
    (function collect(parent: THREE.Object3D) {
      for (const child of parent.children) {
        if (moving.includes(child)) {
          join(child, moving, fine);
          continue;
        }
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          if (child.material.side === THREE.FrontSide && !child.material.vertexColors) solids.push(child as Solid);
        }
        collect(child);
      }
    })(root);

    // First what mirrors show, then the rest, and the smallest parts of a room at the end.
    const orders = new Map(
      solids.map((solid) => {
        const size = sizeOf(solid);
        // A floor does not show itself, or the rug on it.
        const flat = room && new THREE.Box3().setFromObject(solid).max.y < 2.5;
        return [solid, size < fine ? 2 : flat || size < (room ? SMALL : FINE) ? 1 : 0] as const;
      }),
    );
    solids.sort((a, b) => (orders.get(a) ?? 0) - (orders.get(b) ?? 0));
    const ends = [0, 0, 0];

    const counts: (typeof joined)[number]["parts"] = [];
    const box = new THREE.Matrix4();

    /** A part as it stands in the whole, with its surface and its light. */
    function copy(solid: Solid) {
      const { geometry, material, matrixWorld } = solid;
      const { position, normal } = geometry.attributes;
      const { count } = position;
      const made = madeOf(material);
      const copy = new THREE.BufferGeometry();
      copy.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(position.array), 3));
      copy.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(normal.array), 3));
      copy.setAttribute("uv", unroll(geometry, made, scale.setFromMatrixScale(matrixWorld), parts++));
      const matrix = box.multiplyMatrices(toRoot, matrixWorld);
      copy.applyMatrix4(matrix);
      const code = write(place.surfaces, made);
      const codes = new Uint8Array(count * 4);
      for (let i = 0; i < count; i++) codes.set(code, i * 4);
      copy.setAttribute("made", new THREE.BufferAttribute(codes, 4));
      if (room) copy.setAttribute("share", sharesOf(copy, room.shine));
      counts.push({ material, count });
      const index = geometry.index ? Uint32Array.from(geometry.index.array) : Uint32Array.from({ length: count }, (_, i) => i);
      // A mirrored part would otherwise be inside out.
      if (matrix.determinant() < 0) index.reverse();
      ends[orders.get(solid) ?? 0] += index.length;
      return copy.setIndex(new THREE.BufferAttribute(index, 1));
    }

    function finish(copies: THREE.BufferGeometry[]) {
      if (copies.length === 0) return;
      const geometry = mergeGeometries(copies);
      const colors = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
      geometry.setAttribute("color", colors);
      joined.push({ colors, parts: counts });
      for (const solid of solids) solid.removeFromParent();
      geometry.computeBoundingSphere();
      /** One stretch of the shape. All of them share the same corners. */
      const stretch = (from: number, count: number, material: THREE.Material) => {
        const part = new THREE.BufferGeometry();
        Object.assign(part.attributes, geometry.attributes);
        part.setIndex(geometry.index);
        part.setDrawRange(from, count);
        part.boundingSphere = geometry.boundingSphere;
        const mesh = new THREE.Mesh(part, material);
        if (count > 0) root.add(mesh);
        return mesh;
      };
      const look = room?.look ?? painted;
      const mesh = stretch(0, ends[0] + ends[1], look);
      mesh.castShadow = mesh.receiveShadow = !room;
      const reflection = room?.echo ?? echo;
      if (reflection) stretch(0, ends[0], reflection).layers.set(IN_MIRROR);
      const small = stretch(ends[0] + ends[1], ends[2], look);
      small.castShadow = small.receiveShadow = !room;
      small.userData.small = true;
      return small;
    }

    return { solids, copy, finish };
  }

  return {
    join,
    joinRoom,
    /** Shaded by the light, and made of something. */
    matt(pick: Pick<C>, made: Made = "plain", options: THREE.MeshStandardMaterialParameters = {}) {
      // What has two sides is not joined, so its sheet lies by place.
      const span = options.side === THREE.DoubleSide ? read(made).span : undefined;
      const material = dress(new THREE.MeshStandardMaterial(options), place, { made, span });
      material.userData.made = made;
      return keep(material, pick);
    },
    /** One material for each plain colour and surface, however often it is asked for. */
    plain(color: string, made: Made = "plain") {
      const key = `${color} ${JSON.stringify(made)}`;
      const material = known.get(key) ?? dress(new THREE.MeshStandardMaterial({ color }), place, { made });
      material.userData.made = made;
      known.set(key, material);
      return material;
    },
    /** As bright in the dark as in the light. */
    glow(pick: Pick<C>, options: THREE.MeshBasicMaterialParameters = {}) {
      return keep(new THREE.MeshBasicMaterial(options), pick);
    },
    /** A material for a room that has its own light, and its own walls to show in brass. */
    inside(baked: Baked, around: Shared<THREE.Color[]>) {
      return dress(new THREE.MeshStandardMaterial({ vertexColors: true }), { ...place, around }, { baked });
    },
    use(colors: C) {
      for (const { material, pick } of used) {
        material.color.set(typeof pick === "string" ? pick : pick(colors));
      }
      for (const { colors: attribute, parts } of joined) {
        let i = 0;
        for (const { material, count } of parts) {
          const { r, g, b } = material.color;
          for (const end = i + count; i < end; i++) attribute.setXYZ(i, r, g, b);
        }
        attribute.needsUpdate = true;
      }
    },
  };
}

export type Paints<C> = ReturnType<typeof createPaints<C>>;
