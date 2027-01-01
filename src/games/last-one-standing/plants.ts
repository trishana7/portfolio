// Trees, bushes, rocks, flowers and grass. One shape each, in many places.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

import { seededRandom } from "@/lib/random";
import type { Shared } from "@/three/dress";
import { createEcho, IN_MIRROR } from "@/three/mirror";
import { rest } from "@/three/rest";
import { sheet, type Vec } from "@/three/shapes";
import { type Made, unroll } from "@/three/surfaces";

import type { Paints } from "../paints";
import { bushes, flowers, isFree, MAP, paths, type Point, rocks, type Round, trees } from "./map";
import type { Scenery } from "./scenery";

const PINES = { x: 390, y: 1190, r: 245 };
const FULL = Math.PI * 2;
/** Grass is drawn in squares this wide, and only the near ones. */
const FIELD = 300;
const GRASS_SIGHT = 760;
/** From here on, plants have a simpler shape. */
const FAR = 430;

/** What you see: from where, which way, and how far to each side. */
export type Sight = Point & { face: number; side: number };

/** Whether something this wide can be seen. */
export function inSight({ x, y, face, side }: Sight, spot: Point, wide: number) {
  if (side > 1.4) return true;
  const [dx, dy] = [spot.x - x, spot.y - y];
  return dy * Math.cos(face - side) - dx * Math.sin(face - side) > -wide && dx * Math.sin(face + side) - dy * Math.cos(face + side) > -wide;
}

/** Puts a surface on a shape that will be drawn this large. */
function laid(geometry: THREE.BufferGeometry, made: Made, scale: Vec) {
  geometry.setAttribute("uv", new THREE.BufferAttribute(unroll(geometry, made, new THREE.Vector3(...scale), 0), 2));
  return geometry;
}

/** A round thing with bumps, about 1 in size. */
function lump(detail: number, bumps: number, seed: number) {
  const plain = new THREE.IcosahedronGeometry(1, detail);
  plain.deleteAttribute("uv");
  plain.deleteAttribute("normal");
  const geometry = mergeVertices(plain, 1e-3);
  const { position } = geometry.attributes;
  const at = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    const { x, y, z } = at;
    const wave = Math.sin(x * 2.3 + seed) * Math.sin(y * 2.9 + seed * 2.1) + Math.sin(z * 3.7 + seed * 1.3) * Math.sin(x * 4.3 - y * 2.7 + seed) * 0.7;
    const fine = Math.sin(x * 9.1 + seed) * Math.sin(y * 8.3 - seed) * Math.sin(z * 9.7 + seed * 3) * 0.6;
    at.multiplyScalar(1 + (wave + fine) * bumps);
    position.setXYZ(i, at.x, at.y, at.z);
  }
  geometry.computeVertexNormals();
  // Every side on its own again, because each lies on another part of the sheet.
  return geometry.toNonIndexed();
}

type Lump = { at: Vec; r: Vec; detail?: number };

