// 3D takes a while to prepare. In small steps, the page can still scroll and react.
import * as THREE from "three";

/** How long one step may take, in milliseconds. */
const STEP = 10;
let started = 0;

const turns: (() => void)[] = [];
let door: MessageChannel | undefined;

/**
 * Lets the browser draw and react before the next piece of work. A timer would wait at least
 * four milliseconds every time, which adds up to most of a second. A message comes at once.
 */
export async function pause() {
  if (!door) {
    door = new MessageChannel();
    door.port1.onmessage = () => turns.shift()?.();
  }
  await new Promise<void>((resolve) => {
    turns.push(resolve);
    door?.port2.postMessage(0);
  });
  started = performance.now();
}

/** Pauses, but only when the work has gone on for a while. */
export async function rest() {
  if (performance.now() - started > STEP) await pause();
}

/**
 * Starts with the shaders of a part, which the graphics card prepares on the side. What a mirror
 * shows needs its own, because it keeps more shades than a screen.
 */
export function startShaders(renderer: THREE.WebGLRenderer, part: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene, mirror: { target: THREE.WebGLRenderTarget; shows: THREE.Layers }) {
  renderer.compile(part, camera, scene);
  const shown = new Map<string, THREE.Object3D>();
  part.traverse((shape) => {
    if (!(shape instanceof THREE.Mesh || shape instanceof THREE.Sprite) || !shape.layers.test(mirror.shows)) return;
    shown.set(`${shape.material.uuid} ${shape instanceof THREE.InstancedMesh}`, shape);
  });
  renderer.setRenderTarget(mirror.target);
  for (const shape of shown.values()) renderer.compile(shape, camera, scene);
  renderer.setRenderTarget(null);
}

/** Waits until every shader can be used. Drawing with one sooner would stop the page. */
export async function allReady(renderer: THREE.WebGLRenderer) {
  for (let i = 0; i < 1500 && renderer.info.programs?.some((program) => !(program as unknown as { isReady(): boolean }).isReady()); i++) {
    await new Promise((resolve) => setTimeout(resolve, 4));
  }
  started = performance.now();
}

/** Waits until the graphics card has done its work. Giving a canvas its size sooner would stop the page. */
export async function caughtUp(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!done) return;
  gl.flush();
  // It never signals if the browser took the graphics card away.
  for (let i = 0; i < 200 && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED; i++) {
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  gl.deleteSync(done);
}

/**
 * Draws one part after the other, which sends each of them to the graphics card.
 * Lights stay on, as every material would be prepared again for another number of them.
 */
export async function sendInParts(parts: THREE.Object3D[], draw: () => void) {
  const shapes: { shape: THREE.Object3D; part: THREE.Object3D; shown: boolean }[] = [];
  for (const part of parts) {
    part.traverse((shape) => {
      if ("isMesh" in shape) shapes.push({ shape, part, shown: shape.visible });
    });
  }
  for (const now of parts) {
    for (const { shape, part, shown } of shapes) shape.visible = shown && part === now;
    draw();
    for (const { shape, shown } of shapes) shape.visible = shown;
    await rest();
  }
}
