// What things are made of: wood, cloth, brass and so on. The graphics card draws a
// sheet of each once, so that there is nothing to download.
import * as THREE from "three";

import { seededRandom } from "@/lib/random";

import { rest } from "./rest";

type Recipe = {
  /** How wide one sheet is in the games, where a person is about 65 high. */
  span: number;
  metal?: boolean;
  /** It has rows, so it stays upright. Others run along the longest side. */
  upright?: boolean;
  /**
   * Sets h, how high it is, r, how rough it is, and t, how light it is.
   * uv goes from 0 to 1, and everything has to go on where the sheet ends.
   */
  draw: string;
};

const WOOD = /* glsl */ `
  float wave = cloud(uv, vec2(2., 5.));
  float ring = .5 + .5 * sin(uv.y * TAU * 9. + wave * 11.);
  float pore = noise(uv * vec2(9., 210.), vec2(9., 210.));
  float fine = noise(uv * vec2(24., 420.), vec2(24., 420.));
  float dark = smoothstep(.55, .95, ring) * .6 + pore * .4;
  h = pore * .5 + fine * .2 + ring * .25;
  t = 1.12 - dark * .32 - fine * .08;
  r = .4 + pore * .2;`;

const recipes = {
  plain: {
    span: 60,
    draw: `h = cloud(uv, vec2(7.)) * .5; r = .4 + .14 * cloud(uv, vec2(4.)); t = .98 + .04 * cloud(uv, vec2(5.));`,
  },
  plaster: {
    span: 90,
    draw: `h = cloud(uv, vec2(9.)) * 1.7 + noise(uv * 170., vec2(170.)) * .22; r = .9; t = .94 + .11 * cloud(uv, vec2(5.));`,
  },
  // Satin leaves on a matt ground, between two lines that swing.
  wallpaper: {
    span: 66,
    upright: true,
    draw: /* glsl */ `
      vec2 p = uv * vec2(4., 3.);
      p.y += .5 * mod(floor(p.x), 2.);
      vec2 q = fract(p) - .5;
      float around = atan(q.x, q.y);
      float far = length(q * vec2(1.25, .95));
      float leaf = 1. - smoothstep(-.012, .012, far - .2 - .085 * cos(around * 6.) - .035 * cos(around * 12.));
      leaf *= smoothstep(.0, .02, abs(far - .1));
      float line = 1. - smoothstep(.012, .026, abs(abs(q.x) - .25 - .22 * cos(q.y * TAU)));
      float m = max(leaf, line);
      float thread = noise(uv * vec2(300., 60.), vec2(300., 60.));
      h = m * .8 + thread * .22;
      r = mix(.86, .42, m);
      t = mix(.95, 1.12, m) + thread * .03;`,
  },
  wood: { span: 58, draw: WOOD },
  // One board of a floor, with a gap along its sides and at its start.
  board: {
    span: 128,
    draw: /* glsl */ `
      ${WOOD}
      float side = min(min(uv.y, 1. - uv.y) * 13., min(uv.x, 1. - uv.x) * 128.);
      float top = smoothstep(.05, .7, side);
      h = h * .5 + top * 5.;
      t *= mix(.3, 1.04, smoothstep(.04, .42, side));
      r = mix(.8, .17 + pore * .12 + wave * .1, top);`,
  },
  // One glazed tile with its joint.
  tile: {
    span: 20,
    draw: /* glsl */ `
      float side = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)) * 20.;
      float joint = 1. - smoothstep(.22, .42, side);
      h = smoothstep(.2, 1.3, side) * 9. + cloud(uv, vec2(3.)) * 1.4;
      r = mix(.1 + .08 * cloud(uv, vec2(5.)), .95, joint);
      t = mix(.96 + .08 * cloud(uv, vec2(3.)), .55, joint);`,
  },
  marble: {
    span: 90,
    draw: /* glsl */ `
      vec2 bend = vec2(cloud(uv, vec2(4.)), cloud(uv.yx, vec2(4.)));
      float vein = pow(1. - abs(2. * cloud(uv + (bend - .5) * .35, vec2(3.)) - 1.), 14.);
      float thin = pow(1. - abs(2. * cloud(uv + (bend - .5) * .2, vec2(7.)) - 1.), 22.);
      h = cloud(uv, vec2(5.)) * .15;
      r = .14 + .06 * bend.x;
      t = 1.03 - vein * .3 - thin * .16;`,
  },
  cloth: {
    span: 22,
    draw: /* glsl */ `
      vec2 p = uv * 60.;
      vec2 q = fract(p) - .5;
      float over = mod(floor(p.x) + floor(p.y), 2.);
      float one = cos(q.x * PI) * mix(.55, 1., over) * (.8 + .2 * cos(q.y * PI));
      float two = cos(q.y * PI) * mix(1., .55, over) * (.8 + .2 * cos(q.x * PI));
      float slub = cloud(uv, vec2(16., 7.));
      h = max(one, two) * 1.7;
      t = .72 + max(one, two) * .22 + slub * .16;
      r = .95;`,
  },
  knit: {
    span: 24,
    upright: true,
    draw: /* glsl */ `
      vec2 p = uv * vec2(14., 18.);
      float x = fract(p.x) - .5;
      float y = fract(p.y + abs(x) * 1.15);
      float leg = 1. - pow(abs(abs(x) - .25) * 4., 2.);
      float loop = max(0., leg) * (.45 + .55 * sin(y * PI));
      float wool = noise(uv * vec2(190., 260.), vec2(190., 260.));
      h = sqrt(max(0., loop)) * 6. + wool * .6;
      t = .6 + sqrt(max(0., loop)) * .4 + wool * .08;
      r = .97;`,
  },
  rug: {
    span: 40,
    draw: /* glsl */ `
      float tuft = noise(uv * 150., vec2(150.));
      float clump = cloud(uv, vec2(26.));
      h = tuft * 2.2 + clump * 2.4;
      t = .68 + tuft * .22 + clump * .26;
      r = 1.;`,
  },
  leather: {
    span: 26,
    draw: /* glsl */ `
      vec3 cell = cells(uv, 30.);
      float grain = smoothstep(.02, .34, cell.y - cell.x);
      float worn = cloud(uv, vec2(4.));
      h = grain * 1.5 + cloud(uv, vec2(12.)) * .7;
      t = .84 + grain * .1 + worn * .14;
      r = .5 - grain * .12 + worn * .12;`,
  },
  stone: {
    span: 90,
    draw: /* glsl */ `
      float big = cloud(uv, vec2(5.));
      float small = cloud(uv, vec2(26.));
      float crack = smoothstep(.0, .05, cells(uv + (vec2(big, small) - .5) * .09, 4.).y - cells(uv + (vec2(big, small) - .5) * .09, 4.).x);
      h = big * 5. + small * 2.6 + crack * 1.4;
      t = .66 + big * .3 + small * .24 - (1. - crack) * .14;
      r = .88;`,
  },
  // Large cut stones, two and a half times as wide as they are high.
  block: {
    span: 110,
    upright: true,
    draw: /* glsl */ `
      vec2 p = uv * vec2(2., 5.);
      p.x += .5 * mod(floor(p.y), 2.);
      vec2 q = fract(p);
      vec2 id = mod(floor(p), vec2(2., 5.));
      float side = min(min(q.x, 1. - q.x) * 55., min(q.y, 1. - q.y) * 22.);
      side += (cloud(uv, vec2(18.)) - .5) * 1.6;
      float face = smoothstep(.3, 2.2, side);
      float rub = cloud(uv, vec2(20.));
      h = face * 7. + rub * 3.;
      t = mix(.5, .84 + .22 * chance(id + 3.), face) + rub * .16 - .06;
      r = .9;`,
  },
  brick: {
    span: 64,
    upright: true,
    draw: /* glsl */ `
      vec2 p = uv * vec2(4., 12.);
      p.x += .5 * mod(floor(p.y), 2.);
      vec2 q = fract(p);
      vec2 id = mod(floor(p), vec2(4., 12.));
      float side = min(min(q.x, 1. - q.x) * 16., min(q.y, 1. - q.y) * 5.33) + (cloud(uv, vec2(30.)) - .5) * .5;
      float face = smoothstep(.25, .85, side);
      h = face * 4. + cloud(uv, vec2(40.)) * 1.8;
      t = mix(1.05, .72 + .34 * chance(id + 9.), face) + cloud(uv, vec2(24.)) * .1 - .05;
      r = .92;`,
  },
  // Round roof tiles, each row over the one below.
  roof: {
    span: 84,
    upright: true,
    draw: /* glsl */ `
      vec2 p = uv * 8.;
      float row = floor(p.y);
      vec2 q = vec2(fract(p.x + .5 * mod(row, 2.)) - .5, fract(p.y));
      float end = .42 - .42 * sqrt(max(0., 1. - q.x * q.x * 3.9));
      if (q.y < end) {
        row = mod(row - 1. + 8., 8.);
        q = vec2(fract(p.x + .5 * mod(row, 2.)) - .5, q.y + 1.);
        end = .42 - .42 * sqrt(max(0., 1. - q.x * q.x * 3.9));
      }
      float up = q.y - end;
      float side = .5 - abs(q.x);
      float own = chance(vec2(mod(floor(p.x + .5 * mod(row, 2.)), 8.), row) + 5.);
      h = (1.3 - up) * 5. + smoothstep(0., .1, side) * 1.6 + cos(q.x * PI) * 2.2 + cloud(uv, vec2(34.));
      t = (.74 + .34 * own) * mix(.42, 1., smoothstep(.0, .055, side)) * mix(1.1, .62, smoothstep(.5, 1.05, up)) + .06 * cloud(uv, vec2(30.));
      r = .62 + .2 * own;`,
  },
  bark: {
    span: 60,
    draw: /* glsl */ `
      float rift = abs(2. * cloud(uv, vec2(3., 11.)) - 1.);
      float fine = cloud(uv, vec2(10., 40.));
      h = sqrt(rift) * 8. + fine * 3.;
      t = .5 + sqrt(rift) * .5 + fine * .22;
      r = .95;`,
  },
  // Many small leaves on top of each other, for the crowns of trees.
  leaves: {
    span: 52,
    draw: /* glsl */ `
      h = 0.; t = .45; r = .72;
      for (int layer = 0; layer < 3; layer++) {
        float many = 9. + float(layer) * 2.;
        vec2 p = uv * many + float(layer) * 7.3;
        for (int i = 0; i < 9; i++) {
          vec2 at = floor(p) + vec2(float(i % 3), float(i / 3)) - 1.;
          vec2 id = mod(at, many) + float(layer) * 31.;
          vec2 q = p - at - .2 - .6 * vec2(chance(id), chance(id + 17.));
          float turn = chance(id + 41.) * TAU;
          q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
          float leaf = 1. - length(vec2(q.x * 1.25, q.y * 2.5 * (1. + q.x * .5)));
          if (leaf > 0.) {
            float vein = smoothstep(.0, .05, abs(q.y));
            h = float(layer) * 2.2 + sqrt(leaf) * 3. + vein * .5;
            t = .52 + float(layer) * .15 + .32 * chance(id + 71.) + .08 * vein;
          }
        }
      }`,
  },
  leaf: {
    span: 26,
    draw: /* glsl */ `
      float rib = abs(fract(uv.x * 14. + abs(fract(uv.y * 2.) - .5) * 3.) - .5) * 2.;
      h = smoothstep(.0, .3, rib) * 1.1 + cloud(uv, vec2(12.)) * .8;
      t = .84 + smoothstep(.0, .25, rib) * .1 + cloud(uv, vec2(6.)) * .16;
      r = .42 + .12 * cloud(uv, vec2(9.));`,
  },
  metal: {
    span: 34,
    metal: true,
    draw: /* glsl */ `
      float brush = noise(uv * vec2(5., 260.), vec2(5., 260.));
      float worn = cloud(uv, vec2(5.));
      h = brush * .32 + worn * .5;
      t = .94 + brush * .05 + worn * .06;
      r = .2 + brush * .1 + worn * .16;`,
  },
  paper: {
    span: 30,
    draw: `h = cloud(uv, vec2(30.)) * .7; r = .9; t = .93 + .1 * cloud(uv, vec2(9., 26.));`,
  },
  skin: {
    span: 14,
    draw: /* glsl */ `
      vec3 cell = cells(uv, 34.);
      h = smoothstep(.0, .25, cell.x) * .35 + cloud(uv, vec2(6.)) * .5;
      t = .97 + .05 * cloud(uv, vec2(5.));
      r = .5 + .1 * cloud(uv, vec2(8.));`,
  },
  hair: {
    span: 16,
    draw: /* glsl */ `
      float lock = noise(uv * vec2(2., 15.) + vec2(0., noise(uv * vec2(3., 4.), vec2(3., 4.))), vec2(2., 15.));
      float thread = noise(uv * vec2(3., 48.) + lock * vec2(0., 2.), vec2(3., 48.));
      float strand = noise(uv * vec2(4., 130.), vec2(4., 130.));
      h = lock * 4.5 + thread * 3. + strand * 1.5;
      t = .55 + lock * .24 + thread * .26 + strand * .22;
      r = .34 + strand * .16;`,
  },
  fur: {
    span: 20,
    draw: /* glsl */ `
      float part = cloud(uv, vec2(9., 14.));
      float strand = noise(uv * vec2(34., 190.) + part * vec2(0., 5.), vec2(34., 190.));
      h = strand * 2. + part * 2.4;
      t = .74 + strand * .22 + part * .2;
      r = .9;`,
  },
  grass: {
    span: 130,
    draw: /* glsl */ `
      float one = noise(uv * vec2(190., 60.), vec2(190., 60.));
      float two = noise(uv * vec2(70., 210.) + 9., vec2(70., 210.));
      float clump = cloud(uv, vec2(9.));
      h = max(one, two) * 3. + clump * 3.;
      t = .6 + max(one, two) * .3 + clump * .4;
      r = .95;`,
  },
  // Trodden earth and sand, with small stones in it.
  earth: {
    span: 120,
    draw: /* glsl */ `
      float grain = noise(uv * 230., vec2(230.));
      float soft = cloud(uv, vec2(7.));
      vec3 cell = cells(uv, 26.);
      float pebble = step(.78, cell.z) * smoothstep(.34, .2, cell.x);
      h = grain * 1.1 + soft * 4. + pebble * 3.;
      t = .74 + grain * .16 + soft * .24 + pebble * .1;
      r = .94;`,
  },
  // Waves that run in many ways. Two of these pass over each other.
  water: {
    span: 260,
    draw: /* glsl */ `
      h = 0.;
      for (int i = 0; i < 12; i++) {
        float n = float(i);
        vec2 way = vec2(floor(chance(vec2(n, 2.)) * 21.) - 10., floor(chance(vec2(n, 7.)) * 21.) - 10.);
        vec2 bend = vec2(noise(uv * 5. + n, vec2(5.)), noise(uv * 4. + n, vec2(4.)));
        h += sin((dot(way, uv) + bend.x * .8 + bend.y * .5 + chance(vec2(n, 13.))) * TAU) * 14. / (5. + length(way));
      }
      h += cloud(uv, vec2(15.)) * 5.;
      t = 1.; r = .06;`,
  },
} satisfies Record<string, Recipe>;

