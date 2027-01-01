import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { rest } from "./rest";
import { type Made, unroll } from "./surfaces";

/** Surfaces are measured for the games. In the room at home, one unit is this many of theirs. */
const UNIT = 13;

/**
 * What every solid thing in the room is made of. The stage puts the surface on it.
 * A name such as "--wood" stands for a colour of the current theme, see paint.ts.
 */
export function clay(color: string, made: Made = "plain", options: THREE.MeshStandardMaterialParameters = {}) {
  const material = new THREE.MeshStandardMaterial(options);
  Object.assign(material.userData, { made, unit: UNIT });
  if (color.startsWith("--")) material.userData.paint = color;
  else material.color.set(color);
  return material;
}

type Place = { at?: Vec; scale?: Vec | number; turn?: Vec; shadow?: boolean };
export type Vec = [number, number, number];

export function add(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  { at, scale, turn, shadow = true }: Place = {},
) {
  const mesh = new THREE.Mesh(geometry, material);
  if (at) mesh.position.set(...at);
  if (typeof scale === "number") mesh.scale.setScalar(scale);
  else if (scale) mesh.scale.set(...scale);
  if (turn) mesh.rotation.set(...turn);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

export function group(parent: THREE.Object3D, at: Vec = [0, 0, 0]) {
  const result = new THREE.Group();
  result.position.set(...at);
  parent.add(result);
  return result;
}

type FuseOptions = {
  /** Parts that move on their own. They stay separate, and are fused inside. */
  moving?: THREE.Object3D[];
  /** Also fuse see-through parts. Only safe if they do not cover each other. */
  glass?: boolean;
};

const size = new THREE.Vector3();
let laid = 0;

/** Lays the sheet of its surface over a part of the room at home. */
function lay(mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) {
  const { made, unit } = mesh.material.userData;
  if (!unit || mesh.geometry.userData.laid) return;
  const geometry = new THREE.BufferGeometry().copy(mesh.geometry);
  const spots = unroll(mesh.geometry, made, size.setFromMatrixScale(mesh.matrixWorld).multiplyScalar(unit), laid++);
  geometry.setAttribute("uv", new THREE.BufferAttribute(spots, 2));
  geometry.userData.laid = true;
  mesh.geometry = geometry;
}

/**
 * Joins all parts of one material into one, which looks the same and is much
 * less work to draw. Call it once everything has been added.
 */
export function fuse(root: THREE.Object3D, options?: FuseOptions) {
  root.updateWorldMatrix(true, true);
  for (const join of joins(root, options)) join();
}

/** The same, in small steps. For things with many parts. */
export async function fuseInSteps(root: THREE.Object3D, options?: FuseOptions) {
  root.updateWorldMatrix(true, true);
  for (const join of joins(root, options)) {
    join();
    await rest();
  }
}

/** One piece of work for each material of each thing that moves on its own. */
function joins(root: THREE.Object3D, { moving = [], glass = false }: FuseOptions = {}): (() => void)[] {
  const jobs: (() => void)[] = [];
  if (root instanceof THREE.Mesh) jobs.push(() => lay(root));
  const toRoot = root.matrixWorld.clone().invert();
  const parts = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  (function collect(parent: THREE.Object3D) {
    for (const child of parent.children) {
      if (moving.includes(child)) {
        jobs.push(...joins(child, { moving, glass }));
        continue;
      }
      if (child instanceof THREE.Mesh && (glass || !child.material.transparent)) {
        const key = `${child.material.uuid} ${child.castShadow}`;
        parts.set(key, [...(parts.get(key) ?? []), child]);
      }
      collect(child);
    }
  })(root);

  const join = (meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) => {
    const [{ material, castShadow }] = meshes;
    meshes.forEach(lay);
    if (meshes.length < 2) return;
    const geometry = mergeGeometries(
      meshes.map((mesh) => {
        const matrix = new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld);
        const copy = mesh.geometry.clone().applyMatrix4(matrix);
        if (!("map" in material && material.map) && !material.userData.unit) copy.deleteAttribute("uv");
        const index = copy.index ? Array.from(copy.index.array) : Array.from({ length: copy.attributes.position.count }, (_, i) => i);
        // A mirrored part would otherwise be inside out.
        if (matrix.determinant() < 0) index.reverse();
        return copy.setIndex(index);
      }),
    );
    for (const mesh of meshes) mesh.removeFromParent();
    geometry.userData = { laid: true };
    add(root, geometry, material, { shadow: castShadow });
  };
  return [...jobs, ...[...parts.values()].map((meshes) => () => join(meshes))];
}

