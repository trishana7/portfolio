// Draws Last One Standing in 3D. The rules know nothing about this file.
import * as THREE from "three";

import { createEcho, createMirror, IN_MIRROR } from "@/three/mirror";
import { watchPace } from "@/three/pace";
import { allReady, caughtUp, pause, rest, sendInParts, startShaders } from "@/three/rest";
import { softDisc } from "@/three/shapes";
import { createSurfaces, type Surface } from "@/three/surfaces";

import { LAMP } from "../canvas";
import { createPaints, smallParts } from "../paints";
import { DROP_TIME, type Fighter, type Game, type Loot, you } from "./engine";
import { createIsland, SKY_ONLY } from "./island";
import { toWater, WATER } from "./land";
import { bushes, MAP } from "./map";
import { createHands, createLoot, createParachute, createPerson } from "./people";
import type { Sight } from "./plants";
import type { Scenery } from "./scenery";
import { type Eye, eyeOf, fallHeight } from "./view";

const MAX_SHOTS = 160;
const MAX_PUFFS = 320;
const MAX_SPOTS = 60;
const LOOT_SIGHT = 1000;
const PERSON_SIGHT = 1500;
/** Within this, people and loot show their smallest parts. */
const CLOSE = 380;
/** This close to the water, you see the island in it. From further away, only the sky. */
const WATER_SIGHT = 480;
const MADE_OF: Surface[] = [
  "plain", "plaster", "wood", "cloth", "knit", "rug", "leather", "stone", "block", "brick", "roof", "bark", "leaves", "leaf", "metal", "skin", "hair",
  "grass", "earth", "water",
];

