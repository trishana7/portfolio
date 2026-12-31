// The ground of the island, its shores and the water around it.
import * as THREE from "three";

import type { Shared } from "@/three/dress";
import type { Mirror } from "@/three/mirror";
import { sheet } from "@/three/shapes";
import { LIGHTEST, type Surfaces } from "@/three/surfaces";

import { CORNER, lakes, MAP, type Point, SHORE } from "./map";
import { drawGround, type Scenery } from "./scenery";

/** How high the water is. The land is at 0. */
export const WATER = -4;
/** The shore starts to go down here, and is under water here. Measured from where people have to stop. */
const [TOP, END] = [-6, 62];
const DEPTH = 19;
const FULL = Math.PI * 2;

/** The edge of the island, this far out. */
function coast(out: number, parts = 40): Point[] {
  const [low, high] = [SHORE + CORNER, MAP - SHORE - CORNER];
  const corners = [[high, high], [low, high], [low, low], [high, low]];
  return corners.flatMap(([x, y], i) =>
    Array.from({ length: parts + 1 }, (_, n) => {
      const turn = (i + n / parts) * (Math.PI / 2);
      return { x: x + Math.cos(turn) * (CORNER + out), y: y + Math.sin(turn) * (CORNER + out) };
    }),
  );
}

/** The edge of the lake, this far into it. It is made of round parts that overlap here: */
const HEART = { x: 589, y: 1891 };
function bank(into: number, parts = 120): Point[] {
  return Array.from({ length: parts }, (_, i) => {
    const turn = (i / parts) * FULL;
    const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
    let far = 0;
    for (const { x, y, r } of lakes) {
      const along = (x - HEART.x) * dx + (y - HEART.y) * dy;
      const aside = (x - HEART.x) * dy - (y - HEART.y) * dx;
      far = Math.max(far, along + Math.sqrt(Math.max(0, (r - into) ** 2 - aside ** 2)));
    }
    return { x: HEART.x + dx * far, y: HEART.y + dy * far };
  });
}

/** How far into the water a place is. Below 0 it is on land. */
export function toWater({ x, y }: Point) {
  const straight = MAP / 2 - SHORE - CORNER;
  const [qx, qy] = [Math.abs(x - MAP / 2) - straight, Math.abs(y - MAP / 2) - straight];
  const sea = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - CORNER;
  return Math.max(sea, ...lakes.map((lake) => lake.r - Math.hypot(x - lake.x, y - lake.y)));
}

/** A strip from the land down into the water. */
function slope(edge: (far: number) => Point[], inwards: boolean) {
  const steps = 8;
  const rings = Array.from({ length: steps + 1 }, (_, i) => edge(TOP + ((END - TOP) * i) / steps));
  const count = rings[0].length;
  return sheet((u, v) => {
    const place = Math.round(u * count) % count;
    const { x, y } = rings[Math.round(v * steps)][inwards ? (count - place) % count : place];
    return [x, -DEPTH * THREE.MathUtils.smoothstep(v, 0, 1), y];
  }, count, steps);
}

const picturesOf = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.anisotropy = 8;
  const ctx = canvas.getContext("2d");
  ctx?.setTransform(2048 / MAP, 0, 0, 2048 / MAP, 0, 0);
  return { texture, ctx };
};