export type Surface = keyof typeof recipes;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const TOOLS = /* glsl */ `
  const float PI = 3.14159265;
  const float TAU = 6.2831853;
  uniform sampler2D dice;
  float chance(vec2 p) { return texelFetch(dice, ivec2(p) & 255, 0).r; }
  /** Soft spots that repeat after some of them. */
  float noise(vec2 p, vec2 many) {
    vec2 i = floor(p);
    vec2 f = p - i;
    f = f * f * (3. - 2. * f);
    vec2 a = mod(i, many);
    vec2 b = mod(i + 1., many);
    return mix(mix(chance(a), chance(vec2(b.x, a.y)), f.x), mix(chance(vec2(a.x, b.y)), chance(b), f.x), f.y);
  }
  float cloud(vec2 uv, vec2 many) {
    float sum = 0.;
    float part = .52;
    for (int i = 0; i < 5; i++) {
      sum += part * noise(uv * many + float(i) * 3., many);
      many *= 2.;
      part *= .5;
    }
    return sum;
  }
  /** How far the two nearest points are, and a number of its own for the nearest. */
  vec3 cells(vec2 uv, float many) {
    vec2 p = uv * many;
    vec3 best = vec3(9.);
    for (int i = 0; i < 9; i++) {
      vec2 at = floor(p) + vec2(float(i % 3), float(i / 3)) - 1.;
      vec2 id = mod(at, many);
      float far = length(p - at - vec2(chance(id), chance(id + 57.)));
      if (far < best.x) best = vec3(far, best.x, chance(id + 91.));
      else best.y = min(best.y, far);
    }
    return best;
  }`;

