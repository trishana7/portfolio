// Draws Who Was the Killer in 3D. The rules know nothing about this file.
import * as THREE from "three";

import { watchPace } from "@/three/pace";
import { group, softDisc } from "@/three/shapes";

import { LAMP } from "../canvas";
import type { Eye } from "../eye";
import { createPaints } from "../paints";
import type { Case, Model } from "./cases";
import type { Colors } from "./colors";
import { eyeOf, type Game, getThing } from "./engine";
import { createGuest } from "./guests";
import { buildHouse, HOUSE } from "./house";
import { createRooms } from "./rooms";
import { createThing } from "./things";

/** Lets the browser draw and react before the next piece of work. */
const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Everything for one chapter: its house, its guests and its clues. */
const FLAT: Model[] = ["letter", "torn", "note", "music", "watch"];

async function createWorld(story: Case) {
  const paints = createPaints<Colors>();
  const scene = new THREE.Scene();
  const background = new THREE.Color();
  scene.background = background;
  const above = new THREE.HemisphereLight();
  const front = new THREE.DirectionalLight();
  front.position.set(0.4, 1, 0.3);
  scene.add(above, front);

  const house = createRooms(paints, buildHouse(story.rooms), story.things);
  scene.add(house.root);
  for (const build of house.rooms) {
    build();
    await pause();
  }

  const guests = story.guests.map((guest) => createGuest(paints, guest));
  const shade = softDisc("#1e0e1a", 0.6);
  const shades = guests.map(({ root }) => {
    scene.add(root);
    const spot = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), shade);
    scene.add(spot);
    return spot;
  });

  // A light over everything that can still be found.
  const glow = softDisc(LAMP, 1).map;
  const lights = story.things.map(() => {
    const light = group(scene);
    const spark = (color: string, size: number, opacity: number) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, opacity, transparent: true, depthWrite: false }));
      sprite.scale.setScalar(size);
      light.add(sprite);
      return sprite;
    };
    return { light, wide: spark(LAMP, 34, 0.5), core: spark("#fffaf0", 9, 1) };
  });

  // What you hold is drawn on top, with its own camera, so that it never goes into a wall.
  const hands = new THREE.Scene();
  const holdAbove = new THREE.HemisphereLight("#fff6ea", "#8d7a86", 2.2);
  const holdFront = new THREE.DirectionalLight("#ffe9c8", 2.4);
  holdFront.position.set(-0.5, 0.8, 1);
  hands.add(holdAbove, holdFront);
  const holder = group(hands);
  const held = new Map(
    story.things.map(({ id, model }) => {
      const thing = createThing(paints, model);
      paints.join(thing);
      // Tall things fit above the panel. Flat things already do.
      if (!FLAT.includes(model)) {
        const size = new THREE.Box3().setFromObject(thing);
        const share = Math.min(1, 17 / (size.max.y - size.min.y));
        thing.scale.multiplyScalar(share);
        thing.position.y -= ((size.max.y + size.min.y) / 2) * share;
      }
      thing.visible = false;
      holder.add(thing);
      return [id, thing];
    }),
  );
  await pause();

  let last = 0;
  let since = 0;
  let holding: string | undefined;

  return {
    story,
    scene,
    hands,
    use(colors: Colors) {
      const { lampOff } = colors;
      // Light everywhere, light from the lamps, and light from the moon.
      paints.use(colors, [
        new THREE.Color(lampOff ? "#8b86b8" : "#d9c4c0").multiplyScalar(lampOff ? 0.46 : 0.66),
        new THREE.Color("#ffd3a1").multiplyScalar(lampOff ? 1.05 : 1.08),
        new THREE.Color("#9db4ff").multiplyScalar(lampOff ? 0.5 : 0.24),
      ]);
      house.use(colors);
      background.set(colors.dark);
      above.color.set(lampOff ? "#cbb9d6" : "#fff0df");
      above.groundColor.set(lampOff ? "#5a4664" : "#a98d86");
      above.intensity = lampOff ? 1.7 : 2.1;
      front.color.set("#ffd9a8");
      front.intensity = lampOff ? 0.9 : 1.1;
    },
    /** Puts everything where it is now. Still is for people who want less movement. */
    update(game: Game, still: boolean) {
      const { time, me, open, near, found } = game;
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      if (!still) house.update(time);
      game.people.forEach((person, i) => {
        const talking = open?.kind === "talk" && open.id === person.guest.id;
        const way = Math.atan2(me.y - person.y, me.x - person.x) - person.face;
        const aside = Math.hypot(me.x - person.x, me.y - person.y) < 230 ? Math.atan2(Math.sin(way), Math.cos(way)) : 0;
        guests[i].update(time, dt, person, aside, talking && open.says !== undefined && !still);
        shades[i].position.set(person.x, 1.3, person.y);
      });
      game.places.forEach(({ thing, at }, i) => {
        const { light, wide, core } = lights[i];
        light.visible = !found.includes(thing.id);
        const chosen = near?.kind === "thing" && near.id === thing.id;
        const beat = still ? 0 : Math.sin(time * 3 + i) * 0.12;
        light.position.set(at.x, at.z, at.y);
        wide.scale.setScalar((chosen ? 52 : 34) * (1 + beat));
        core.scale.setScalar((chosen ? 13 : 9) * (1 + beat));
      });

      const id = open?.kind === "thing" ? open.id : undefined;
      if (id !== holding) {
        holding = id;
        since = time;
        for (const [key, thing] of held) thing.visible = key === id;
      }
      if (!id) return false;
      const age = time - since;
      const rise = 1 - Math.exp(-age * 7);
      holder.position.set(0, 7.5 - (1 - rise) * 12, -46);
      holder.scale.setScalar(0.6 + rise * 0.4);
      // Flat things only swing, so that you can always read them.
      const flat = FLAT.includes(getThing(story, id).model);
      const swing = still ? 0.2 : flat ? Math.sin(age * 1.1) * 0.5 : age * 0.9 + 0.4;
      holder.rotation.set(flat ? 0 : 0.28, swing, 0);
      return true;
    },
  };
}

