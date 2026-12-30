import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { cityPaths, ridgePath } from "@/lib/landscape";
import { mothWing } from "@/lib/moth";
import { readPalette } from "@/lib/theme";

import { add, ball, clay, fuse, group, softDisc, strand } from "./shapes";

/** Turns an outline made of one M and any number of C commands into a shape. */
function outline(path: string) {
  const [x, y, ...rest] = (path.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const shape = new THREE.Shape();
  shape.moveTo(x, -y);
  for (let i = 0; i + 5 < rest.length; i += 6) {
    const [a, b, c, d, e, f] = rest.slice(i, i + 6);
    shape.bezierCurveTo(a, -b, c, -d, e, -f);
  }
  return new THREE.ShapeGeometry(shape, 10);
}

export function createMoth() {
  const root = new THREE.Group();
  const paint = (color: string) =>
    new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, emissive: color, emissiveIntensity: 0.28 });
  const [hind, fore, spot] = ["#a9cfae", "#c9e6c6", "#d9764f"].map(paint);
  const wings = [-1, 1].map((side) => {
    const wing = group(root);
    wing.scale.x = side;
    add(wing, outline(mothWing.hind), hind, { shadow: false });
    add(wing, outline(mothWing.fore), fore, { at: [0, 0, 0.5], shadow: false });
    add(wing, new THREE.CircleGeometry(4.5, 16), spot, { at: [30, 19, 1], shadow: false });
    add(wing, new THREE.CircleGeometry(3.5, 16), spot, { at: [19, -18, 1], shadow: false });
    return { wing, side };
  });
  add(root, new THREE.CapsuleGeometry(4.5, 26, 6, 12), clay("#fff4e3"), { shadow: false });
  root.scale.setScalar(0.0031);
  fuse(root, { moving: wings.map(({ wing }) => wing) });
  return {
    root,
    flap(time: number) {
      const angle = 0.55 + Math.sin(time * 20) * 0.6;
      for (const { wing, side } of wings) wing.rotation.y = -side * angle;
    },
  };
}

export function createLaptop() {
  const root = new THREE.Group();
  const shell = clay("--laptop", { roughness: 0.45 });
  add(root, new RoundedBoxGeometry(1.5, 0.05, 0.95, 4, 0.024), shell, { at: [0, 0.027, -0.47] });
  const lid = group(root, [0, 0.05, 0]);
  lid.rotation.x = 0.2;
  add(lid, new RoundedBoxGeometry(1.5, 0.92, 0.045, 4, 0.022), shell, { at: [0, 0.46, 0] });
  add(lid, new THREE.PlaneGeometry(1.4, 0.82), new THREE.MeshBasicMaterial({ color: "#d9ccff" }), {
    at: [0, 0.46, -0.024],
    turn: [0, Math.PI, 0],
    shadow: false,
  });
  // A sticker on the back.
  const sticker = createMoth();
  sticker.root.position.set(0, 0.48, 0.03);
  sticker.root.scale.setScalar(0.0036);
  lid.add(sticker.root);
  fuse(root);
  return root;
}

export function createMug() {
  const root = new THREE.Group();
  const china = clay("#fff0dc", { roughness: 0.4 });
  const profile = [[0, 0], [0.13, 0], [0.155, 0.03], [0.17, 0.33], [0.15, 0.33], [0.14, 0.06], [0, 0.05]];
  add(root, new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 36), china);
  add(root, new THREE.CylinderGeometry(0.148, 0.148, 0.01, 32), clay("#6d3b2a", { roughness: 0.3 }), { at: [0, 0.285, 0] });
  add(root, new THREE.TorusGeometry(0.085, 0.024, 12, 28), china, { at: [0.19, 0.17, 0] });
  const puffs = Array.from({ length: 5 }, (_, i) => {
    const material = softDisc("#fff4e3", 0);
    return { mesh: add(root, new THREE.CircleGeometry(0.11, 20), material, { shadow: false }), material, offset: i / 5 };
  });
  fuse(root);
  return {
    root,
    update(time: number) {
      for (const { mesh, material, offset } of puffs) {
        const life = (time * 0.24 + offset) % 1;
        mesh.position.set(Math.sin(life * 6 + offset * 9) * 0.05, 0.36 + life * 0.6, 0);
        mesh.scale.setScalar(0.5 + life * 1.1);
        material.opacity = Math.sin(life * Math.PI) * 0.5;
      }
    },
  };
}

