// A flat mirror: the place drawn once more, from the other side of a floor, a wall or
// the water. What stands in front of it looks into the picture that this makes.
import * as THREE from "three";

/** Only drawn in mirrors. Things there are simpler, because you see them small and blurred. */
export const IN_MIRROR = 1;

type Options = {
  /** Smaller copies of the picture, for floors that are not perfectly smooth. */
  soft?: boolean;
  samples?: number;
};

export function createMirror({ soft = false, samples = 0 }: Options = {}) {
  const target = new THREE.WebGLRenderTarget(8, 8, {
    type: THREE.HalfFloatType,
    samples,
    generateMipmaps: soft,
    minFilter: soft ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
  });
  const eye = new THREE.PerspectiveCamera();
  /** From a place in the world to where it is in the picture. */
  const matrix = new THREE.Matrix4();
  const size = new THREE.Vector2(8, 8);
  const turn = new THREE.Matrix4();
  const from = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const plane = new THREE.Plane();
  const cut = new THREE.Vector4();
  const corner = new THREE.Vector4();

  /** Puts the eye behind the mirror. At is any place on it, and facing is the side that shines. */
  function aim(camera: THREE.PerspectiveCamera, at: THREE.Vector3, facing: THREE.Vector3) {
    from.setFromMatrixPosition(camera.matrixWorld);
    turn.extractRotation(camera.matrixWorld);
    eye.position.subVectors(at, from).reflect(facing).negate().add(at);
    ahead.set(0, 0, -1).applyMatrix4(turn).add(from);
    ahead.subVectors(at, ahead).reflect(facing).negate().add(at);
    eye.up.set(0, 1, 0).applyMatrix4(turn).reflect(facing);
    eye.lookAt(ahead);
    eye.far = camera.far;
    eye.updateMatrixWorld();
    const view = eye.projectionMatrix.copy(camera.projectionMatrix);
    // The picture is the other way round, and so is any shift in it.
    view.elements[8] *= -1;
    view.elements[12] *= -1;
    matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    matrix.multiply(view).multiply(eye.matrixWorldInverse);

    // Nothing behind the mirror gets into the picture. See terathon.com/lengyel/Lengyel-Oblique.pdf
    plane.setFromNormalAndCoplanarPoint(facing, at).applyMatrix4(eye.matrixWorldInverse);
    cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    corner.set(
      (Math.sign(cut.x) + view.elements[8]) / view.elements[0],
      (Math.sign(cut.y) + view.elements[9]) / view.elements[5],
      -1,
      (1 + view.elements[10]) / view.elements[14],
    );
    cut.multiplyScalar(2 / cut.dot(corner));
    view.elements[2] = cut.x;
    view.elements[6] = cut.y;
    view.elements[10] = cut.z + 1;
    view.elements[14] = cut.w;
    eye.projectionMatrixInverse.copy(view).invert();
  }

  return {
    texture: target.texture,
    target,
    matrix,
    size,
    /** Which things it shows. */
    layers: eye.layers,
    eye,
    aim,
    draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, wide: number, tall: number) {
      if (target.width !== wide || target.height !== tall) target.setSize(wide, tall);
      size.set(wide, tall);
      const shadows = renderer.shadowMap.autoUpdate;
      const waiting = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = shadows;
      renderer.shadowMap.needsUpdate = waiting;
    },
  };
}

export type Mirror = ReturnType<typeof createMirror>;

type EchoOptions = {
  /** The light for each corner is known. Otherwise light comes from above, from below and from one side. */
  baked?: boolean;
  /** Above, below and beside. Or, if it is baked, the three lights of the house. */
  light: { value: THREE.Color[] };
  /** Where the light from the side comes from. */
  sun?: THREE.Vector3;
  /** At this height above the floor, things are as blurred as they get. */
  high?: number;
  fog?: boolean;
};

/** The simple look of things in a mirror. How high they are is kept too, for the blur. */
export function createEcho({ baked = false, light, sun, high = 110, fog = false }: EchoOptions, options: THREE.ShaderMaterialParameters = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    fog,
    defines: baked ? { BAKED: "" } : {},
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      light,
      sun: { value: sun ?? new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
      diffuse: { value: new THREE.Color("#ffffff") },
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      #ifdef BAKED
        attribute vec3 share;
      #endif
      uniform vec3 light[3];
      uniform vec3 sun;
      uniform vec3 diffuse;
      varying vec3 vColor;
      varying float vHigh;
      void main() {
        vec4 place = vec4(position, 1.);
        vec3 facing = normal;
        #ifdef USE_INSTANCING
          place = instanceMatrix * place;
          facing = mat3(instanceMatrix) * facing;
        #endif
        place = modelMatrix * place;
        vColor = diffuse;
        #ifdef USE_COLOR
          vColor *= color;
        #endif
        #ifdef BAKED
          vColor *= light[0] * share.x + light[1] * share.y + light[2] * share.z;
        #else
          facing = normalize(mat3(modelMatrix) * facing);
          vColor *= mix(light[1], light[0], facing.y * .5 + .5) + light[2] * max(0., dot(facing, sun));
        #endif
        vHigh = place.y / ${high.toFixed(1)};
        vec4 mvPosition = viewMatrix * place;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      varying vec3 vColor;
      varying float vHigh;
      void main() {
        gl_FragColor = vec4(vColor, clamp(vHigh, 0., 1.));
        #include <fog_fragment>
      }`,
    ...options,
  });
}