type World = Awaited<ReturnType<typeof createWorld>>;

export async function createScene() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.domElement.className = "block size-full";
  renderer.autoClear = false;
  // Waiting for the graphics card to report mistakes holds up the page.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  await pause();

  const camera = new THREE.PerspectiveCamera(60, 1, 2, 1600);
  const handCamera = new THREE.PerspectiveCamera(42, 1, 1, 200);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const paceOf = watchPace();
  let world: World | undefined;
  let colors: Colors | undefined;

  function applyColors(next: Colors) {
    // Painting takes a moment, so only do it for new colours.
    if (next !== colors && JSON.stringify(next) !== JSON.stringify(colors)) world?.use(next);
    colors = next;
  }

  function placeCamera(eye: Eye, width: number, height: number) {
    const flat = Math.cos(eye.pitch);
    camera.position.set(eye.x, eye.z, eye.y);
    camera.lookAt(eye.x + Math.cos(eye.face) * flat, eye.z + Math.sin(eye.pitch), eye.y + Math.sin(eye.face) * flat);
    camera.fov = THREE.MathUtils.radToDeg(eye.angle);
    camera.aspect = handCamera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Things you hold fit on a narrow screen too.
    handCamera.fov = width < height ? 62 : 42;
    handCamera.updateProjectionMatrix();
  }

  return {
    /** Whether the house of this chapter is there. */
    has: (story: Case) => world?.story === story,
    /** Builds the house of a chapter and sends it to the graphics card, so that nothing stutters later. */
    async prepare(story: Case, next: Colors) {
      if (world?.story === story) return;
      const made = await createWorld(story);
      made.use(next);
      placeCamera({ x: HOUSE.w / 2, y: HOUSE.h / 2, z: 60, face: 0, pitch: 0, angle: 1.1 }, 16, 9);
      await renderer.compileAsync(made.scene, camera);
      await renderer.compileAsync(made.hands, handCamera);
      made.scene.traverse((part) => {
        part.userData.culled = part.frustumCulled;
        part.frustumCulled = false;
      });
      renderer.setSize(64, 36, false);
      renderer.clear();
      renderer.render(made.scene, camera);
      made.scene.traverse((part) => {
        part.frustumCulled = part.userData.culled;
      });
      world = made;
      colors = next;
    },
    /** Draws the game as large as asked and returns the picture. */
    render(game: Game, next: Colors, width: number, height: number) {
      if (!world) return renderer.domElement;
      applyColors(next);
      const share = Math.min(1, 1500 / Math.max(width, height)) * paceOf();
      const wide = Math.round(width * share);
      const tall = Math.round(height * share);
      if (renderer.domElement.width !== wide || renderer.domElement.height !== tall) renderer.setSize(wide, tall, false);
      placeCamera(eyeOf(game), width, height);
      const holds = world.update(game, calm.matches);
      renderer.clear();
      renderer.render(world.scene, camera);
      if (holds) {
        renderer.clearDepth();
        renderer.render(world.hands, handCamera);
      }
      return renderer.domElement;
    },
  };
}

export type Scene = Awaited<ReturnType<typeof createScene>>;
