import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Soft, matt clay. Every solid thing in the room is made of it.
 * A name such as "--wood" stands for a colour of the current theme, see paint.ts.
 */
export function clay(color: string, options: THREE.MeshStandardMaterialParameters = {}) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, ...options });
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

/**
 * Joins all parts of one material into one, which looks the same and is much
 * less work to draw. Call it once everything has been added.
 */
export function fuse(root: THREE.Object3D, { moving = [], glass = false }: FuseOptions = {}) {
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const parts = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  (function collect(parent: THREE.Object3D) {
    for (const child of parent.children) {
      if (moving.includes(child)) {
        fuse(child, { moving, glass });
        continue;
      }
      if (child instanceof THREE.Mesh && (glass || !child.material.transparent)) {
        const key = `${child.material.uuid} ${child.castShadow}`;
        parts.set(key, [...(parts.get(key) ?? []), child]);
      }
      collect(child);
    }
  })(root);

  for (const meshes of parts.values()) {
    const [{ material, castShadow }] = meshes;
    if (meshes.length < 2) continue;
    const geometry = mergeGeometries(
      meshes.map((mesh) => {
        const matrix = new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld);
        const copy = mesh.geometry.clone().applyMatrix4(matrix);
        if (!("map" in material && material.map)) copy.deleteAttribute("uv");
        const index = copy.index ? Array.from(copy.index.array) : Array.from({ length: copy.attributes.position.count }, (_, i) => i);
        // A mirrored part would otherwise be inside out.
        if (matrix.determinant() < 0) index.reverse();
        return copy.setIndex(index);
      }),
    );
    for (const mesh of meshes) mesh.removeFromParent();
    add(root, geometry, material, { shadow: castShadow });
  }
}

const UP = new THREE.Vector3(0, 1, 0);

/** A straight, round piece between two points. */
export function limb(parent: THREE.Object3D, from: Vec, to: Vec, thick: number, material: THREE.Material) {
  const start = new THREE.Vector3(...from);
  const way = new THREE.Vector3(...to).sub(start);
  const mesh = add(parent, new THREE.CapsuleGeometry(thick, way.length(), 4, 10), material, {
    at: start.addScaledVector(way, 0.5).toArray(),
  });
  mesh.quaternion.setFromUnitVectors(UP, way.normalize());
}

export function ball(radius: number, detail = 32) {
  return new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.75));
}

/** A tube along a curve whose thickness changes on the way. Good for hair and tails. */
export function strand(points: Vec[], radii: number[], sides = 14, steps = 36) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const frames = curve.computeFrenetFrames(steps);
  const positions: number[] = [];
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
      if (i < steps && j < sides) {
        const a = i * (sides + 1) + j;
        const b = a + sides + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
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
