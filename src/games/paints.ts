import * as THREE from "three";

import { type Baked, dress, type Place, type Shared, write } from "@/three/dress";
import { IN_MIRROR } from "@/three/mirror";
import { type Made, unroll } from "@/three/surfaces";

/** A colour, or how to find it among the colours of a game. */
type Pick<C> = string | ((colors: C) => string);

/**
 * How much of each of the three lights reaches a spot. For places where the light never
 * changes, this is worked out once, and drawing them is then very little work.
 */
export type Shine = (at: THREE.Vector3, facing: THREE.Vector3, into: Float32Array, place: number) => void;

/** The corners of a joined shape: where they are, and what they are made of. */
type Corners = {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  /** Four small numbers each, written as one. */
  made: Uint32Array;
  share?: Float32Array;
  index: Uint32Array;
};

type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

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

const sheets = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/** Something thin, such as cloth, with a back of its own. So it needs no material of its own. */
function withBack(geometry: THREE.BufferGeometry) {
  const known = sheets.get(geometry);
  if (known) return known;
  const made = new THREE.BufferGeometry();
  const { count } = geometry.attributes.position;
  for (const [name, { array, itemSize }] of Object.entries(geometry.attributes)) {
    const both = new Float32Array(array.length * 2);
    both.set(array);
    both.set(name === "normal" ? array.map((value) => -value) : array, array.length);
    made.setAttribute(name, new THREE.BufferAttribute(both, itemSize));
  }
  const front = Array.from(geometry.index?.array ?? Array.from({ length: count }, (_, i) => i));
  made.setIndex([...front, ...front.map((corner) => corner + count).reverse()]);
  made.userData = { ...geometry.userData };
  sheets.set(geometry, made);
  return made;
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
    for (const solid of solids) copy(solid);
    return finish();
  }

  /** The same for something in a room, in the measures of that room. */
  function joinIn(root: THREE.Object3D, room: Inside) {
    const { solids, copy, finish } = start(root, [], 0, room);
    for (const solid of solids) copy(solid);
    finish();
  }

  /** The same for a room. That is much work, so the page gets a turn whenever it needs one. */
  async function joinRoom(root: THREE.Object3D, room: Inside, rest: () => Promise<void>) {
    const { solids, copy, finish } = start(root, [], FINE, room);
    for (const solid of solids) {
      copy(solid);
      await rest();
    }
    return finish();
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
          if (child.material.side === THREE.DoubleSide) child.geometry = withBack(child.geometry);
          if (!child.material.vertexColors) solids.push(child as Solid);
        }
        collect(child);
      }
    })(root);

    const around = new THREE.Box3();
    /** Measuring everything takes a while, and most things are clearly not on the floor. */
    const lowest = ({ geometry, matrixWorld }: Solid, size: number) => scale.copy(geometry.boundingSphere!.center).applyMatrix4(matrixWorld).y - size;
    // First what mirrors show, then the rest, and the smallest parts of a room at the end.
    const orders = new Map(
      solids.map((solid) => {
        const size = sizeOf(solid);
        // A floor does not show itself, or the rug on it.
        const flat = room && lowest(solid, size) < 2.5 && around.setFromObject(solid).max.y < 2.5;
        return [solid, size < fine ? 2 : flat || size < (room ? SMALL : FINE) ? 1 : 0] as const;
      }),
    );
    solids.sort((a, b) => (orders.get(a) ?? 0) - (orders.get(b) ?? 0));
    const ends = [0, 0, 0];

    const counts: (typeof joined)[number]["parts"] = [];
    const box = new THREE.Matrix4();
    const lean = new THREE.Matrix3();
    const at = new THREE.Vector3();
    const facing = new THREE.Vector3();
    // Everything is written straight into the whole shape. There can be ten thousand parts.
    let corners = 0;
    let sides = 0;
    for (const { geometry } of solids) {
      const { count } = geometry.attributes.position;
      corners += count;
      sides += geometry.index?.count ?? count;
    }
    const whole: Corners = {
      position: new Float32Array(corners * 3),
      normal: new Float32Array(corners * 3),
      uv: new Float32Array(corners * 2),
      made: new Uint32Array(corners),
      share: room && new Float32Array(corners * 3),
      index: new Uint32Array(sides),
    };
    let corner = 0;
    let side = 0;

    /** Puts a part into the whole as it stands there, with its surface and its light. */
    function copy(solid: Solid) {
      const { geometry, material, matrixWorld } = solid;
      const { count } = geometry.attributes.position;
      const spots = geometry.attributes.position.array;
      const ways = geometry.attributes.normal.array;
      const made = madeOf(material);
      whole.uv.set(unroll(geometry, made, scale.setFromMatrixScale(matrixWorld), parts++), corner * 2);
      const matrix = box.multiplyMatrices(toRoot, matrixWorld);
      lean.getNormalMatrix(matrix);
      const { position, normal, share } = whole;
      for (let i = 0; i < count * 3; i += 3) {
        const to = corner * 3 + i;
        at.set(spots[i], spots[i + 1], spots[i + 2]).applyMatrix4(matrix);
        facing.set(ways[i], ways[i + 1], ways[i + 2]).applyNormalMatrix(lean);
        position[to] = at.x;
        position[to + 1] = at.y;
        position[to + 2] = at.z;
        normal[to] = facing.x;
        normal[to + 1] = facing.y;
        normal[to + 2] = facing.z;
        if (room && share) room.shine(at, facing, share, to);
      }
      const code = new Uint32Array(Uint8Array.from(write(place.surfaces, made)).buffer)[0];
      whole.made.fill(code, corner, corner + count);
      counts.push({ material, count });

      const { index } = geometry;
      const length = index?.count ?? count;
      // A mirrored part would otherwise be inside out.
      const back = matrix.determinant() < 0;
      for (let i = 0; i < length; i++) {
        const from = back ? length - 1 - i : i;
        whole.index[side + i] = corner + (index ? index.array[from] : from);
      }
      ends[orders.get(solid) ?? 0] += length;
      corner += count;
      side += length;
    }

    function finish() {
      if (solids.length === 0) return;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(whole.position, 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(whole.normal, 3));
      geometry.setAttribute("uv", new THREE.BufferAttribute(whole.uv, 2));
      geometry.setAttribute("made", new THREE.BufferAttribute(new Uint8Array(whole.made.buffer), 4));
      if (whole.share) geometry.setAttribute("share", new THREE.BufferAttribute(whole.share, 3));
      geometry.setIndex(new THREE.BufferAttribute(whole.index, 1));
      const colors = new THREE.BufferAttribute(new Float32Array(corners * 3), 3);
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
    joinIn,
    /** Shaded by the light, and made of something. */
    matt(pick: Pick<C>, made: Made = "plain", options: THREE.MeshStandardMaterialParameters = {}) {
      const material = dress(new THREE.MeshStandardMaterial(options), place, { made });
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
    /** Frees what was joined in here, once it is not needed any more. */
    forget(root: THREE.Object3D) {
      const gone = new Set<unknown>();
      root.traverse((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        gone.add(part.geometry.attributes.color);
        part.geometry.dispose();
      });
      for (let i = joined.length - 1; i >= 0; i--) if (gone.has(joined[i].colors)) joined.splice(i, 1);
    },
    use(colors: C) {
      for (const { material, pick } of used) {
        material.color.set(typeof pick === "string" ? pick : pick(colors));
      }
      for (const { colors: attribute, parts } of joined) {
        const into = attribute.array;
        let i = 0;
        for (const { material, count } of parts) {
          const { r, g, b } = material.color;
          for (const end = i + count * 3; i < end; i += 3) {
            into[i] = r;
            into[i + 1] = g;
            into[i + 2] = b;
          }
        }
        attribute.needsUpdate = true;
      }
    },
  };
}

export type Paints<C> = ReturnType<typeof createPaints<C>>;
