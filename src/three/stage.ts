import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { toggleTheme, watchTheme } from "@/lib/theme";

import { createCat } from "./cat";
import { createGirl } from "./girl";
import { createPainter } from "./paint";
import { createBooks, createLamp, createLaptop, createMoth, createMug, createPlant, createStringLights, createWindow } from "./room";
import { add, clay, ease } from "./shapes";

/** Where the middle of the desk goes on screen, and how many pixels one unit takes. */
export type Framing = { x: number; y: number; unit: number; compact?: boolean };

/** "desk" is the whole room. "hello" is only the girl and the cat. */
export type View = "desk" | "hello";

export type Stage = {
  /** Draws in this element until the returned function is called. */
  show: (host: HTMLElement, frame: (width: number, height: number) => Framing) => () => void;
};

const DISTANCE = 12;
const FACE_HEIGHT = 1.75;

// Starting 3D is slow, so it happens once. The pages take turns with one
// canvas, and each scene is kept for the next visit.
let renderer: THREE.WebGLRenderer | undefined;
const building = new Map<View, Promise<Stage>>();
const built = new Map<View, Stage>();

/** The scene, if it has been built already. */
export function readyStage(view: View) {
  return built.get(view);
}

/** Builds the scene, or waits for it. Fails if the browser cannot draw 3D. */
export function loadStage(view: View) {
  let stage = building.get(view);
  if (!stage) {
    stage = buildStage(view);
    building.set(view, stage);
    stage.then(
      (result) => built.set(view, result),
      () => building.delete(view),
    );
  }
  return stage;
}

/** Lets the browser draw and react before the next piece of work. */
function pause() {
  return new Promise<void>((resolve) => setTimeout(resolve));
}

function getRenderer() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // Waiting for the graphics card to report mistakes holds up the page.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.domElement.className = "block size-full";
  return renderer;
}

