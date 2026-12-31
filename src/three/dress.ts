// Puts a surface on a material: its colour, how it leans, how rough it is, and what it
// mirrors. The light itself is worked out by the physical material of three.
import * as THREE from "three";

import type { Mirror } from "./mirror";
import { LIGHTEST, type Made, read, type Surfaces } from "./surfaces";

/** A value that many materials share. */
export type Shared<T> = { value: T };

export type Place = {
  surfaces: Surfaces;
  /** What shiny things show of the place around them: below, beside and above. */
  around: Shared<THREE.Color[]>;
  /** For parts that have some mirror in them. */
  mirror?: Mirror;
  /** While a mirror is drawn, one over the height at which things in it are blurred most. Otherwise 0. */
  fade?: Shared<number>;
};

/** Light that was worked out before, for places where nothing moves. */
export type Baked = {
  /** The colours of the light everywhere, of the lamps and of the moon. */
  light: Shared<THREE.Color[]>;
  /** Three places where a lamp hangs. The nearest one counts. */
  lamps: Shared<THREE.Vector3[]>;
  moon: Shared<THREE.Vector3>;
};

type Options = {
  /** What all of it is made of. Without this, every corner says it for itself. */
  made?: Made;
  baked?: Baked;
  /** Lays the sheets by place, for shapes that nobody unrolled. This says how wide one sheet is. */
  span?: number;
};

/** The number of the sheet, roughness, metal and mirror. The last three in hundredths. */
export function write(surfaces: Surfaces, made: Made) {
  const { of, rough, metal, mirror } = read(made);
  return [surfaces.indexOf(of), Math.round(rough * 100), metal * 100, Math.round(mirror * 100)];
}

const VERTEX_START = /* glsl */ `
#include <common>
#ifdef OWN
  uniform vec4 made;
#else
  attribute vec4 made;
#endif
#ifdef BAKED
  attribute vec3 share;
  varying vec3 vShare;
#endif
#ifdef BY_PLACE
  varying vec3 vSpot;
  varying vec3 vSide;
#else
  varying vec2 vSheet;
#endif
varying vec4 vMade;
varying vec3 vPlace;
`;

const VERTEX = /* glsl */ `
#include <project_vertex>
vMade = made * vec4(1., .01, .01, .01);
#ifdef BAKED
  vShare = share;
#endif
#ifdef BY_PLACE
  vSpot = position;
  vSide = normal;
#else
  vSheet = uv;
#endif
vec4 place = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  place = instanceMatrix * place;
#endif
vPlace = (modelMatrix * place).xyz;
`;

const FRAGMENT_START = /* glsl */ `
#include <common>
uniform sampler2DArray sheets;
uniform vec3 around[3];
varying vec4 vMade;
varying vec3 vPlace;
#ifdef BY_PLACE
  uniform float span;
  uniform mat3 normalMatrix;
  varying vec3 vSpot;
  varying vec3 vSide;
#else
  varying vec2 vSheet;
#endif
#ifdef BAKED
  uniform vec3 light[3];
  uniform vec3 lamps[3];
  uniform vec3 moon;
  varying vec3 vShare;
#endif
#ifdef MIRROR
  uniform sampler2D mirror;
  uniform mat4 mirrorMatrix;
  uniform vec2 mirrorSize;
#endif

/** What is seen this way: the ground, the sides or the sky. Rough things mix them. */
vec3 surround(vec3 way, float rough) {
  float soft = .06 + rough * .9;
  vec3 seen = mix(around[0], around[1], smoothstep(-soft, soft, way.y + .1));
  return mix(seen, around[2], smoothstep(.42 - soft, .42 + soft, way.y));
}
`;