/** Round lumps of leaves with loose twigs around them. */
function foliage(lumps: Lump[], twigs: number, size: number, seed: number) {
  const random = seededRandom(seed);
  const shapes = lumps.map(({ at, r, detail = 1 }, i) => lump(detail, 0.09, seed + i * 7).scale(...r).translate(...at));
  const positions: number[] = [];
  const normals: number[] = [];
  const out = new THREE.Vector3();
  const along = new THREE.Vector3();
  const across = new THREE.Vector3();
  const middle = new THREE.Vector3();
  for (let i = 0; i < twigs; i++) {
    const { at, r } = lumps[i % lumps.length];
    out.set(random() - 0.5, random() * 0.9 - 0.32, random() - 0.5).normalize();
    middle.set(...at).add(new THREE.Vector3(...r).multiply(out).multiplyScalar(0.98));
    along.set(random() - 0.5, random() - 0.6, random() - 0.5).addScaledVector(out, 0.75).normalize();
    across.crossVectors(along, out).normalize();
    const flat = [r[0], r[1], r[2]].map((part) => (size * part) / r[0]);
    const spot = (far: number, wide: number) => [
      middle.x + (along.x * far + across.x * wide) * flat[0],
      middle.y + (along.y * far + across.y * wide) * flat[1],
      middle.z + (along.z * far + across.z * wide) * flat[2],
    ];
    const [start, left, tip, right] = [spot(-0.3, 0), spot(0.4, -0.34), spot(1.15, 0), spot(0.4, 0.34)];
    // Both sides are lit like the lump they grow on.
    for (const corner of [start, left, tip, start, tip, right, tip, left, start, right, tip, start]) {
      positions.push(...corner);
      normals.push(out.x, out.y, out.z);
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  leaves.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  return mergeGeometries([...shapes, leaves]);
}

/** A round body: how far from the middle and how high, for every way around. */
function shell(at: (turn: number, v: number) => [number, number], around: number, along: number, inside = false) {
  return sheet((u, v) => {
    const turn = (inside ? 1 : -1) * u * FULL;
    const [r, y] = at(turn, v);
    return [Math.cos(turn) * r, y, Math.sin(turn) * r];
  }, around, along);
}

export async function createPlants(paints: Paints<Scenery>, light: Shared<THREE.Color[]>, sun: THREE.Vector3) {
  const root = new THREE.Group();
  type Kind = { seen: number[]; spots: (Point & { wide: number; matrix: THREE.Matrix4 })[]; near: THREE.InstancedMesh; far?: THREE.InstancedMesh; echo?: THREE.InstancedMesh };
  const kinds: Kind[] = [];
  const twins: { material: THREE.MeshStandardMaterial; echo: THREE.ShaderMaterial }[] = [];

  function echoOf(material: THREE.MeshStandardMaterial) {
    const known = twins.find((twin) => twin.material === material);
    if (known) return known.echo;
    const echo = createEcho({ light, sun, fog: true }, { vertexColors: false });
    twins.push({ material, echo });
    return echo;
  }

  type Options<T> = {
    place: (item: T, spot: THREE.Object3D, i: number) => void;
    /** How far it reaches to the sides. */
    wide?: (item: T) => number;
    /** A simpler shape, for far away and for the water. */
    simple?: THREE.BufferGeometry;
    shadow?: boolean;
  };

  /** One shape in many places. */
  function scatter<T extends Point>(geometry: THREE.BufferGeometry, material: THREE.MeshStandardMaterial, list: T[], { place, wide = () => 10, simple, shadow = true }: Options<T>) {
    const spot = new THREE.Object3D();
    const spots = list.map((item, i) => {
      spot.position.set(0, 0, 0);
      spot.rotation.set(0, 0, 0);
      spot.scale.set(1, 1, 1);
      place(item, spot, i);
      spot.updateMatrix();
      return { x: item.x, y: item.y, wide: wide(item), matrix: spot.matrix.clone() };
    });
    const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      spots.forEach(({ matrix }, i) => mesh.setMatrixAt(i, matrix));
      // What cannot be seen is left out by hand.
      mesh.frustumCulled = false;
      root.add(mesh);
      return mesh;
    };
    const near = mesh(geometry, material);
    near.castShadow = shadow;
    near.receiveShadow = true;
    const kind: Kind = { seen: [], spots, near };
    if (simple) {
      kind.far = mesh(simple, material);
      kind.far.receiveShadow = true;
      kind.echo = mesh(simple, echoOf(material));
      kind.echo.layers.set(IN_MIRROR);
    }
    kinds.push(kind);
    return kind;
  }

  const leafy: Made = { of: "leaves", span: 34 };
  const leaf = paints.matt((p) => p.leaf, leafy);
  const tree = paints.matt((p) => p.tree, leafy);
  const bark = paints.matt((p) => p.trunk, "bark");

  const isPine = ({ x, y }: Point) => Math.hypot(x - PINES.x, y - PINES.y) < PINES.r;
  const pines = trees.filter(isPine);
  const round = trees.filter((spot) => !isPine(spot));

  // A trunk with roots that spread at the bottom.
  const trunk = (around: number, along: number) => {
    const shape = shell((turn, v) => {
      const roots = Math.exp(-v * 13) * (0.42 + Math.max(0, Math.cos(turn * 5 + 1)) * 0.75);
      return [0.86 - v * 0.34 + roots + Math.sin(turn * 7) * 0.035, v];
    }, around, along);
    return laid(shape, "bark", [17, 128, 17]);
  };
  scatter(trunk(20, 12), bark, trees, {
    simple: trunk(7, 4),
    wide: ({ r }) => r * 2,
    place({ x, y, r }, spot, i) {
      spot.position.set(x, -0.5, y);
      spot.scale.set(r, 128, r);
      spot.rotation.y = i * 2.1;
    },
  });

  // Five skirts of branches that hang down at their ends, dark on the inside.
  const skirts = [
    { high: 74, wide: 3.5, tall: 62 }, { high: 106, wide: 3, tall: 60 }, { high: 138, wide: 2.5, tall: 56 },
    { high: 170, wide: 1.9, tall: 52 }, { high: 202, wide: 1.25, tall: 48 },
  ];
  const branches = (around: number, along: number) => laid(mergeGeometries(skirts.flatMap(({ high, wide, tall }, i) => {
    const edge = (turn: number, v: number) => {
      const twig = Math.abs(Math.sin(turn * 6.5 + i * 1.3));
      return 1 - v * v * (0.3 - twig * 0.3) + Math.sin(turn * 3 + i) * 0.05 * v;
    };
    const above = shell((turn, v) => {
      const out = 1 - v;
      return [out * wide * edge(turn, out), high + tall * (1 - out ** 0.72) - out ** 4 * 9];
    }, around, along);
    const below = shell((turn, v) => {
      const out = 0.12 + (1 - v) * 0.86;
      return [out * wide * edge(turn, out), high + (1 - out) * 19 - out ** 4 * 9 + 1];
    }, around, 1, true);
    return [above, below];
  })), leafy, [17, 1, 17]);
  scatter(branches(30, 4), tree, pines, {
    simple: branches(13, 1),
    wide: ({ r }) => r * 3.6,
    place({ x, y, r }, spot) {
      spot.position.set(x, r, y);
      spot.scale.set(r, 1, r);
      spot.rotation.y = x;
    },
  });

  await rest();
  // Round trees have light leaves at the top and dark ones below.
  const crowns: { material: THREE.MeshStandardMaterial; lumps: Lump[]; twigs: number; seed: number }[] = [
    {
      material: leaf, twigs: 80, seed: 5,
      lumps: [{ at: [0.1, 1.1, 0], r: [2.2, 1.95, 2.2] }, { at: [1.1, 1.9, -0.7], r: [1.4, 1.2, 1.4] }, { at: [-1, 1.7, 0.8], r: [1.45, 1.2, 1.45] }],
    },
    {
      material: tree, twigs: 100, seed: 9,
      lumps: [
        { at: [1.7, 0, 1], r: [1.6, 1.35, 1.6] }, { at: [-1.6, 0.1, -1], r: [1.7, 1.4, 1.7] }, { at: [0.5, -0.1, -1.8], r: [1.45, 1.25, 1.45] },
        { at: [-0.7, -0.2, 1.8], r: [1.45, 1.25, 1.45] }, { at: [0, -0.5, 0], r: [1.7, 1.1, 1.7] },
      ],
    },
  ];
  for (const { material, lumps, twigs, seed } of crowns) {
    const [first, ...others] = lumps;
    scatter(laid(foliage([{ ...first, detail: 2 }, ...others], twigs, 0.42, seed), leafy, [17, 17, 17]), material, round, {
      simple: laid(foliage(lumps, 14, 0.5, seed), leafy, [17, 17, 17]),
      wide: ({ r }) => r * 3.6,
      place({ x, y, r }, spot, i) {
        spot.position.set(x, 122 + r * 0.6, y);
        spot.scale.setScalar(r);
        spot.rotation.y = i * 2.4;
      },
    });
    await rest();
  }

  const rocky: Made = { of: "stone", span: 70 };
  const stone = paints.matt((p) => p.stone, rocky);
  scatter(laid(lump(3, 0.13, 4), rocky, [29, 64, 29]), stone, rocks, {
    simple: laid(lump(1, 0.13, 4), rocky, [29, 64, 29]),
    wide: ({ r }) => r * 1.4,
    place({ x, y, r }, spot, i) {
      spot.position.set(x, 22, y);
      spot.scale.set(r, 56 + r * 0.4, r);
      spot.rotation.set(0.1, i * 1.7, 0.08);
    },
  });

  const random = seededRandom(91);
  // Small stones around the large ones.
  const pebbles = rocks.flatMap(({ x, y, r }) =>
    Array.from({ length: 6 }, () => {
      const turn = random() * FULL;
      const far = r * (1.1 + random() * 0.8);
      return { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far, r: 1.6 + random() * 3.6 };
    }),
  );
  scatter(laid(lump(0, 0.1, 8), "stone", [4, 4, 4]), stone, pebbles, {
    shadow: false,
    place({ x, y, r }, spot, i) {
      spot.position.set(x, r * 0.2, y);
      spot.scale.set(r, r * 0.7, r * 0.85);
      spot.rotation.y = i;
    },
  });

  await rest();
  const bushMatt = paints.matt((p) => p.bush, leafy);
  const tops: Lump[] = [{ at: [0, 0.92, 0], r: [0.74, 0.88, 0.74] }, { at: [0.3, 1.04, -0.24], r: [0.42, 0.6, 0.42] }];
  const sides: Lump[] = [
    { at: [0.45, 0.68, 0.3], r: [0.56, 0.86, 0.56] }, { at: [-0.42, 0.72, 0.35], r: [0.58, 0.88, 0.58] },
    { at: [0.1, 0.62, -0.5], r: [0.58, 0.84, 0.58] }, { at: [-0.5, 0.5, -0.3], r: [0.46, 0.7, 0.46] },
  ];
  // The bush you hide in is drawn thinner, so that you still see something. It joins the others later.
  const thin = new THREE.Group();
  const thinLeaf = paints.matt((p) => p.leaf, leafy, { transparent: true, opacity: 0.3, depthWrite: false });
  const thick = [tops, sides].map((lumps, i) => {
    const size: Vec = [36, 34, 36];
    const geometry = laid(foliage(lumps, i ? 96 : 60, 0.24, 13 + i * 4), leafy, size);
    thin.add(new THREE.Mesh(geometry, thinLeaf));
    return scatter(geometry, i ? bushMatt : leaf, bushes, {
      simple: laid(foliage(lumps, 8, 0.3, 13 + i * 4), leafy, size),
      wide: ({ r }) => r * 1.3,
      place({ x, y, r }, spot) {
        spot.position.set(x, 0, y);
        spot.scale.set(r, 34, r);
      },
    });
  });
  thin.visible = false;
  let hiding: Round | undefined;

  await rest();
  // Marigolds: a stem with two leaves, and a head with rings of petals.
  const stem = mergeGeometries([
    shell((_, v) => [0.55 - v * 0.15, v * 10.5], 5, 1),
    ...[0.6, 3.6].map((turn) => {
      const blade = sheet((u, v) => [(u - 0.5) * 2 * Math.sin(v * Math.PI) * 1.7, 2.4 + v * 4, v * 5.4], 2, 3);
      return blade.rotateY(turn);
    }),
  ]);
  scatter(laid(stem, "leaf", [1, 1, 1]), bushMatt, flowers, {
    shadow: false,
    place({ x, y }, spot, i) {
      spot.position.set(x, 0, y);
      spot.rotation.y = i;
    },
  });
  const petals = mergeGeometries(
    [{ far: 1, low: 0, many: 9 }, { far: 0.72, low: 0.22, many: 7 }, { far: 0.42, low: 0.42, many: 5 }].map(({ far, low, many }, i) =>
      shell((turn, v) => [(1 - v) * far * (0.8 + Math.abs(Math.cos((turn * many) / 2 + i)) * 0.24), low + Math.sin((1 - v) * 1.9) * 0.34], many * 2, 2),
    ),
  );
  scatter(laid(petals, "leaf", [5, 5, 5]), paints.matt("#ee9a34", "leaf"), flowers, {
    shadow: false,
    place({ x, y, r }, spot, i) {
      spot.position.set(x, 10, y);
      spot.scale.set(r * 0.8, r * 0.72, r * 0.8);
      spot.rotation.set(0.16, i * 1.3, 0);
    },
  });

  await rest();
  // Grass, but not on the paths and the paving.
  const nearPath = ({ x, y }: Point) =>
    paths.some((path) =>
      path.some((to, i) => {
        if (i === 0) return false;
        const from = path[i - 1];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const t = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(from.x + dx * t - x, from.y + dy * t - y) < 27;
      }),
    );
  const fields = new Map<string, Point[]>();
  for (let i = 0; i < 15000; i++) {
    if (i % 250 === 0) await rest();
    const spot = { x: random() * MAP, y: random() * MAP };
    const paved =
      (spot.x > 945 && spot.x < 1455 && spot.y > 925 && spot.y < 1445) ||
      (spot.x > 1635 && spot.x < 2085 && spot.y > 1655 && spot.y < 2085);
    if (paved || nearPath(spot) || !isFree(spot.x, spot.y, 20)) continue;
    const field = `${Math.floor(spot.x / FIELD)} ${Math.floor(spot.y / FIELD)}`;
    const spots = fields.get(field);
    if (spots) spots.push(spot);
    else fields.set(field, [spot]);
  }
  const blades = new THREE.BufferGeometry();
  const corners = Array.from({ length: 7 }, (_, i) => {
    const turn = i * 2.4;
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    const far = 1 + (i % 3) * 1.3;
    const high = 7 + (i % 4) * 1.9;
    const spot = (out: number, wide: number, up: number) => [x * out - z * wide, up, z * out + x * wide];
    const [a, b, c, d, tip] = [spot(far, 0.75, 0), spot(far, -0.75, 0), spot(far + 1, 0.5, high * 0.55), spot(far + 1, -0.5, high * 0.55), spot(far + 3.4, 0, high)];
    // Both sides, because light from above should reach both.
    return [a, b, c, b, d, c, c, d, tip, c, b, a, c, d, b, tip, d, c].flat();
  }).flat();
  blades.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
  // Lit from above, like the ground that they stand on.
  blades.setAttribute("normal", new THREE.Float32BufferAttribute(corners.map((_, i) => Number(i % 3 === 1)), 3));
  const grass = paints.matt((p) => p.bush, { of: "leaf", rough: 2 });
  laid(blades, "leaf", [1, 1, 1]);
  const lawns = [...fields].map(([name, spots]) => {
    const [x, y] = name.split(" ").map((part) => (Number(part) + 0.5) * FIELD);
    const mesh = new THREE.InstancedMesh(blades, grass, spots.length);
    const spot = new THREE.Object3D();
    spots.forEach((at, i) => {
      spot.position.set(at.x, 0, at.y);
      spot.rotation.y = i;
      spot.scale.setScalar(0.7 + (i % 5) * 0.13);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
    });
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, x, y };
  });

  return {
    root,
    thin,
    /** Shows a thinner bush around you. */
    hideIn(bush?: Round) {
      hiding = bush;
      thin.visible = Boolean(bush);
      if (!bush) return;
      thin.position.set(bush.x, 0, bush.y);
      thin.scale.set(bush.r, 34, bush.r);
    },
    /** Only draws what can be seen. The water needs its own copies, but only close to it. */
    update(sight: Sight, water: boolean) {
      for (const { mesh, x, y } of lawns) {
        mesh.visible = Math.hypot(x - sight.x, y - sight.y) < GRASS_SIGHT && inSight(sight, { x, y }, FIELD * 0.75);
      }
      for (const kind of kinds) {
        const { spots, near, far, echo } = kind;
        // 1 is near, 2 is far away.
        const seen = spots.map((spot) => {
          if (hiding && spot.x === hiding.x && spot.y === hiding.y && thick.includes(kind)) return 0;
          if (!inSight(sight, spot, spot.wide)) return 0;
          return far && Math.hypot(spot.x - sight.x, spot.y - sight.y) > FAR ? 2 : 1;
        });
        if (echo) echo.visible = water;
        // Sending places to the graphics card takes a moment, so only do it when something changed.
        if (seen.every((value, i) => value === kind.seen[i])) continue;
        kind.seen = seen;
        let [close, away, all] = [0, 0, 0];
        spots.forEach(({ matrix }, i) => {
          if (!seen[i]) return;
          if (far && seen[i] === 2) far.setMatrixAt(away++, matrix);
          else near.setMatrixAt(close++, matrix);
          echo?.setMatrixAt(all++, matrix);
        });
        for (const [mesh, count] of [[near, close], [far, away], [echo, all]] as const) {
          if (!mesh) continue;
          mesh.count = count;
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    },
    use() {
      for (const { material, echo } of twins) echo.uniforms.diffuse.value.copy(material.color);
    },
  };
}