const UP = new THREE.Vector3(0, 1, 0);

/** A straight, round piece between two points. */
export function limb(parent: THREE.Object3D, from: Vec, to: Vec, thick: number, material: THREE.Material) {
  const start = new THREE.Vector3(...from);
  const way = new THREE.Vector3(...to).sub(start);
  const [ends, sides] = thick < 0.5 ? [1, 6] : thick < 1.3 ? [2, 8] : [4, 10];
  const mesh = add(parent, new THREE.CapsuleGeometry(thick, way.length(), ends, sides), material, {
    at: start.addScaledVector(way, 0.5).toArray(),
  });
  mesh.quaternion.setFromUnitVectors(UP, way.normalize());
}

/**
 * A box with soft edges that catch the light. It has as few corners as a plain box, unless
 * a side has more parts, which light that is worked out per corner needs.
 */
export function softBox(w: number, h: number, d: number, radius: number, parts: Vec = [1, 1, 1]) {
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(radius, ...half.map((side) => side * 0.6));
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const corners = new Map<number, number>();
  // A corner of one side: its axis, which end, and how many parts along the other two.
  const key = (axis: number, end: number, at: number[]) =>
    ((((axis * 2 + end) * 256 + at[(axis + 1) % 3]) * 256 + at[(axis + 2) % 3]) * 4);
  const corner = (axis: number, end: number, at: number[]) => corners.get(key(axis, end, at))!;

  for (let axis = 0; axis < 3; axis++) {
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const end of [0, 1]) {
      for (let i = 0; i <= parts[b]; i++) {
        for (let j = 0; j <= parts[c]; j++) {
          const spot = [0, 0, 0];
          const at = [0, 0, 0];
          [at[b], at[c]] = [i, j];
          spot[axis] = end ? half[axis] : -half[axis];
          spot[b] = (half[b] - r) * ((i / parts[b]) * 2 - 1);
          spot[c] = (half[c] - r) * ((j / parts[c]) * 2 - 1);
          corners.set(key(axis, end, at), positions.length / 3);
          positions.push(...spot);
          normals.push(...[0, 1, 2].map((n) => (n === axis ? end * 2 - 1 : 0)));
        }
      }
    }
  }
  const one = new THREE.Vector3();
  const two = new THREE.Vector3();
  const three = new THREE.Vector3();
  /** Every triangle looks away from the middle. */
  const triangle = (i: number, j: number, k: number) => {
    one.fromArray(positions, i * 3);
    two.fromArray(positions, j * 3);
    three.fromArray(positions, k * 3);
    const out = two.clone().sub(one).cross(three.clone().sub(one)).dot(one.add(two).add(three));
    if (out > 0) indices.push(i, j, k);
    else indices.push(i, k, j);
  };
  const four = (i: number, j: number, k: number, l: number) => {
    triangle(i, j, k);
    triangle(i, k, l);
  };
  for (let axis = 0; axis < 3; axis++) {
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    const at = (i: number, j: number) => {
      const spot = [0, 0, 0];
      [spot[b], spot[c]] = [i, j];
      return spot;
    };
    for (const end of [0, 1]) {
      for (let i = 0; i < parts[b]; i++) {
        for (let j = 0; j < parts[c]; j++) {
          four(corner(axis, end, at(i, j)), corner(axis, end, at(i + 1, j)), corner(axis, end, at(i + 1, j + 1)), corner(axis, end, at(i, j + 1)));
        }
      }
    }
    // The four edges that run along this axis, between its two neighbours.
    for (const endB of [0, 1]) {
      for (const endC of [0, 1]) {
        const edge = (n: number) => {
          const spot = [0, 0, 0];
          [spot[axis], spot[b], spot[c]] = [n, endB * parts[b], endC * parts[c]];
          return [corner(b, endB, spot), corner(c, endC, spot)];
        };
        for (let n = 0; n < parts[axis]; n++) four(edge(n)[0], edge(n)[1], edge(n + 1)[1], edge(n + 1)[0]);
        if (axis > 0) continue;
        for (const end of [0, 1]) {
          const spot = [end * parts[0], endB * parts[1], endC * parts[2]];
          triangle(corner(0, end, spot), corner(1, endB, spot), corner(2, endC, spot));
        }
      }
    }
  }
  return solid(positions, normals, indices);
}

