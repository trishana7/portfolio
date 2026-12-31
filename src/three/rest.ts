// 3D takes a while to prepare. In small steps, the page can still scroll and react.
import type * as THREE from "three";

/** How long one step may take, in milliseconds. */
const STEP = 10;
let started = 0;

/** Lets the browser draw and react before the next piece of work. */
export async function pause() {
  await new Promise<void>((resolve) => setTimeout(resolve));
  started = performance.now();
}

/** Pauses, but only when the work has gone on for a while. */
export async function rest() {
  if (performance.now() - started > STEP) await pause();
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
