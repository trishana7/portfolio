// Draws Who Was the Killer in 3D. The rules know nothing about this file.
import * as THREE from "three";

import { createEcho, createMirror, IN_MIRROR, type Mirror } from "@/three/mirror";
import { watchPace } from "@/three/pace";
import { caughtUp, pause, rest } from "@/three/rest";
import { group, softDisc } from "@/three/shapes";
import { createSurfaces, type Surface, type Surfaces } from "@/three/surfaces";

import { LAMP } from "../canvas";
import type { Eye } from "../eye";
import { createPaints } from "../paints";
import type { Case, Look, Model } from "./cases";
import type { Colors } from "./colors";
import { EYES, eyeOf, type Game, getThing } from "./engine";
import { createGuest } from "./guests";
import { buildHouse, canSee, DEEP, DOOR, HALL, HOUSE, type House, inSight, roomAt, type RoomName, THICK } from "./house";
import { createRooms, type Glass } from "./rooms";
import { createThing } from "./things";

const FLAT: Model[] = ["letter", "torn", "note", "music", "watch"];
const MADE_OF: Surface[] = [
  "plain", "plaster", "wallpaper", "wood", "board", "tile", "marble", "cloth", "knit", "rug", "leather", "leaf", "metal", "paper", "skin", "hair",
];
/** Only drawn in mirrors on a wall: you. */
const IN_GLASS = 2;
/** What you look like there. */
const YOU: Look = { skin: "#e3a87f", cut: "bob", hair: "black", coat: "plum", wears: "a hat" };

/** The rooms that a mirror on a wall shows. Eye is where you seem to be behind it. */
function inGlass(house: House, { own, corners }: Glass, eye: THREE.Vector3) {
  const names = new Set<RoomName>([own, "hall"]);
  if (own !== "hall") return names;
  const [from, to] = [Math.min(...corners.map(({ x }) => x)), Math.max(...corners.map(({ x }) => x))];
  const wall = corners[0].z;
  const across = wall > HOUSE.h / 2 ? DEEP + THICK : DEEP + THICK + HALL;
  const share = (across - eye.z) / (wall - eye.z);
  for (const { name, x, w, y } of house.rooms) {
    if (name === "hall" || y > HOUSE.h / 2 === wall > HOUSE.h / 2) continue;
    const [left, right] = [from, to].map((at) => eye.x + (at - eye.x) * share);
    if (right > x + (w - DOOR.wide) / 2 && left < x + (w + DOOR.wide) / 2) names.add(name);
  }
  return names;
}