/** A cushion: a box with round edges and sides that swell. */
export function cushion(w: number, h: number, d: number, radius: number, swell = 0) {
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(radius, ...half);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  // More corners where it bends.
  const lines = half.map((side) => {
    const flat = side - r;
    const bend = [1, 0.41, 0].map((share) => flat + r * share);
    return [...bend.map((at) => -at), 0, ...bend.toReversed()];
  });
  for (let axis = 0; axis < 3; axis++) {
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    const count = lines[b].length;
    for (const end of [-1, 1]) {
      const first = positions.length / 3;
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < count; j++) {
          const spot = [0, 0, 0];
          [spot[axis], spot[b], spot[c]] = [end * half[axis], lines[b][i], lines[c][j]];
          const middle = spot.map((at, n) => Math.max(r - half[n], Math.min(half[n] - r, at)));
          const out = new THREE.Vector3(...spot.map((at, n) => at - middle[n])).normalize();
          const [u, v] = [lines[b][i] / half[b], lines[c][j] / half[c]];
          const place = out.toArray().map((way, n) => middle[n] + way * r);
          place[axis] += end * swell * (1 - u * u) * (1 - v * v);
          positions.push(...place);
          const lean = [0, 0, 0];
          lean[b] = ((2 * swell * u) / half[b]) * (1 - v * v);
          lean[c] = ((2 * swell * v) / half[c]) * (1 - u * u);
          normals.push(...out.add(new THREE.Vector3(...lean)).normalize().toArray());
          if (i === count - 1 || j === count - 1) continue;
          const at = first + i * count + j;
          const [one, two, three, four] = [at, at + count, at + count + 1, at + 1];
          if (end > 0) indices.push(one, two, three, one, three, four);
          else indices.push(one, three, two, one, four, three);
        }
      }
    }
  }
  return solid(positions, normals, indices);
}