/** The sheets as they were drawn: how the surface leans in x and y, how rough it is, and how light it is. */
export type Surfaces = {
  texture: THREE.Texture;
  /** Which sheet it is on. */
  indexOf: (name: Surface) => number;
};

/** Lightness is kept as a part of this, so that it can also go over 1. */
export const LIGHTEST = 1.4;

/** Draws the sheets that are needed. Each graphics context needs its own. */
export async function createSurfaces(renderer: THREE.WebGLRenderer, names: Surface[]): Promise<Surfaces> {
  // Phones have small screens and less memory.
  const size = matchMedia("(pointer: fine)").matches ? 512 : 256;
  const heights = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
  });
  const sheets = new THREE.WebGLArrayRenderTarget(size, size, names.length, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()),
    depthBuffer: false,
  });

  const random = seededRandom(3);
  const dice = new THREE.DataTexture(Uint8Array.from({ length: 256 * 256 }, () => random() * 256), 256, 256, THREE.RedFormat);
  dice.needsUpdate = true;

  // One small program for each sheet. The graphics card prepares them side by side.
  const draws = names.map(
    (name) =>
      new THREE.ShaderMaterial({
        uniforms: { dice: { value: dice } },
        vertexShader,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          ${TOOLS}
          void main() {
            vec2 uv = vUv;
            float h = 0.;
            float r = 1.;
            float t = 1.;
            ${recipes[name].draw}
            gl_FragColor = vec4(h, r, t, 1.);
          }`,
      }),
  );
  const press = new THREE.ShaderMaterial({
    uniforms: { heights: { value: heights.texture } },
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D heights;
      varying vec2 vUv;
      void main() {
        vec2 dot = vec2(${(1 / size).toFixed(8)}, 0.);
        vec4 here = texture2D(heights, vUv);
        float x = texture2D(heights, vUv + dot).r - texture2D(heights, vUv - dot).r;
        float y = texture2D(heights, vUv + dot.yx).r - texture2D(heights, vUv - dot.yx).r;
        vec3 lean = normalize(vec3(-vec2(x, y) * ${(size / 1024).toFixed(3)}, 1.));
        gl_FragColor = vec4(lean.xy * .5 + .5, here.g, here.b / ${LIGHTEST.toFixed(1)});
      }`,
  });
  for (const material of [...draws, press]) {
    material.depthTest = material.depthWrite = false;
    material.blending = THREE.NoBlending;
  }

  const page = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2), press);
  page.frustumCulled = false;
  const camera = new THREE.Camera();
  const scene = new THREE.Scene().add(page, ...draws.map((draw) => new THREE.Mesh(page.geometry, draw)));
  renderer.setRenderTarget(heights);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await compiled;

  for (const [i, draw] of draws.entries()) {
    const clears = renderer.autoClear;
    renderer.autoClear = false;
    page.material = draw;
    renderer.setRenderTarget(heights);
    renderer.render(page, camera);
    page.material = press;
    // The smaller copies are made once, after the last sheet.
    sheets.texture.generateMipmaps = i === names.length - 1;
    renderer.setRenderTarget(sheets, i);
    renderer.render(page, camera);
    renderer.setRenderTarget(null);
    renderer.autoClear = clears;
    await rest();
  }
  heights.dispose();
  dice.dispose();
  for (const material of [...draws, press]) material.dispose();
  page.geometry.dispose();
  return { texture: sheets.texture, indexOf: (name) => names.indexOf(name) };
}