/** Everything for one chapter: its house, its guests and its clues. */
async function createWorld(story: Case, surfaces: Surfaces, floor: Mirror) {
  // What brass and glazing show of the house, outside of the light of a room.
  const around = { value: ["#4a3230", "#8a6c66", "#e8d2ba"].map((color) => new THREE.Color(color)) };
  // For guests in the floor: light from above, from below and from the lamps.
  const soft = { value: ["#ffffff", "#ffffff", "#ffffff"].map((color) => new THREE.Color(color)) };
  const paints = createPaints<Colors>({ place: { surfaces, around, mirror: floor }, echo: createEcho({ light: soft }) });
  /** Light everywhere, light from the lamps, and light from the moon. */
  const light = { value: [0, 1, 2].map(() => new THREE.Color()) };
  const scene = new THREE.Scene();
  const background = new THREE.Color();
  scene.background = background;
  const above = new THREE.HemisphereLight();
  const front = new THREE.DirectionalLight();
  front.position.set(0.4, 1, 0.3);
  scene.add(above, front);
  // Mirrors count the lights too. With another number, every material would be prepared twice.
  for (const light of [above, front]) light.layers.enable(IN_MIRROR);

  const plan = buildHouse(story.rooms);
  const house = createRooms(paints, plan, story.things, light);
  scene.add(house.root);
  await house.build(rest);

  const guests: ReturnType<typeof createGuest>[] = [];
  for (const guest of story.guests) {
    guests.push(createGuest(paints, guest));
    await pause();
  }
  const you = createGuest(paints, YOU);
  you.root.traverse((part) => {
    if (part.layers.mask === 1 << IN_MIRROR) part.visible = false;
    else part.layers.set(IN_GLASS);
  });
  scene.add(you.root);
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
      sprite.layers.enable(IN_MIRROR);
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

  /** Shows these rooms, and the guests who are in them. */
  function show(names: Set<RoomName>, eye: THREE.Vector3) {
    house.show(names, eye);
    story.guests.forEach(({ room }, i) => {
      guests[i].root.visible = shades[i].visible = names.has(room);
    });
  }

  return {
    story,
    plan,
    scene,
    hands,
    glasses: house.glasses,
    show,
    use(colors: Colors) {
      const { lampOff } = colors;
      const [everywhere, lamp, moon] = light.value;
      everywhere.set(lampOff ? "#8b86b8" : "#d9c4c0").multiplyScalar(lampOff ? 0.46 : 0.66);
      lamp.set("#ffd3a1").multiplyScalar(lampOff ? 1.05 : 1.08);
      moon.set("#9db4ff").multiplyScalar(lampOff ? 0.5 : 0.24);
      paints.use(colors);
      house.use(colors);
      background.set(colors.dark);
      above.color.set(lampOff ? "#cbb9d6" : "#fff0df");
      above.groundColor.set(lampOff ? "#5a4664" : "#a98d86");
      above.intensity = lampOff ? 1.7 : 2.1;
      front.color.set("#ffd9a8");
      front.intensity = lampOff ? 0.9 : 1.1;
      // The same light for guests in the floor, but as colours alone.
      const [top, below, side] = soft.value;
      top.copy(above.color).multiplyScalar(above.intensity / Math.PI);
      below.copy(above.groundColor).multiplyScalar(above.intensity / Math.PI);
      side.copy(front.color).multiplyScalar(front.intensity / Math.PI);
    },
    /** Puts everything where it is now. Still is for people who want less movement. */
    update(game: Game, still: boolean, names: Set<RoomName>) {
      const { time, me, open, near, found } = game;
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      if (!still) house.update(time);
      you.update(time, dt, { ...me, face: game.face }, 0, false);
      game.people.forEach((person, i) => {
        const talking = open?.kind === "talk" && open.id === person.guest.id;
        const way = Math.atan2(me.y - person.y, me.x - person.x) - person.face;
        const aside = Math.hypot(me.x - person.x, me.y - person.y) < 230 ? Math.atan2(Math.sin(way), Math.cos(way)) : 0;
        guests[i].update(time, dt, person, aside, talking && open.says !== undefined && !still);
        shades[i].position.set(person.x, 1.3, person.y);
      });
      game.places.forEach(({ thing, at }, i) => {
        const { light, wide, core } = lights[i];
        light.visible = !found.includes(thing.id) && names.has(roomAt(plan, at).name);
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

  const surfaces = await createSurfaces(renderer, MADE_OF);
  const floor = createMirror({ soft: true });
  floor.layers.set(IN_MIRROR);
  const ground = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  /** One picture for each mirror on a wall. */
  const panes = new Map<Glass, Mirror>();
  const frustum = new THREE.Frustum();
  const seen = new THREE.Matrix4();
  const middle = new THREE.Vector3();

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
    camera.updateMatrixWorld();
  }

  function paneOf(glass: Glass) {
    const pane = panes.get(glass) ?? createMirror({ samples: 4 });
    if (!panes.has(glass)) {
      pane.layers.set(0);
      pane.layers.enable(IN_GLASS);
      const { uniforms } = glass.mesh.material;
      uniforms.picture.value = pane.texture;
      uniforms.matrix.value = pane.matrix;
      panes.set(glass, pane);
    }
    return pane;
  }

  /** Draws what the floor and the mirrors show, before the house itself. */
  function drawMirrors(world: World, names: Set<RoomName>, wide: number, tall: number) {
    floor.aim(camera, ground, up);
    floor.draw(renderer, world.scene, Math.ceil(wide / 2), Math.ceil(tall / 2));

    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const glass of world.glasses) {
      const { own, mesh, corners, facing } = glass;
      middle.setFromMatrixPosition(mesh.matrixWorld);
      const eye = camera.position;
      if (!names.has(own) || facing.dot(middle) > facing.dot(eye) || !frustum.intersectsObject(mesh)) continue;
      if (!canSee(world.plan, { x: eye.x, y: eye.z }, { x: middle.x + facing.x * 8, y: middle.z + facing.z * 8 })) continue;
      const pane = paneOf(glass);
      pane.aim(camera, middle, facing);
      // Only the part of the picture that the mirror shows is drawn.
      const spots = corners.map((corner) => {
        const { x, y, z, w } = new THREE.Vector4(...corner.toArray(), 1).applyMatrix4(pane.matrix);
        return z > 0 && w > 0 ? [x / w, y / w] : [NaN, NaN];
      });
      const close = spots.some(([x]) => Number.isNaN(x));
      const [left, right] = close ? [0, 1] : [Math.min(...spots.map(([x]) => x)), Math.max(...spots.map(([x]) => x))];
      const [low, high] = close ? [0, 1] : [Math.min(...spots.map(([, y]) => y)), Math.max(...spots.map(([, y]) => y))];
      const { scissor } = pane.target;
      pane.target.scissorTest = true;
      scissor.x = Math.max(0, Math.floor(left * wide) - 2);
      scissor.y = Math.max(0, Math.floor(low * tall) - 2);
      scissor.z = Math.min(wide, Math.ceil(right * wide) + 2) - scissor.x;
      scissor.w = Math.min(tall, Math.ceil(high * tall) + 2) - scissor.y;
      if (scissor.z <= 0 || scissor.w <= 0) continue;
      const kept = scissor.clone();
      world.show(inGlass(world.plan, glass, pane.eye.position), eye);
      // The floor in the mirror does not mirror anything itself, and neither does the mirror.
      const { x } = floor.size;
      floor.size.x = 0;
      mesh.visible = false;
      if (pane.target.width !== wide || pane.target.height !== tall) {
        pane.target.setSize(wide, tall);
        scissor.copy(kept);
      }
      pane.draw(renderer, world.scene, wide, tall);
      mesh.visible = true;
      floor.size.x = x;
      world.show(names, eye);
    }
  }

  return {
    /** Whether the house of this chapter is there. */
    has: (story: Case) => world?.story === story,
    /** Builds the house of a chapter and sends it to the graphics card, so that nothing stutters later. */
    async prepare(story: Case, next: Colors) {
      if (world?.story === story) return;
      const made = await createWorld(story, surfaces, floor);
      made.use(next);
      for (const glass of made.glasses) paneOf(glass);
      placeCamera({ x: HOUSE.w / 2, y: HOUSE.h / 2, z: EYES, face: 0, pitch: 0, angle: 1.1 }, 16, 9);
      await renderer.compileAsync(made.scene, camera);
      await renderer.compileAsync(made.hands, handCamera);
      // Mirrors keep more shades than a screen, so they need their own programs.
      renderer.setRenderTarget(floor.target);
      const compiled = renderer.compileAsync(made.scene, camera);
      renderer.setRenderTarget(null);
      await compiled;
      made.scene.traverse((part) => {
        part.userData.culled = part.frustumCulled;
        part.frustumCulled = false;
      });
      renderer.setSize(64, 36, false);
      floor.aim(camera, ground, up);
      floor.draw(renderer, made.scene, 32, 18);
      renderer.clear();
      renderer.render(made.scene, camera);
      made.scene.traverse((part) => {
        part.frustumCulled = part.userData.culled;
      });
      await caughtUp(renderer);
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
      const eye = eyeOf(game);
      placeCamera(eye, width, height);
      const names = inSight(world.plan, eye, eye.face, Math.atan(Math.tan(eye.angle / 2) * camera.aspect) + 0.06);
      const holds = world.update(game, calm.matches, names);
      world.show(names, camera.position);
      drawMirrors(world, names, wide, tall);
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