const SHEET = /* glsl */ `
#include <color_fragment>
#ifdef BY_PLACE
  vec3 part = pow(abs(normalize(vSide)), vec3(5.));
  part /= part.x + part.y + part.z;
  vec3 spot = vSpot / span;
  float which = floor(vMade.x + .5);
  vec4 sheetX = texture(sheets, vec3(spot.zy, which));
  vec4 sheetY = texture(sheets, vec3(spot.xz, which));
  vec4 sheetZ = texture(sheets, vec3(spot.xy, which));
  vec4 sheet = sheetX * part.x + sheetY * part.y + sheetZ * part.z;
#else
  vec4 sheet = texture(sheets, vec3(vSheet, floor(vMade.x + .5)));
#endif
diffuseColor.rgb *= sheet.a * ${LIGHTEST.toFixed(1)};
`;

const LEAN = /* glsl */ `
#include <normal_fragment_maps>
{
  #ifdef BY_PLACE
    vec3 one = (sheetX.xyz * 2. - 1.) * part.x;
    vec3 two = (sheetY.xyz * 2. - 1.) * part.y;
    vec3 three = (sheetZ.xyz * 2. - 1.) * part.z;
    normal = normalize(normal + normalMatrix * vec3(two.x + three.x, one.y + three.y, one.x + two.y));
  #else
    // Which way the sheet runs here.
    vec3 dx = dFdx(-vViewPosition);
    vec3 dy = dFdy(-vViewPosition);
    vec2 sx = dFdx(vSheet);
    vec2 sy = dFdy(vSheet);
    vec3 a = cross(dy, normal);
    vec3 b = cross(normal, dx);
    vec3 along = a * sx.x + b * sy.x;
    vec3 across = a * sx.y + b * sy.y;
    float most = max(dot(along, along), dot(across, across));
    vec2 by = sheet.xy * 2. - 1.;
    if (most > 0.) normal = normalize((along * by.x + across * by.y) * inversesqrt(most) + normal * sqrt(max(.1, 1. - dot(by, by))));
  #endif
}
`;

const MIRRORED = /* glsl */ `
#ifdef MIRROR
  if (vMade.w > .01 && mirrorSize.x > 0.) {
    vec4 at = mirrorMatrix * vec4(vPlace, 1.);
    vec3 bend = inverseTransformDirection(geometryNormal, viewMatrix) - inverseTransformDirection(nonPerturbedNormal, viewMatrix);
    vec2 seenAt = at.xy / at.w + bend.xz * .06;
    // What stands on the floor is sharp, and what is high above it is not.
    float high = textureLod(mirror, seenAt, 2.).a;
    float blur = log2(1. + material.roughness * material.roughness * high * 260.);
    vec2 step = exp2(blur) * .6 / mirrorSize;
    vec3 seen = textureLod(mirror, seenAt + step * vec2(.5, 1.), blur).rgb + textureLod(mirror, seenAt + step * vec2(-1., .5), blur).rgb
      + textureLod(mirror, seenAt + step * vec2(1., -.5), blur).rgb + textureLod(mirror, seenAt + step * vec2(-.5, -1.), blur).rgb;
    radiance = seen * .25;
  }
#endif
`;