/** What a thing is made of. Rough makes it more or less so. Mirror is for floors, which show what stands on them. */
export type Made = Surface | { of: Surface; rough?: number; mirror?: number; span?: number };

export function read(made: Made) {
  const { of, rough = 1, mirror = 0, span } = typeof made === "string" ? { of: made } : made;
  const recipe: Recipe = recipes[of];
  return { of, rough, mirror, span: span ?? recipe.span, metal: recipe.metal ? 1 : 0, upright: recipe.upright ?? false };
}

/** Shapes that already know how to unroll. Others get a sheet on each side. */
const ROUND = ["CylinderGeometry", "ConeGeometry", "SphereGeometry", "CapsuleGeometry", "LatheGeometry", "TorusGeometry", "TubeGeometry"];

const box = new THREE.Box3();
const size = new THREE.Vector3();

/**
 * Lays a sheet over a shape. Every part starts at its own place on the sheet, so
 * that no two look the same. The scale is how much larger the shape will be drawn.
 */
export function unroll(geometry: THREE.BufferGeometry, made: Made, scale: THREE.Vector3, part: number) {
  // Some shapes were given their own place on the sheet.
  if (geometry.userData.wrapped) return new Float32Array(geometry.attributes.uv.array);
  const { span, upright } = read(made);
  const { position, normal, uv } = geometry.attributes;
  const places = position.array;
  const ways = normal.array;
  geometry.computeBoundingBox();
  box.copy(geometry.boundingBox!).getSize(size).multiply(scale);
  const spots = new Float32Array(position.count * 2);
  const [startX, startY] = [(part * 0.618) % 1, (part * 0.377) % 1];
  const put = (i: number, along: number, across: number) => {
    spots[i * 2] = along / span + startX;
    spots[i * 2 + 1] = across / span + startY;
  };

  if (geometry.userData.strand) {
    const { long, thick } = geometry.userData.strand;
    for (let i = 0; i < position.count; i++) put(i, uv.getX(i) * long * scale.y, uv.getY(i) * Math.PI * 2 * thick * scale.y);
  } else if (uv && ROUND.includes(geometry.type)) {
    const torus = geometry.type === "TorusGeometry" || geometry.type === "TubeGeometry";
    const parameters = (geometry as THREE.TorusGeometry).parameters;
    const wide = (size.x + size.z) / 2;
    const around = Math.PI * wide;
    for (let i = 0; i < position.count; i++) {
      const [u, v] = [uv.getX(i), uv.getY(i)];
      if (torus) {
        const long = geometry.type === "TorusGeometry" ? Math.PI * Math.max(size.x, size.y) : size.length();
        put(i, u * long, v * Math.PI * 2 * (parameters.tube ?? parameters.radius ?? 1) * scale.x);
      } else if (Math.abs(normal.getY(i)) > 0.98 && geometry.type === "CylinderGeometry") {
        put(i, u * wide, v * wide);
      } else if (upright) put(i, u * around, v * size.y);
      else put(i, v * Math.max(size.y, wide * 0.5), u * around);
    }
  } else {
    const at = [0, 0, 0];
    const facing = [0, 0, 0];
    const wide = [size.x, size.y, size.z];
    const many = [scale.x, scale.y, scale.z];
    const step = geometry.index ? 1 : 3;
    for (let i = 0; i < position.count; i += step) {
      // The side it is on. Loose triangles are looked at as a whole.
      facing[0] = facing[1] = facing[2] = 0;
      for (let k = i; k < i + step; k++) {
        facing[0] += ways[k * 3];
        facing[1] += ways[k * 3 + 1];
        facing[2] += ways[k * 3 + 2];
      }
      const x = Math.abs(facing[0]) / (many[0] || 1);
      const y = Math.abs(facing[1]) / (many[1] || 1);
      const z = Math.abs(facing[2]) / (many[2] || 1);
      const side = x > y && x > z ? 0 : y > z ? 1 : 2;
      let along = side === 0 ? 2 : 0;
      let across = side === 1 ? 2 : 1;
      if (!upright && wide[across] > wide[along]) {
        const other = along;
        along = across;
        across = other;
      }
      for (let k = i; k < i + step; k++) {
        at[0] = places[k * 3];
        at[1] = places[k * 3 + 1];
        at[2] = places[k * 3 + 2];
        put(k, at[along] * many[along], at[across] * many[across]);
      }
    }
  }
  return spots;
}