export function createPlant() {
  const root = new THREE.Group();
  const pot = [[0, 0], [0.24, 0], [0.31, 0.42], [0.35, 0.42], [0.35, 0.54], [0.28, 0.54], [0.27, 0.46], [0, 0.46]];
  add(root, new THREE.LatheGeometry(pot.map(([x, y]) => new THREE.Vector2(x, y)), 36), clay("--paint"));
  const greens = ["#83a886", "#6b8f72", "#55775f"].map((color) => clay(color));
  const leaf = ball(1, 24).scale(0.15, 0.5, 0.035).translate(0, 0.48, 0);
  for (let i = 0; i < 9; i++) {
    const holder = group(root, [0, 0.42, 0]);
    holder.rotation.y = i * 2.4;
    add(holder, leaf, greens[i % 3], { scale: 1.12 - i * 0.045, turn: [0.12 + (i / 9) * 0.85, 0, 0] });
  }
  fuse(root);
  return root;
}

export function createBooks() {
  const root = new THREE.Group();
  let y = 0;
  const books: [number, number, string, number][] = [
    [1.3, 0.19, "--paint", 0], [1.12, 0.15, "--cream", 0.09], [1.2, 0.2, "#5f7a66", -0.06], [1, 0.13, "--soft", 0.14],
  ];
  const paper = clay("#fff6e6");
  for (const [width, height, color, turn] of books) {
    const book = group(root, [0, y + height / 2, 0]);
    book.rotation.y = turn;
    const cover = clay(color);
    add(book, new RoundedBoxGeometry(width, 0.025, 0.82, 2, 0.012), cover, { at: [0, height / 2 - 0.013, 0] });
    add(book, new RoundedBoxGeometry(width, 0.025, 0.82, 2, 0.012), cover, { at: [0, -height / 2 + 0.013, 0] });
    add(book, new RoundedBoxGeometry(width, height, 0.03, 2, 0.012), cover, { at: [0, 0, 0.4] });
    add(book, new THREE.BoxGeometry(width - 0.05, height - 0.05, 0.76), paper);
    y += height;
  }
  fuse(root);
  return root;
}

/** The shade leans to the right, over the keyboard. */
export function createLamp() {
  const root = new THREE.Group();
  const paint = clay("--paint", { roughness: 0.4 });
  const brass = clay("#f0d3a6", { roughness: 0.35 });
  add(root, new THREE.CylinderGeometry(0.3, 0.33, 0.07, 40), paint, { at: [0, 0.035, 0] });
  add(root, strand([[0, 0.05, 0], [-0.06, 0.5, 0], [-0.14, 0.95, 0]], [0.03, 0.03, 0.03], 10), brass);
  add(root, ball(0.06, 20), paint, { at: [-0.14, 0.95, 0] });
  add(root, strand([[-0.14, 0.95, 0], [0.04, 1.3, 0.02], [0.24, 1.62, 0.05]], [0.03, 0.03, 0.03], 10), brass);
  const shade = group(root, [0.27, 1.64, 0.06]);
  shade.rotation.set(0.25, 0, 0.62);
  const cone = [[0.05, 0.12], [0.1, 0.1], [0.2, -0.05], [0.33, -0.3]];
  add(shade, new THREE.LatheGeometry(cone.map(([x, y]) => new THREE.Vector2(x, y)), 40), clay("--paint", { roughness: 0.4, side: THREE.DoubleSide }));
  const glow = new THREE.MeshStandardMaterial({ color: "#fff3d6", emissive: "#ffe2ab" });
  add(shade, ball(0.12, 24), glow, { at: [0, -0.14, 0], shadow: false });
  const light = new THREE.PointLight("#ffd8b4", 0, 7, 1.2);
  light.position.set(0, -0.36, 0.06);
  shade.add(light);
  fuse(root);
  return {
    root,
    setPower(power: number) {
      light.intensity = power * 2.6;
      glow.emissiveIntensity = power * 1.6;
      glow.color.set("#fff3d6").multiplyScalar(0.35 + power * 0.65);
    },
  };
}

