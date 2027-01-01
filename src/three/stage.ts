import * as THREE from "three";

import { toggleTheme, watchTheme } from "@/lib/theme";

import { createCat } from "./cat";
import { createGirl } from "./girl";
import { dress } from "./dress";
import { createMirror } from "./mirror";
import { watchPace } from "./pace";
import { createPainter } from "./paint";
import { caughtUp, pause, rest, sendInParts } from "./rest";
import { createBooks, createDesk, createLamp, createLaptop, createMoth, createMug, createPlant, createStringLights, createWindow } from "./room";
import { add, ease } from "./shapes";
import { createSurfaces, type Surface, type Surfaces } from "./surfaces";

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
/** A simple graphics card can draw this many 60 times a second. */
const MANY_DOTS = 2_200_000;
const MADE_OF: Surface[] = ["plain", "plaster", "wood", "cloth", "knit", "rug", "leather", "stone", "leaf", "metal", "paper", "skin", "hair", "fur"];
const UP = new THREE.Vector3(0, 1, 0);
const MIDDLE = new THREE.Vector3();

// Starting 3D is slow, so it happens once. The pages take turns with one
// canvas, and each scene is kept for the next visit.
let renderer: THREE.WebGLRenderer | undefined;
let surfaces: Promise<Surfaces> | undefined;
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
  surfaces ??= createSurfaces(renderer, MADE_OF);
  const sheets = await surfaces;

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
  const girl = await createGirl(desk ? "type" : "rest");
  girl.root.position.set(desk ? 0 : -0.75, 0, -1.1);
  const cat = await createCat();
  cat.root.position.set(desk ? 1.5 : 1, 0, desk ? 0.1 : -0.2);
  cat.root.scale.setScalar(desk ? 0.92 : 1.05);
  scene.add(girl.root, cat.root);
  await rest();

  const lamp = createLamp();
  await rest();
  const moth = createMoth();
  const outside = createWindow();
  await pause();
  const lights = createStringLights(-1.75, 4.8);
  lights.position.set(0, 4.85, -2.7);
  const mug = createMug();
  await rest();
  const table = createDesk();
  await rest();
  if (desk) {
    const laptop = createLaptop();
    await rest();
    laptop.position.set(0, 0, 0.15);
    lamp.root.position.set(-1.72, 0, -0.35);
    mug.root.position.set(-1.0, 0, 0.55);
    const plant = createPlant();
    plant.position.set(-3.35, 0, -0.2);
    await rest();
    const books = createBooks();
    books.position.set(-5.1, 0, -0.1);
    scene.add(laptop, lamp.root, mug.root, plant, books, outside.root, lights, moth.root, table.root);
  } else {
    // The page draws this desk. She stands behind it, so an invisible sheet,
    // drawn after the cat and before her, hides her below the desk's edge.
    const sheet = new THREE.MeshBasicMaterial({ colorWrite: false });
    add(scene, new THREE.PlaneGeometry(20, 2), sheet, { at: [0, -1.01, 0], shadow: false }).renderOrder = 1;
    girl.root.traverse((part) => {
      part.renderOrder = 2;
    });
  }

  // Every surface, and a polished top that shows what stands on it.
  const mirror = createMirror({ soft: true });
  /** What shiny things show of the room: the desk, the wall and what is above. */
  const around = { value: [0, 1, 2].map(() => new THREE.Color()) };
  const walls = [0, 1, 2].map(() => new THREE.Color());
  const fade = { value: 0 };
  const seen = new Set<THREE.Material>();
  scene.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || seen.has(part.material)) return;
    seen.add(part.material);
    const { made } = part.material.userData;
    if (made) dress(part.material, { surfaces: sheets, around, ...(part.material === table.top ? { mirror } : { fade }) }, { made });
  });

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
  let turn = 0;
  const paceOf = watchPace();
  let pace = 1;

  function light() {
    lamp.setPower(power);
    sky.intensity = desk ? 1.15 + power * 0.95 : 2.3;
    key.intensity = desk ? 0.3 + power * 1.5 : 1.7;
    moon.intensity = desk ? 2.1 - power * 1.1 : 0.8;
    screen.intensity = desk ? 2 - power * 1.6 : 0;
    const bright = desk ? 0.5 + power * 0.5 : 1;
    around.value.forEach((color, i) => color.copy(walls[i]).multiplyScalar(bright));
  }

  /** The colours of the wall behind, from the page. */
  function matchWalls(host: HTMLElement) {
    const style = getComputedStyle(host);
    ["--wood", "--wall-low", "--wall-top"].forEach((name, i) => walls[i].set(style.getPropertyValue(name).trim() || "#71537c"));
  }

  /** Draws the room as the top of the desk shows it. */
  function drawMirror(width: number, height: number) {
    const { visible } = table.root;
    mirror.aim(camera, MIDDLE, UP);
    table.root.visible = false;
    scene.background = around.value[1];
    fade.value = 0.62;
    mirror.draw(renderer, scene, Math.ceil(width / 2), Math.ceil(height / 2));
    fade.value = 0;
    scene.background = null;
    table.root.visible = visible;
  }

  /** How many dots to draw for each pixel of the page. With fewer than the screen has, she looks blurred. */
  function sharpness(width: number, height: number) {
    const screen = window.devicePixelRatio || 1;
    // The small picture is quick to draw, so it gets some more on simple screens.
    if (!desk && screen < 1.5 && pace === 1) return screen * 1.5;
    // Slow computers only draw fewer on very large screens, and on phones, which have more than anyone can see.
    const least = Math.min(screen, 1.5, Math.sqrt(MANY_DOTS / (width * height)));
    return Math.max(least, Math.min(screen, 2) * pace);
  }

  function fit() {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const { x, y, unit, compact } = frame(width, height);
    // Under the text there is only room for a small window.
    lights.visible = !compact;
    outside.root.scale.setScalar(compact ? 0.62 : 0.94);
    outside.root.position.set(compact ? 1.42 : 1.72, compact ? 1.9 : 2.95, -2.6);
    // The browser puts the edges on whole dots. Any other size would be stretched a little, and blurred.
    const sharp = sharpness(width, height);
    const dots = (from: number, long: number) => Math.round((from + long) * sharp) - Math.round(from * sharp);
    renderer.setSize(dots(left + window.scrollX, width), dots(top + window.scrollY, height), false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / unit / 2 / DISTANCE));
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // Shift the picture, so that the middle of the desk lands where it should.
    const origin = new THREE.Vector3(0, 0, 0).project(camera);
    const originX = ((origin.x + 1) / 2) * width;
    const originY = ((1 - origin.y) / 2) * height;
    camera.setViewOffset(width, height, originX - x, originY - y, width, height);
  }

  function resize() {
    fit();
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
    // Shadows and the mirror are half of the work, so they take turns. Slow computers do them less often.
    const turns = pace < 1 ? 4 : 2;
    turn = (turn + 1) % turns;
    renderer.shadowMap.needsUpdate = !dt || turn === 0;
    if (desk && (!dt || turn === turns / 2)) drawMirror(canvas.width, canvas.height);
    renderer.render(scene, camera);
  }

  function loop(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (greetAt && clock > greetAt) {
      greetAt = 0;
      girl.wave(clock);
    }
    const before = pace;
    pace = paceOf();
    if (pace !== before) fit();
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
  const ready = [renderer.compileAsync(scene, camera)];
  if (desk) {
    await pause();
    // The mirror keeps more shades than a screen, so it needs its own programs.
    renderer.setRenderTarget(mirror.target);
    ready.push(renderer.compileAsync(scene, camera));
    renderer.setRenderTarget(null);
  }
  await Promise.all(ready);
  // From further back, everything is in sight. Only one dot is drawn, as another
  // page may still show its picture.
  camera.fov = 80;
  camera.updateProjectionMatrix();
  await pause();
  await sendInParts(
    scene.children.filter((part) => !(part instanceof THREE.Light)),
    () => {
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      if (desk) drawMirror(16, 16);
    },
  );
  await caughtUp(renderer);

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
      matchWalls(host);
      resize();

      const unwatch = watchTheme(() => {
        painter.mix();
        outside.repaint();
        matchWalls(host);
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