export async function createScene() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.domElement.className = "block size-full";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Nothing on the island moves, so its shadows are drawn once. People get a soft spot instead.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  // Waiting for the graphics card to report mistakes holds up the page.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  await pause();

  const scene = new THREE.Scene();
  const background = new THREE.Color();
  const fog = new THREE.Fog("#000000", 700, 3000);
  scene.background = background;
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(58, 1, 3, 5200);
  scene.add(camera);

  const surfaces = await createSurfaces(renderer, MADE_OF);
  const mirror = createMirror();
  const waterline = new THREE.Vector3(0, WATER, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const toSun = new THREE.Vector3(0.5, 0.74, 0.45).normalize();
  /** The light of the sky, of the ground and of the sun, for what the water shows. */
  const light = { value: [0, 1, 2].map(() => new THREE.Color()) };
  /** What metal shows of the island: the ground, the haze and the sky. */
  const around = { value: [0, 1, 2].map(() => new THREE.Color()) };
  const paints = createPaints<Scenery>({ place: { surfaces, around }, echo: createEcho({ light, sun: toSun, fog: true }) });
  const above = new THREE.HemisphereLight("#fff3e6", "#8d8a78", 2);
  const sun = new THREE.DirectionalLight("#ffe2bd", 2);
  // The mirror counts the lights too. With another number, every material would be prepared twice.
  for (const each of [above, sun]) {
    each.layers.enable(IN_MIRROR);
    each.layers.enable(SKY_ONLY);
  }
  sun.castShadow = true;
  const sharp = matchMedia("(pointer: fine)").matches ? 4096 : 2048;
  sun.shadow.mapSize.set(sharp, sharp);
  sun.shadow.normalBias = 1.5;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -1400, right: 1400, top: 1300, bottom: -1300, near: 100, far: 4200 });
  sun.target.position.set(MAP / 2, 0, MAP / 2);
  sun.position.copy(sun.target.position).addScaledVector(toSun, 2200);
  scene.add(above, sun, sun.target);

  const shows = new THREE.Layers();
  shows.set(IN_MIRROR);
  shows.enable(SKY_ONLY);
  /** Starts with the shaders of a part while the next ones are still being built. */
  const getReady = (part: THREE.Object3D) => startShaders(renderer, part, camera, scene, { target: mirror.target, shows });

  const island = await createIsland(paints, { surfaces, mirror, light, sun: toSun, ready: getReady });
  scene.add(island.root);
  await rest();

  const people: ReturnType<typeof createPerson>[] = [];
  for (let id = 0; id < 12; id++) {
    people.push(createPerson(paints, id));
    scene.add(people[id].root);
    if (id === 0) getReady(people[id].root);
    await rest();
  }
  const parachute = createParachute(paints);
  scene.add(parachute);

  const hands = createHands(paints);
  hands.root.position.set(5, -5.6, -17);
  hands.root.rotation.y = Math.PI / 2;
  hands.root.scale.setScalar(0.5);
  hands.root.traverse((part) => {
    if (part.layers.mask === 1 << IN_MIRROR) part.visible = false;
  });
  camera.add(hands.root);

  const shots = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ fog: false }),
    MAX_SHOTS,
  );
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), MAX_PUFFS);
  for (const mesh of [shots, puffs]) {
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new THREE.Color("#ffffff"));
    scene.add(mesh);
  }

  const spots = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    softDisc("#1e0e1a", 0.62),
    MAX_SPOTS,
  );
  spots.frustumCulled = false;
  scene.add(spots);

  // The storm is a high wall that fades out towards the sky.
  const veil = document.createElement("canvas");
  veil.width = 1;
  veil.height = 128;
  const ctx = veil.getContext("2d");
  if (ctx) {
    const fade = ctx.createLinearGradient(0, 0, 0, 128);
    fade.addColorStop(0, "rgba(255,255,255,0)");
    fade.addColorStop(0.7, "rgba(255,255,255,.5)");
    fade.addColorStop(1, "rgba(255,255,255,.95)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 1, 128);
  }
  const wall = paints.glow((p) => p.stormWall, {
    map: new THREE.CanvasTexture(veil),
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    forceSinglePass: true,
  });
  const storm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 620, 120, 1, true).translate(0, 306, 0), wall);
  storm.layers.enable(IN_MIRROR);
  scene.add(storm);

  const kinds = ["shotgun", "rifle", "health"] as const;
  type Thing = ReturnType<typeof createLoot>;
  const loot: Record<Loot["kind"], (Thing & { small: THREE.Object3D[] })[]> = { shotgun: [], rifle: [], health: [] };
  for (const kind of kinds) {
    const first = createLoot(paints, kind);
    // The others are copies that share its shapes.
    const place = first.root.children.indexOf(first.item);
    for (let i = 0; i < 14; i++) {
      const root = i ? first.root.clone() : first.root;
      loot[kind].push({ root, item: root.children[place] as Thing["item"], small: smallParts(root) });
      scene.add(root);
    }
  }
  const spot = new THREE.Object3D();
  const color = new THREE.Color();
  let colors: Scenery | undefined;
  let clock = 0;

  function applyColors(next: Scenery) {
    colors = next;
    paints.use(next);
    background.set(next.sky[0]);
    fog.color.set(next.haze);
    above.color.set(next.lampOff ? "#a9b6ee" : "#fff1e2");
    above.groundColor.set(next.lampOff ? "#6d6a94" : "#d9bfae");
    above.intensity = next.lampOff ? 2.5 : 2.5;
    sun.color.set(next.lampOff ? "#b9c6ff" : "#ffdcb0");
    sun.intensity = next.lampOff ? 1.6 : 2;
    const [top, below, side] = light.value;
    top.copy(above.color).multiplyScalar(above.intensity / Math.PI);
    below.copy(above.groundColor).multiplyScalar(above.intensity / Math.PI);
    side.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
    around.value[0].set(next.grass).multiplyScalar(0.55);
    around.value[1].set(next.haze);
    around.value[2].set(next.sky[1]);
    island.use(next);
  }

  function placeLoot(game: Game) {
    const me = you(game);
    const used = { shotgun: 0, rifle: 0, health: 0 };
    for (const { x, y, kind } of game.loot) {
      const away = Math.hypot(x - me.x, y - me.y);
      if (away > LOOT_SIGHT) continue;
      const thing = loot[kind][used[kind]];
      if (!thing) continue;
      used[kind] += 1;
      thing.root.visible = true;
      for (const part of thing.small) part.visible = away < CLOSE;
      thing.root.position.set(x, 0, y);
      thing.item.rotation.y = game.time * 1.1 + x;
      thing.item.position.y = 25 + Math.sin(game.time * 2.4 + y) * 2;
    }
    for (const kind of kinds) {
      loot[kind].forEach(({ root }, i) => {
        if (i >= used[kind]) root.visible = false;
      });
    }
  }

  function placeShots(game: Game) {
    const count = Math.min(MAX_SHOTS, game.shots.length);
    for (let i = 0; i < count; i++) {
      const { x, y, z, vx, vy, vz, by } = game.shots[i];
      const long = by === 0 ? 34 : 46;
      const speed = Math.hypot(vx, vy, vz);
      spot.position.set(x - (vx / speed) * long * 0.5, z - (vz / speed) * long * 0.5, y - (vy / speed) * long * 0.5);
      spot.lookAt(x + vx, z + vz, y + vy);
      spot.scale.set(1.5, 1.5, long);
      spot.updateMatrix();
      shots.setMatrixAt(i, spot.matrix);
      shots.setColorAt(i, color.set(by === 0 ? "#fff3c8" : "#ff9d8c"));
    }
    shots.count = count;
    shots.instanceMatrix.needsUpdate = true;
    if (shots.instanceColor) shots.instanceColor.needsUpdate = true;
  }

  function placeSpots(game: Game, high: number) {
    let count = 0;
    spot.rotation.set(0, 0, 0);
    const put = ({ x, y }: { x: number; y: number }, size: number) => {
      if (count >= MAX_SPOTS) return;
      spot.position.set(x, 0.7, y);
      spot.scale.set(size, 1, size);
      spot.updateMatrix();
      spots.setMatrixAt(count, spot.matrix);
      count += 1;
    };
    for (const fighter of game.fighters) if (!fighter.out) put(fighter, fighter.id === 0 ? 21 + high * 0.05 : 21);
    for (const item of game.loot) put(item, 25);
    spots.count = count;
    spots.instanceMatrix.needsUpdate = true;
  }

  function placePuffs(game: Game) {
    let count = 0;
    spot.rotation.set(0, 0, 0);
    for (const { x, y, z, kind, size, age } of game.puffs) {
      const grown = age / (kind === "out" ? 0.6 : 0.25);
      const lumps = kind === "out" ? 14 : 6;
      for (let i = 0; i < lumps && count < MAX_PUFFS; i++) {
        const turn = i * 2.4 + size;
        const high = 1 - ((i + 0.5) / lumps) * 2;
        const far = size * (0.25 + grown * 0.8);
        const flat = Math.sqrt(1 - high * high) * far;
        spot.position.set(x + Math.cos(turn) * flat, Math.max(2, z + high * far), y + Math.sin(turn) * flat);
        spot.scale.setScalar(size * 0.34 * (1 - grown));
        spot.updateMatrix();
        puffs.setMatrixAt(count, spot.matrix);
        puffs.setColorAt(count, color.set(kind === "spark" ? LAMP : "#fffaf4"));
        count += 1;
      }
    }
    puffs.count = count;
    puffs.instanceMatrix.needsUpdate = true;
    if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
  }

  function placeCamera(eye: Eye, width: number, height: number) {
    const flat = Math.cos(eye.pitch);
    camera.position.set(eye.x, eye.z, eye.y);
    camera.lookAt(
      eye.x + Math.cos(eye.face) * flat,
      eye.z + Math.sin(eye.pitch),
      eye.y + Math.sin(eye.face) * flat,
    );
    camera.fov = THREE.MathUtils.radToDeg(eye.angle);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    island.sky.position.set(eye.x, 0, eye.y);
  }

  /** Draws what the water shows, before the island itself. */
  function drawMirror(near: boolean, wide: number, tall: number) {
    mirror.layers.set(near ? IN_MIRROR : SKY_ONLY);
    mirror.aim(camera, waterline, up);
    mirror.draw(renderer, scene, Math.ceil(wide / 2), Math.ceil(tall / 2));
  }

  function update(game: Game, eye: Eye) {
    const me = you(game);
    const dt = Math.min(0.05, Math.max(0, game.time - clock));
    clock = game.time;
    const high = fallHeight(game);
    const close = eye.away < 34;

    game.fighters.forEach((fighter: Fighter, id) => {
      const person = people[id];
      const other = fighter.target === undefined ? undefined : game.fighters[fighter.target];
      person.update(fighter, dt, id === 0 ? game.pitch : 0, id === 0 ? high : 0);
      const away = Math.hypot(fighter.x - me.x, fighter.y - me.y);
      const far = away > PERSON_SIGHT;
      person.detail(away < CLOSE);
      if (fighter.out || far || (id === 0 && close)) person.root.visible = false;
      else if (other && other.id === 0) person.root.rotation.y = -Math.atan2(me.y - fighter.y, me.x - fighter.x);
    });
    hands.root.visible = close && !me.out && high === 0;
    hands.update(me);

    const left = Math.max(0, 1 - game.dropped / DROP_TIME);
    parachute.visible = left > 0;
    parachute.position.set(me.x, high, me.y);
    parachute.scale.setScalar(Math.min(1, left * 9));
    parachute.rotation.set(Math.sin(game.time * 1.6) * 0.06, 0, Math.sin(game.time * 1.1) * 0.07);

    island.hideIn(bushes.find((bush) => Math.hypot(bush.x - me.x, bush.y - me.y) < bush.r + 6));
    storm.position.set(game.zone.x, 0, game.zone.y);
    storm.scale.set(game.zone.r, 1, game.zone.r);
    // In the storm you cannot see far.
    const inside = Math.hypot(me.x - game.zone.x, me.y - game.zone.y) < game.zone.r;
    fog.far = THREE.MathUtils.lerp(fog.far, inside ? 3000 : 1300, dt ? 0.08 : 1);
    fog.near = fog.far * 0.24;
    placeLoot(game);
    placeShots(game);
    placePuffs(game);
    placeSpots(game, high);
    // Looking up or down, you see more to the sides.
    const side = Math.abs(eye.pitch) > 0.45 ? Math.PI : Math.atan(Math.tan(eye.angle / 2) * camera.aspect) + 0.12;
    const sight = { x: eye.x, y: eye.y, face: eye.face, side };
    const near = seesWater(sight, high);
    island.update(calm.matches ? 0 : game.time, sight, near);
    return near;
  }

  /** Whether water near you is in front of you. */
  function seesWater({ x, y, face, side }: Sight, high: number) {
    if (high > 0) return false;
    if (toWater({ x, y }) < -WATER_SIGHT) return false;
    return [-1, -0.5, 0, 0.5, 1].some((share) =>
      [90, 190, 290, 390, 480].some((far) => {
        const way = face + Math.min(side, 1.4) * share;
        return toWater({ x: x + Math.cos(way) * far, y: y + Math.sin(way) * far }) > 0;
      }),
    );
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const paceOf = watchPace();

  return {
    /** Draws the game as large as asked and returns the picture. */
    render(game: Game, next: Scenery, width: number, height: number) {
      // Painting the ground again takes a moment, so only do it for new colours.
      if (next !== colors && JSON.stringify(next) !== JSON.stringify(colors)) applyColors(next);
      colors = next;
      const share = Math.min(1, 1500 / Math.max(width, height)) * paceOf();
      const wide = Math.round(width * share);
      const tall = Math.round(height * share);
      if (renderer.domElement.width !== wide || renderer.domElement.height !== tall) renderer.setSize(wide, tall, false);
      const eye = eyeOf(game);
      placeCamera(eye, width, height);
      drawMirror(update(game, eye), wide, tall);
      renderer.render(scene, camera);
      return renderer.domElement;
    },
    /** Prepares everything, so that the first jump does not stutter. */
    async warmUp(next: Scenery) {
      applyColors(next);
      placeCamera({ x: MAP / 2, y: MAP / 2 + 700, z: 400, face: -Math.PI / 2, pitch: -0.3, angle: 1, away: 100 }, 16, 9);
      getReady(scene);
      await allReady(renderer);
      // Small pictures send every shape to the graphics card.
      renderer.setSize(64, 36, false);
      mirror.layers.set(IN_MIRROR);
      mirror.aim(camera, waterline, up);
      const [still, ...others] = island.root.children;
      const moving = scene.children.filter((part) => part !== island.root && !("isLight" in part));
      renderer.shadowMap.needsUpdate = false;
      await sendInParts([...still.children, ...others, ...moving], () => {
        renderer.render(scene, camera);
        mirror.draw(renderer, scene, 32, 18);
      });
      // Shadows have a shader of their own, which would stop the page until all of that is done.
      await caughtUp(renderer);
      // They are drawn here for the whole island, once. What can move has none.
      for (const part of moving) part.visible = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      for (const part of moving) part.visible = true;
      await caughtUp(renderer);
      // Nobody is in a bush yet, so nobody has to wait for that.
      renderer.compile(island.thin, camera, scene);
      void allReady(renderer).then(() => island.root.add(island.thin));
    },
  };
}

export type Scene = Awaited<ReturnType<typeof createScene>>;