/** Puts a shape together that has no sheet yet. */
function solid(positions: number[], normals: number[], indices: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * A panel or a picture frame, which looks along +z. The profile goes from its outer edge
 * to the middle: how far in, how high. The middle is closed, unless it is open.
 */
export function framed(w: number, h: number, profile: [number, number][], open = false) {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const four = (spots: Vec[], facing: Vec) => {
    const at = positions.length / 3;
    for (const spot of spots) {
      positions.push(...spot);
      normals.push(...facing);
    }
    indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
  };
  const corners = (into: number, high: number): Vec[] => {
    const [x, y] = [w / 2 - into, h / 2 - into];
    return [[-x, -y, high], [x, -y, high], [x, y, high], [-x, y, high]];
  };
  for (let i = 1; i < profile.length; i++) {
    const [[into, high], [into2, high2]] = [profile[i - 1], profile[i]];
    const long = Math.hypot(into2 - into, high2 - high) || 1;
    const [out, up] = [(high2 - high) / long, (into2 - into) / long];
    const [outer, inner] = [corners(into, high), corners(into2, high2)];
    const ways: Vec[] = [[0, -out, up], [out, 0, up], [0, out, up], [-out, 0, up]];
    ways.forEach((way, side) => {
      const next = (side + 1) % 4;
      four([outer[side], outer[next], inner[next], inner[side]], way);
    });
  }
  if (!open) four(corners(...profile[profile.length - 1]), [0, 0, 1]);
  return solid(positions, normals, indices);
}

/** A leaf that bends down towards its tip. It starts at the origin and goes up along y, and has two sides. */
export function frond(long: number, wide: number, bend: number) {
  const at = (u: number, v: number, back: number): Vec => {
    const half = Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.06) ** 0.8) * wide * 0.5;
    const across = (u * 2 - 1) * half;
    // Folded along its middle, and a little wavy.
    const lift = Math.abs(across) * 0.45 + Math.sin(v * 9 + u * 5) * wide * 0.02;
    return [across, long * v * (1 - bend * 0.25 * v), long * bend * v * v * 0.8 - lift - back];
  };
  const front = sheet((u, v) => at(u, v, 0), 4, 7);
  const behind = sheet((u, v) => at(1 - u, v, 0.02 * wide), 4, 7);
  return mergeGeometries([front, behind]);
}

/** A strip with a profile, such as a skirting board. It runs along x, from 0. The profile goes up: how far out, how high. */
export function moulding(profile: [number, number][], long: number, parts = 1) {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i = 1; i < profile.length; i++) {
    const [[z, y], [z2, y2]] = [profile[i - 1], profile[i]];
    const length = Math.hypot(z2 - z, y2 - y) || 1;
    for (let n = 0; n <= parts; n++) {
      const x = (n / parts) * long;
      const at = positions.length / 3;
      positions.push(x, y, z, x, y2, z2);
      for (let k = 0; k < 2; k++) normals.push(0, (z - z2) / length, (y2 - y) / length);
      if (n < parts) indices.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    }
  }
  return solid(positions, normals, indices);
}

/** Something round that was turned on a lathe, such as a table leg. The profile goes up: how thick, how high. */
export function turned(profile: [number, number][], sides = 14) {
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides);
}

/** A sheet of any form. At says where each place on it is, from 0 to 1 both ways. */
export function sheet(at: (u: number, v: number) => Vec, across: number, along: number) {
  const positions: number[] = [];
  const spots: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= along; j++) {
    for (let i = 0; i <= across; i++) {
      positions.push(...at(i / across, j / along));
      spots.push(i / across, j / along);
      if (i === across || j === along) continue;
      const a = j * (across + 1) + i;
      const b = a + across + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(spots, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Where the sheet closes, both edges get the same light. Otherwise it has a visible seam.
  for (let j = 0; j <= along; j++) seal(geometry, j * (across + 1), j * (across + 1) + across);
  for (let i = 0; i <= across; i++) seal(geometry, i, along * (across + 1) + i);
  return geometry;
}

const one = new THREE.Vector3();
const two = new THREE.Vector3();

function seal({ attributes: { position, normal } }: THREE.BufferGeometry, i: number, j: number) {
  one.fromBufferAttribute(position, i);
  if (one.distanceToSquared(two.fromBufferAttribute(position, j)) > 1e-10) return;
  one.fromBufferAttribute(normal, i).add(two.fromBufferAttribute(normal, j)).normalize();
  normal.setXYZ(i, one.x, one.y, one.z);
  normal.setXYZ(j, one.x, one.y, one.z);
}

export function ball(radius: number, detail = 32) {
  return new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.75));
}