function drawView(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const color = readPalette();
  const sky = ctx.createLinearGradient(0, 0, 0, 440);
  sky.addColorStop(0, color("--night-2"));
  sky.addColorStop(1, color("--night-6"));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 420, 500);
  ctx.fillStyle = "#fff4e3";
  for (const [x, y, r] of [[60, 60, 2], [130, 130, 3], [210, 44, 2], [250, 170, 2], [48, 190, 2], [380, 210, 2.5], [320, 40, 2]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  const ranges = [
    { seed: 11, base: 420, height: 170, mirror: true, step: 5 },
    { seed: 29, base: 430, height: 105, step: 4 },
    { seed: 5, base: 455, height: 65, step: 3 },
  ];
  for (const { step, ...range } of ranges) {
    ctx.fillStyle = color(`--night-${step}`);
    ctx.fill(new Path2D(ridgePath(420, 500, range)));
  }
  const city = cityPaths({ seed: 4, width: 420, bottom: 500, roofs: [476, 440] });
  ctx.fillStyle = color("--night-2");
  ctx.fill(new Path2D(city.blocks));
  ctx.fillStyle = "#ffc877";
  ctx.fill(new Path2D(city.windows));
}

export function createWindow() {
  const root = new THREE.Group();
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 500;
  const view = new THREE.CanvasTexture(canvas);
  view.colorSpace = THREE.SRGBColorSpace;
  const trim = clay("--cream");
  const width = 2.1;
  const height = 2.5;
  add(root, new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: view }), { shadow: false });
  add(root, ball(0.17), new THREE.MeshBasicMaterial({ color: "#fff0cf" }), { at: [0.42, 0.62, 0], scale: [1, 1, 0.2], shadow: false });
  for (const x of [-width / 2, 0, width / 2]) {
    add(root, new RoundedBoxGeometry(x ? 0.12 : 0.07, height + 0.1, 0.12, 2, 0.02), trim, { at: [x, 0, 0.05] });
  }
  for (const y of [-height / 2, 0.22, height / 2]) {
    add(root, new RoundedBoxGeometry(width + 0.12, Math.abs(y) > 1 ? 0.12 : 0.07, 0.12, 2, 0.02), trim, { at: [0, y, 0.05] });
  }
  add(root, new RoundedBoxGeometry(width + 0.4, 0.09, 0.34, 2, 0.03), trim, { at: [0, -height / 2 - 0.08, 0.14] });
  add(root, new THREE.CapsuleGeometry(0.035, width + 1, 6, 12), clay("--paint"), { at: [0, height / 2 + 0.24, 0.22], turn: [0, 0, Math.PI / 2] });

  // Curtains, folded by a wave along their width.
  const cloth = clay("--cloth", { side: THREE.DoubleSide, roughness: 1 });
  for (const side of [-1, 1]) {
    const geometry = new THREE.PlaneGeometry(0.62, height + 0.5, 40, 20);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const down = 0.5 - y / (height + 0.5);
      position.setZ(i, Math.sin(x * 42) * 0.045);
      position.setX(i, x * (1 - 0.34 * Math.sin(down * Math.PI)) + side * 0.1 * Math.sin(down * Math.PI));
    }
    geometry.computeVertexNormals();
    add(root, geometry, cloth, { at: [side * (width / 2 + 0.06), -0.03, 0.24] });
  }
  fuse(root);
  return {
    root,
    /** Draws the view again in the colours of the current theme. */
    repaint() {
      drawView(canvas);
      view.needsUpdate = true;
    },
  };
}

export function createStringLights(from: number, to: number) {
  const root = new THREE.Group();
  const sag = (t: number) => -0.34 * Math.sin(((t * 2) % 1) * Math.PI);
  const points = Array.from({ length: 21 }, (_, i): [number, number, number] => {
    const t = i / 20;
    return [THREE.MathUtils.lerp(from, to, t), sag(t), 0];
  });
  add(root, strand(points, [0.009, 0.009], 6, 90), clay("--night-4"), { shadow: false });
  const colors = ["#ffd68a", "#f6b0c0", "#d8bdf0", "#bfe0c0"].map((color) => ({
    bulb: new THREE.MeshBasicMaterial({ color }),
    halo: softDisc(color, 0.5),
  }));
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const { bulb, halo } = colors[i % 4];
    add(root, ball(0.05, 16), bulb, { at: [THREE.MathUtils.lerp(from, to, t), sag(t) - 0.07, 0], scale: [1, 1.3, 1], shadow: false });
    add(root, new THREE.CircleGeometry(0.27, 28), halo, { at: [THREE.MathUtils.lerp(from, to, t), sag(t) - 0.07, 0.01], shadow: false });
  }
  fuse(root, { glass: true });
  return root;
}