export function createLand(surfaces: Surfaces) {
  const root = new THREE.Group();
  const picture = picturesOf();
  picture.texture.colorSpace = THREE.SRGBColorSpace;
  // Where grass, earth and paving are: red, green and blue.
  const parts = picturesOf();
  const [grass, earth, block] = ["#ff0000", "#00ff00", "#0000ff"];
  if (parts.ctx) drawGround(parts.ctx, { sea: earth, sand: earth, path: earth, grass, patch: grass, stone: block, lake: earth }, "parts");

  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { sheets: { value: surfaces.texture }, picture: { value: picture.texture }, parts: { value: parts.texture } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform sampler2DArray sheets;
        uniform sampler2D picture;
        uniform sampler2D parts;
        varying vec3 vPlace;`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec2 spot = vPlace.xz;
        vec4 lawn = texture(sheets, vec3(spot / 74., ${surfaces.indexOf("grass")}.));
        vec4 wide = texture(sheets, vec3(spot.yx / 530., ${surfaces.indexOf("earth")}.));
        vec4 soil = texture(sheets, vec3(spot / 96., ${surfaces.indexOf("earth")}.));
        vec4 paving = texture(sheets, vec3(spot / 150., ${surfaces.indexOf("block")}.));
        // Grass grows over the edges of the paths.
        vec2 at = (spot + (wide.xy * 2. - 1.) * 16. + (lawn.xy * 2. - 1.) * 5.) / ${MAP.toFixed(1)};
        vec3 share = texture2D(parts, at).rgb;
        share /= max(.01, share.r + share.g + share.b);
        vec4 sheet = lawn * share.r + soil * share.g + paving * share.b;
        float wet = smoothstep(-1.5, ${(WATER - 1).toFixed(1)}, vPlace.y);
        diffuseColor.rgb = texture2D(picture, at).rgb * sheet.a * ${LIGHTEST.toFixed(1)} * mix(1., .62 + wide.a * .55, 1. - share.b) * (1. - wet * .42);`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = min(1., sheet.b * (1. - wet * .6));")
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        vec2 lean = (sheet.xy * 2. - 1.) * (1. - wet * .7);
        normal = normalize(normal + (viewMatrix * vec4(lean.x, 0., lean.y, 0.)).xyz);`,
      );
  };

  const outline = (points: Point[]) => points.map(({ x, y }) => new THREE.Vector2(x, -y));
  const shape = new THREE.Shape(outline(coast(TOP)));
  shape.holes.push(new THREE.Path(outline(bank(TOP))));
  for (const geometry of [
    new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2),
    slope(coast, false),
    slope(bank, true),
  ]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  return {
    root,
    use(colors: Scenery) {
      if (picture.ctx) drawGround(picture.ctx, colors, "land");
      picture.texture.needsUpdate = true;
    },
  };
}

type WaterParts = {
  surfaces: Surfaces;
  mirror: Mirror;
  /** From above, from below and from the sun. */
  light: Shared<THREE.Color[]>;
  sun: THREE.Vector3;
};

/** One sheet of water for the sea and the lake. It mirrors the island, more so from the side. */
export function createWater({ surfaces, mirror, light, sun }: WaterParts) {
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    sheets: { value: surfaces.texture },
    mirror: { value: mirror.texture },
    mirrorMatrix: { value: mirror.matrix },
    light,
    sun: { value: sun },
    time: { value: 0 },
    sea: { value: new THREE.Color() },
    lake: { value: new THREE.Color() },
  };
  const material = new THREE.ShaderMaterial({
    fog: true,
    transparent: true,
    uniforms,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform mat4 mirrorMatrix;
      varying vec4 vAt;
      varying vec3 vPlace;
      void main() {
        vec4 place = modelMatrix * vec4(position, 1.);
        vPlace = place.xyz;
        vAt = mirrorMatrix * place;
        vec4 mvPosition = viewMatrix * place;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2DArray sheets;
      uniform sampler2D mirror;
      uniform vec3 light[3];
      uniform vec3 sun;
      uniform float time;
      uniform vec3 sea;
      uniform vec3 lake;
      varying vec4 vAt;
      varying vec3 vPlace;

      void main() {
        vec2 spot = vPlace.xz;
        vec2 q = abs(spot - ${(MAP / 2).toFixed(1)}) - ${(MAP / 2 - SHORE - CORNER).toFixed(1)};
        float outside = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - ${CORNER.toFixed(1)};
        float inside = max(${lakes.map(({ x, y, r }) => `${r.toFixed(1)} - distance(spot, vec2(${x.toFixed(1)}, ${y.toFixed(1)}))`).join(", ")});
        float calm = step(outside, inside);

        // Two sheets of waves that move over each other.
        vec4 one = texture(sheets, vec3(spot / 260. + time * vec2(.012, .019), ${surfaces.indexOf("water")}.));
        vec4 two = texture(sheets, vec3(spot.yx / 104. + time * vec2(-.024, .013), ${surfaces.indexOf("water")}.));
        vec3 eye = cameraPosition - vPlace;
        float away = length(eye);
        eye /= away;
        vec2 lean = (one.xy + two.yx - 1.) * mix(1., .55, calm) / (1. + away * .0011);
        vec3 normal = normalize(vec3(lean.x, 1.6, lean.y));

        float shine = .025 + .975 * pow(1. - clamp(dot(eye, normal), 0., 1.), 5.);
        // Close to the horizon, waves hide the flattest part of the water.
        shine = min(shine, .82);
        vec2 at = vAt.xy / vAt.w + lean * vec2(.5, .9) * min(.09, 16. / away);
        vec3 seen = texture2D(mirror, at).rgb;

        vec3 bright = light[0] * .8 + light[1] * .2 + light[2] * sun.y;
        float far = max(outside, inside) - 13.;
        float deep = smoothstep(0., 44., far);
        vec3 body = mix(sea, lake, calm) * bright * mix(1.12, .82, deep) * (.86 + (one.a + two.a) * .1);
        vec3 color = mix(body, seen, shine);
        color += light[2] * pow(max(0., dot(normal, normalize(eye + sun))), 320.) * 3.;

        // A thin line of foam that comes and goes.
        float line = abs(far - 3. - sin(time * .8 + one.x * 9. + spot.x * .01) * 3.);
        float foam = smoothstep(3.4, .4, line) * smoothstep(.42, .62, two.a + one.a * .25) * mix(.62, .28, calm);
        color = mix(color, bright, foam);
        gl_FragColor = vec4(color, max(mix(.42, 1., deep), max(shine, foam)));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  // Many parts, so that the haze is right far out.
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000, 24, 24).rotateX(-Math.PI / 2), material);
  mesh.position.set(MAP / 2, WATER, MAP / 2);

  return {
    mesh,
    use(colors: Scenery) {
      uniforms.sea.value.set(colors.sea);
      uniforms.lake.value.set(colors.lake);
    },
    update(time: number) {
      uniforms.time.value = time;
    },
  };
}