/** A tube along a curve whose thickness changes on the way. Good for hair and tails. */
export function strand(points: Vec[], radii: number[], sides = 14, steps = 36) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  // Three measures it in 200 places otherwise, which takes longer than all the rest.
  curve.arcLengthDivisions = Math.max(24, points.length * 8);
  const frames = curve.computeFrenetFrames(steps);
  const positions: number[] = [];
  const spots: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const center = curve.getPoint(t);
    const place = t * (radii.length - 1);
    const from = Math.min(Math.floor(place), radii.length - 2);
    const ease = THREE.MathUtils.smoothstep(place - from, 0, 1);
    const radius = THREE.MathUtils.lerp(radii[from], radii[from + 1], ease);
    for (let j = 0; j <= sides; j++) {
      const angle = (j / sides) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const normal = frames.normals[i];
      const side = frames.binormals[i];
      positions.push(
        center.x + normal.x * x + side.x * y,
        center.y + normal.y * x + side.y * y,
        center.z + normal.z * x + side.z * y,
      );
      spots.push(t, j / sides);
      if (i < steps && j < sides) {
        const a = i * (sides + 1) + j;
        const b = a + sides + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(spots, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // For its surface: how long it is, and how thick.
  geometry.userData.strand = { long: curve.getLength(), thick: radii.reduce((sum, r) => sum + r, 0) / radii.length };
  return geometry;
}

/** A strand that swells evenly and has round tips, for what is seen from close by. */
export function lock(points: Vec[], radii: number[], sides: number, steps: number) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  curve.arcLengthDivisions = Math.max(24, points.length * 8);
  const long = curve.getLength();
  const frames = curve.computeFrenetFrames(steps);
  const thick = (n: number) => radii[THREE.MathUtils.clamp(n, 0, radii.length - 1)];
  /** A smooth line through all the radii. */
  const swell = (place: number) => {
    const n = Math.min(Math.floor(place), radii.length - 2);
    const f = place - n;
    const [a, b, c, d] = [thick(n - 1), thick(n), thick(n + 1), thick(n + 2)];
    return Math.max(0.001, b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))));
  };
  // The tips are half a ball, so they need more rings.
  const [start, end] = [radii[0], radii[radii.length - 1]].map((radius) => Math.min(0.2, radius / long));
  const tip = [0, 1, 2, 3].map((n) => 1 - Math.cos((n * Math.PI) / 8));
  const even = Array.from({ length: steps - 1 }, (_, i) => (i + 1) / steps).filter((u) => u > start && u < 1 - end);
  const stops = [...tip.map((part) => part * start), ...even, ...tip.map((part) => 1 - part * end).reverse()];
  const rings = stops.map((u) => {
    const t = curve.getUtoTmapping(u);
    const n = Math.min(Math.floor(u * steps), steps - 1);
    const between = (ways: THREE.Vector3[]) => ways[n].clone().lerp(ways[n + 1], u * steps - n).normalize();
    const near = Math.min(1, u / start, (1 - u) / end);
    return {
      t,
      center: curve.getPoint(t),
      wide: between(frames.normals),
      high: between(frames.binormals),
      radius: swell(t * (radii.length - 1)) * Math.sqrt(1 - (1 - near) ** 2),
    };
  });
  const last = rings.length - 1;
  const spot = new THREE.Vector3();
  const geometry = sheet((u, v) => {
    const { center, wide, high, radius } = rings[Math.round(v * last)];
    const angle = u * Math.PI * 2;
    return spot.copy(center).addScaledVector(wide, Math.cos(angle) * radius).addScaledVector(high, Math.sin(angle) * radius).toArray();
  }, sides, last);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rings[Math.floor(i / (sides + 1))].t, uv.getX(i));
  geometry.userData.strand = { long, thick: radii.reduce((sum, r) => sum + r, 0) / radii.length };
  return geometry;
}

/** A flat disc that fades out towards its edge, for glows, steam and blush. */
export function softDisc(color: string, opacity: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.45, "rgba(255,255,255,.55)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({
    color,
    opacity,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
}

/** Moves a value towards a target at a speed that does not depend on frame rate. */
export function ease(value: number, target: number, speed: number, dt: number) {
  return THREE.MathUtils.lerp(value, target, 1 - Math.exp(-speed * dt));
}