async function buildStage(view: View): Promise<Stage> {
  const renderer = getRenderer();
  const canvas = renderer.domElement;
  await pause();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
  // The camera and the room stay still. Only the girl, the cat, the moth and
  // the steam from the mug move.
  camera.position.set(0, 2.5, DISTANCE);
  camera.lookAt(0, 1.1, 0);
  camera.updateMatrixWorld();

  const sky = new THREE.HemisphereLight("#f4ecff", "#c79a8c", 1);
  const key = new THREE.DirectionalLight("#fff0e0", 1);
  key.position.set(-3.5, 5.5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -7, right: 5, top: 5, bottom: -3, near: 1, far: 20 });
  const moon = new THREE.DirectionalLight("#a9b8ff", 1);
  moon.position.set(4, 4, -3);
  const screen = new THREE.PointLight("#cdbcff", 0, 3, 1.4);
  screen.position.set(0, 0.75, 0.05);
  scene.add(sky, key, moon, screen);

  const desk = view === "desk";
  const girl = createGirl(desk ? "type" : "rest");
  await pause();
  girl.root.position.set(desk ? 0 : -0.75, 0, -1.1);
  const cat = createCat();
  cat.root.position.set(desk ? 1.5 : 1, 0, desk ? 0.1 : -0.2);
  cat.root.scale.setScalar(desk ? 0.92 : 1.05);
  scene.add(girl.root, cat.root);
  await pause();

  const lamp = createLamp();
  const moth = createMoth();
  const outside = createWindow();
  const lights = createStringLights(-1.75, 4.8);
  lights.position.set(0, 4.85, -2.7);
  const mug = createMug();
  await pause();
  if (desk) {
    const laptop = createLaptop();
    laptop.position.set(0, 0, 0.15);
    lamp.root.position.set(-1.72, 0, -0.35);
    mug.root.position.set(-1.0, 0, 0.55);
    const plant = createPlant();
    plant.position.set(-3.35, 0, -0.2);
    const books = createBooks();
    books.position.set(-5.1, 0, -0.1);
    scene.add(laptop, lamp.root, mug.root, plant, books, outside.root, lights, moth.root);

    const top = new RoundedBoxGeometry(60, 0.16, 3.4, 3, 0.04);
    add(scene, top, clay("--wood-edge"), { at: [0, -0.08, -0.35] });
    add(scene, new THREE.BoxGeometry(60, 4, 0.1), clay("--wood"), { at: [0, -2.1, 1.15] });
  } else {
    // The page draws this desk. She stands behind it, so an invisible sheet,
    // drawn after the cat and before her, hides her below the desk's edge.
    const sheet = new THREE.MeshBasicMaterial({ colorWrite: false });
    add(scene, new THREE.PlaneGeometry(20, 2), sheet, { at: [0, -1.01, 0], shadow: false }).renderOrder = 1;
    girl.root.traverse((part) => {
      part.renderOrder = 2;
    });
  }

  const painter = createPainter(scene);
  outside.repaint();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, active: false };
  const mothTarget = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const inFront = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.7);
  let frame: (width: number, height: number) => Framing;
  let power = 0;
  let clock = 0;
  let last = 0;
  let handle = 0;
  let visible = false;
  let greetAt = 0;
  let shadowsOld = false;

  function light() {
    lamp.setPower(power);
    sky.intensity = desk ? 1.15 + power * 0.95 : 2.3;
    key.intensity = desk ? 0.3 + power * 1.5 : 1.7;
    moon.intensity = desk ? 2.1 - power * 1.1 : 0.8;
    screen.intensity = desk ? 2 - power * 1.6 : 0;
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const { x, y, unit, compact } = frame(width, height);
    // Under the text there is only room for a small window.
    lights.visible = !compact;
    outside.root.scale.setScalar(compact ? 0.62 : 0.94);
    outside.root.position.set(compact ? 1.42 : 1.72, compact ? 1.9 : 2.95, -2.6);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / unit / 2 / DISTANCE));
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // Shift the picture, so that the middle of the desk lands where it should.
    const origin = new THREE.Vector3(0, 0, 0).project(camera);
    const originX = ((origin.x + 1) / 2) * width;
    const originY = ((1 - origin.y) / 2) * height;
    camera.setViewOffset(width, height, originX - x, originY - y, width, height);
    draw(0);
  }

  function draw(dt: number) {
    clock += dt;
    const dark = document.documentElement.dataset.theme === "dark";
    power = still.matches ? (dark ? 0 : 1) : ease(power, dark ? 0 : 1, 6, dt);
    light();
    painter.update(dt);

    girl.update(clock, dt || 1, pointer.active ? pointer : null);
    cat.update(clock, dt || 1);

    if (desk) {
      mug.update(clock);
      moth.flap(clock);
      if (pointer.active) {
        ray.setFromCamera(point, camera);
        ray.ray.intersectPlane(inFront, mothTarget);
      } else {
        mothTarget.set(-0.95, 2.05, 0.5);
      }
      mothTarget.x += Math.sin(clock * 1.3) * 0.24 + Math.sin(clock * 3.7) * 0.08;
      mothTarget.y += Math.cos(clock * 1.7) * 0.17 + 0.12;
      // It never covers her face.
      const away = Math.hypot(mothTarget.x, mothTarget.y - FACE_HEIGHT);
      if (away < 1.05) {
        const side = mothTarget.x < 0 ? -1 : 1;
        mothTarget.x = side * Math.max(Math.abs(mothTarget.x), 0.95);
        mothTarget.y = Math.max(mothTarget.y, FACE_HEIGHT + 0.35);
      }
      const before = moth.root.position.x;
      moth.root.position.lerp(mothTarget, dt ? 1 - Math.exp(-2.6 * dt) : 1);
      moth.root.rotation.z = dt ? THREE.MathUtils.clamp((before - moth.root.position.x) / dt / 3, -0.9, 0.9) : 0;
      moth.root.rotation.x = -0.35;
    }
    // Shadows are half of the work. Every second frame is often enough.
    shadowsOld = !dt || !shadowsOld;
    renderer.shadowMap.needsUpdate = shadowsOld;
    renderer.render(scene, camera);
  }

  function loop(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (greetAt && clock > greetAt) {
      greetAt = 0;
      girl.wave(clock);
    }
    draw(dt);
    handle = requestAnimationFrame(loop);
  }

  function update() {
    cancelAnimationFrame(handle);
    if (!visible) return;
    if (still.matches) {
      draw(0);
      return;
    }
    last = performance.now();
    handle = requestAnimationFrame(loop);
  }

  function track(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    point.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
  }

  /** What is under the pointer, of the things that react to a click. */
  function touched() {
    ray.setFromCamera(point, camera);
    return [lamp.root, cat.root, girl.root]
      .filter((thing) => thing.parent)
      .map((thing) => ({ thing, hit: ray.intersectObject(thing, true)[0] }))
      .filter(({ hit }) => hit)
      .sort((a, b) => a.hit.distance - b.hit.distance)[0]?.thing;
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    track(event);
    pointer.active = Math.abs(point.y) <= 1;
    // Measured from the girl's face, so that she looks straight at the pointer.
    const face = girl.root.position.clone().setY(FACE_HEIGHT).project(camera);
    pointer.x = THREE.MathUtils.clamp(point.x - face.x, -1, 1);
    pointer.y = THREE.MathUtils.clamp(face.y - point.y, -1, 1);
    if (event.target === canvas) {
      const thing = touched();
      canvas.style.cursor = thing ? "pointer" : "";
      if (thing === cat.root) cat.wake(clock);
    }
  }

  function onLeave() {
    pointer.active = false;
  }

  function onClick(event: MouseEvent) {
    track(event as PointerEvent);
    const thing = touched();
    if (thing === lamp.root) toggleTheme();
    if (thing === cat.root) cat.wake(clock);
    if (thing === girl.root) girl.wave(clock);
  }

  const sizes = new ResizeObserver(resize);
  const onScreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });

  // The graphics card prepares the materials while the page stays usable.
  light();
  await renderer.compileAsync(scene, camera);

  return {
    show(host, framing) {
      frame = framing;
      power = document.documentElement.dataset.theme === "dark" ? 0 : 1;
      greetAt = clock + 0.9;
      pointer.active = false;
      host.append(canvas);
      // The theme may have changed while another page was open.
      painter.mix();
      painter.update(0);
      outside.repaint();
      resize();

      const unwatch = watchTheme(() => {
        painter.mix();
        outside.repaint();
        if (still.matches) draw(0);
      });
      sizes.observe(canvas);
      onScreen.observe(canvas);
      still.addEventListener("change", update);
      window.addEventListener("pointermove", onPointerMove);
      document.documentElement.addEventListener("pointerleave", onLeave);
      canvas.addEventListener("click", onClick);

      return () => {
        visible = false;
        cancelAnimationFrame(handle);
        sizes.disconnect();
        onScreen.disconnect();
        unwatch();
        still.removeEventListener("change", update);
        window.removeEventListener("pointermove", onPointerMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        canvas.removeEventListener("click", onClick);
        canvas.style.cursor = "";
        // The next page may already have taken the canvas.
        if (canvas.parentElement === host) canvas.remove();
      };
    },
  };
}