// The same steps as the light of three, but from light that is already known.
const BAKED_LIGHT = /* glsl */ `
vec3 geometryPosition = -vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = normalize(vViewPosition);
vec3 geometryClearcoatNormal = vec3(0.);
material.dfg = textureLod(dfgLUT, vec2(material.roughness, saturate(dot(geometryNormal, geometryViewDir))), 0.).rg;
material.multiScatteringCompensation = vec3(1.);

vec3 tilt = geometryNormal - nonPerturbedNormal;
vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
vec3 irradiance = light[0] * vShare.x * max(0., 1. + dot(tilt, up * .5 + geometryViewDir * .3));
{
  vec3 lamp = lamps[0];
  if (abs(vPlace.x - lamps[1].x) < abs(vPlace.x - lamp.x)) lamp = lamps[1];
  if (abs(vPlace.x - lamps[2].x) < abs(vPlace.x - lamp.x)) lamp = lamps[2];
  vec3 way = normalize((viewMatrix * vec4(lamp, 1.)).xyz + vViewPosition);
  float even = max(0., dot(nonPerturbedNormal, way));
  float bent = max(0., dot(geometryNormal, way));
  irradiance += light[1] * vShare.y * clamp(1. + (bent - even) / max(even, .35), 0., 2.);
  reflectedLight.directSpecular += light[1] * PI * vShare.y / max(even, .3) * bent * BRDF_GGX(way, geometryViewDir, geometryNormal, material);
  if (vShare.z > .001) {
    way = normalize((viewMatrix * vec4(moon, 0.)).xyz);
    even = max(0., dot(nonPerturbedNormal, way));
    bent = max(0., dot(geometryNormal, way));
    irradiance += light[2] * vShare.z * clamp(1. + (bent - even) / max(even, .35), 0., 2.);
    reflectedLight.directSpecular += light[2] * PI * vShare.z / max(even, .3) * bent * BRDF_GGX(way, geometryViewDir, geometryNormal, material);
  }
}
irradiance *= PI;
vec3 clearcoatRadiance = vec3(0.);
vec3 radiance = surround(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), material.roughness) * vShare.x;
`;

const LIGHT = /* glsl */ `
#include <lights_fragment_begin>
radiance += surround(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), material.roughness);
`;

function swap(shader: string, from: string, to: string) {
  if (!shader.includes(from)) throw new Error(`The material has no ${from}`);
  return shader.replace(from, () => to);
}

/** Gives a material its surface. */
export function dress<M extends THREE.MeshStandardMaterial>(material: M, { surfaces, around, mirror, fade }: Place, options: Options = {}) {
  const { made, baked, span } = options;
  const defines = [made && "OWN", baked && "BAKED", span && "BY_PLACE", mirror && "MIRROR", fade && "FADE"].filter(Boolean);
  const uniforms = {
    sheets: { value: surfaces.texture },
    around,
    ...(made && { made: { value: new THREE.Vector4(...write(surfaces, made)) } }),
    ...(span && { span: { value: span } }),
    ...baked,
    ...(fade && { fade }),
    ...(mirror && { mirror: { value: mirror.texture }, mirrorMatrix: { value: mirror.matrix }, mirrorSize: { value: mirror.size } }),
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const start = defines.map((name) => `#define ${name}\n`).join("");
    shader.vertexShader = start + swap(swap(shader.vertexShader, "#include <common>", VERTEX_START), "#include <project_vertex>", VERTEX);
    let fragment = swap(shader.fragmentShader, "#include <common>", FRAGMENT_START);
    fragment = swap(fragment, "#include <color_fragment>", SHEET);
    fragment = swap(fragment, "#include <roughnessmap_fragment>", "float roughnessFactor = min(1., sheet.b * vMade.y);");
    fragment = swap(fragment, "#include <metalnessmap_fragment>", "float metalnessFactor = vMade.z;");
    fragment = swap(fragment, "#include <normal_fragment_maps>", LEAN);
    // Polish makes a floor mirror more than its wood alone would.
    fragment = swap(
      fragment,
      "#include <lights_physical_fragment>",
      "#include <lights_physical_fragment>\nmaterial.specularColor += .07 * vMade.w;\nmaterial.specularColorBlended += .07 * vMade.w;",
    );
    fragment = swap(fragment, "#include <lights_fragment_begin>", (baked ? BAKED_LIGHT : LIGHT) + MIRRORED);
    if (fade) {
      fragment = swap(fragment, "#include <common>", "#include <common>\nuniform float fade;");
      fragment = swap(fragment, "#include <opaque_fragment>", "#include <opaque_fragment>\nif (fade > 0.) gl_FragColor.a = clamp(vPlace.y * fade, 0., 1.);");
    }
    shader.fragmentShader = start + fragment;
  };
  material.customProgramCacheKey = () => `dress ${defines.join()}`;
  return material;
}
