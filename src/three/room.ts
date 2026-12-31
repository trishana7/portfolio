import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { cityPaths, ridgePath } from "@/lib/landscape";
import { mothWing } from "@/lib/moth";
import { readPalette } from "@/lib/theme";

import { add, ball, clay, framed, frond, fuse, group, moulding, sheet, softBox, softDisc, strand, turned, type Vec } from "./shapes";

const BRASS = "#d9a94e";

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
  add(root, new THREE.CapsuleGeometry(4.5, 26, 6, 12), clay("#fff4e3", "fur"), { shadow: false });
  // Feelers.
  for (const side of [-1, 1]) {
    add(root, strand([[side * 1.5, 16, 1], [side * 7, 26, 3], [side * 15, 31, 3]], [0.9, 0.7, 1.1], 6, 12), clay("#8a6a4a"), { shadow: false });
  }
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
  const shell = clay("--laptop", { of: "plain", rough: 0.5 });
  const dark = clay("#2b2636", { of: "plain", rough: 0.9 });
  add(root, new RoundedBoxGeometry(1.5, 0.05, 0.95, 4, 0.024), shell, { at: [0, 0.027, -0.47] });
  const lid = group(root, [0, 0.05, 0]);
  lid.rotation.x = 0.2;
  add(lid, new RoundedBoxGeometry(1.5, 0.92, 0.045, 4, 0.022), shell, { at: [0, 0.46, 0] });
  add(lid, new THREE.PlaneGeometry(1.4, 0.82), new THREE.MeshBasicMaterial({ color: "#d9ccff" }), {
    at: [0, 0.46, -0.024],
    turn: [0, Math.PI, 0],
    shadow: false,
  });
  // A hinge, feet, and what you plug things into.
  add(root, new THREE.CylinderGeometry(0.026, 0.026, 1.16, 18).rotateZ(Math.PI / 2), dark, { at: [0, 0.052, 0.002] });
  for (const x of [-0.65, 0.65]) add(root, new THREE.CylinderGeometry(0.032, 0.032, 1, 18).rotateZ(Math.PI / 2).scale(0.14, 1, 1), shell, { at: [x, 0.052, 0.002] });
  for (const x of [-0.6, 0.6]) for (const z of [-0.1, -0.84]) add(root, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14), dark, { at: [x, 0.002, z] });
  for (const side of [-1, 1]) for (const [z, long] of [[-0.14, 0.07], [-0.26, 0.09], [-0.38, 0.05]]) add(root, softBox(0.012, 0.018, long, 0.004), dark, { at: [side * 0.748, 0.028, z] });
  add(lid, framed(1.47, 0.89, [[0, 0], [0.006, 0.003], [0.014, 0.003], [0.02, 0]], true), shell, { at: [0, 0.46, 0.0225] });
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
  const china = clay("#fff0dc", { of: "plain", rough: 0.35 });
  const glaze = clay("--paint", { of: "plain", rough: 0.35 });
  // A cork mat, and a mug that was turned by hand and dipped in glaze.
  add(root, turned([[0, 0], [0.235, 0], [0.242, 0.006], [0.242, 0.016], [0.235, 0.021], [0, 0.021]], 48), clay("#c79a6b", "rug"));
  add(root, turned([
    [0.12, 0.02], [0.13, 0.024], [0.13, 0.034], [0.148, 0.045], [0.157, 0.07], [0.161, 0.12], [0.1595, 0.13], [0.164, 0.17], [0.1625, 0.18], [0.168, 0.24],
    [0.1665, 0.25], [0.171, 0.335], [0.172, 0.349], [0.167, 0.354], [0.16, 0.35], [0.157, 0.335], [0.146, 0.09], [0, 0.07],
  ], 56), china);
  add(root, sheet((u, v) => {
    const turn = -u * Math.PI * 2;
    // Glaze never ends in a straight line.
    const top = 0.128 + Math.sin(turn * 3 + 1) * 0.012 + Math.sin(turn * 7) * 0.006;
    const y = 0.046 + v * (top - 0.046);
    const r = 0.1495 + THREE.MathUtils.smoothstep(y, 0.045, 0.12) * 0.0145;
    return [Math.cos(turn) * r, y, Math.sin(turn) * r];
  }, 64, 8), glaze);
  add(root, new THREE.CylinderGeometry(0.153, 0.153, 0.008, 40), clay("#6d3b2a", { of: "plain", rough: 0.2 }), { at: [0, 0.302, 0] });
  add(root, new THREE.TorusGeometry(0.151, 0.004, 6, 48).rotateX(Math.PI / 2), clay("#b0764c", { of: "plain", rough: 0.3 }), { at: [0, 0.306, 0] });
  add(root, strand([[0.155, 0.285, 0], [0.225, 0.3, 0], [0.285, 0.25, 0], [0.28, 0.16, 0], [0.22, 0.105, 0], [0.15, 0.105, 0]], [0.028, 0.024, 0.022, 0.022, 0.024, 0.027], 14, 36), china);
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
        mesh.position.set(Math.sin(life * 6 + offset * 9) * 0.05, 0.38 + life * 0.6, 0);
        mesh.scale.setScalar(0.5 + life * 1.1);
        material.opacity = Math.sin(life * Math.PI) * 0.5;
      }
    },
  };
}

export function createPlant() {
  const root = new THREE.Group();
  const earthen = clay("--paint", { of: "plaster", span: 40 });
  add(root, turned([[0, 0], [0.3, 0], [0.36, 0.05], [0.365, 0.065], [0.35, 0.07], [0.3, 0.03], [0, 0.025]], 48), earthen);
  add(root, turned([
    [0.22, 0.028], [0.245, 0.03], [0.262, 0.12], [0.268, 0.124], [0.272, 0.15], [0.268, 0.156], [0.31, 0.4], [0.318, 0.418], [0.345, 0.422], [0.355, 0.436],
    [0.36, 0.53], [0.352, 0.546], [0.31, 0.548], [0.3, 0.538], [0.292, 0.46],
  ], 48), earthen);
  // Soil with small stones on it.
  add(root, turned([[0.3, 0], [0.2, 0.018], [0.08, 0.03], [0, 0.03]], 30), clay("#4a3027", "rug"), { at: [0, 0.475, 0] });
  const pebble = clay("#cbbfb2", "stone");
  for (let i = 0; i < 16; i++) {
    const far = 0.1 + ((i * 7) % 10) * 0.017;
    add(root, new THREE.IcosahedronGeometry(0.018 + (i % 3) * 0.006, 1), pebble, { at: [Math.cos(i * 2.4) * far, 0.5, Math.sin(i * 2.4) * far], scale: [1.2, 0.7, 1], turn: [0, i, 0] });
  }
  const greens = ["#83a886", "#6b8f72", "#55775f"].map((color) => clay(color, { of: "leaf", span: 9 }));
  for (let i = 0; i < 14; i++) {
    const holder = group(root, [0, 0.46, 0]);
    holder.rotation.y = i * 2.4;
    const long = 1.12 - i * 0.03;
    const leaf = group(holder);
    leaf.rotation.x = 0.06 + (i / 14) * 0.8;
    add(leaf, frond(long, 0.31, 0.16 + (i / 14) * 0.3), greens[i % 3], { at: [0, 0.06, 0] });
    add(leaf, strand([[0, -0.05, 0], [0, 0.03, 0.002], [0, 0.12, 0.006]], [0.014, 0.014, 0.009], 8, 6), greens[2]);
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
  const paper = clay("#fff6e6", "paper");
  const shadow = clay("#dccbb2", "paper");
  const gold = clay(BRASS, "metal");
  for (const [i, [width, height, color, turn]] of books.entries()) {
    const book = group(root, [0, y + height / 2, 0]);
    book.rotation.y = turn;
    const cover = clay(color, i % 2 ? "cloth" : { of: "leather", span: 20 });
    add(book, new RoundedBoxGeometry(width, 0.025, 0.82, 2, 0.012), cover, { at: [0, height / 2 - 0.013, 0] });
    add(book, new RoundedBoxGeometry(width, 0.025, 0.82, 2, 0.012), cover, { at: [0, -height / 2 + 0.013, 0] });
    // A round back with raised bands, a title and golden lines.
    const spine = (r: number, long: number) => new THREE.CylinderGeometry(r, r, long, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, 0.42);
    add(book, spine(height / 2, width), cover, { at: [0, 0, 0.395] });
    for (const x of [-0.4, -0.24, 0.24, 0.4]) add(book, spine(height / 2 + 0.007, 0.022), cover, { at: [x * width, 0, 0.396] });
    for (const x of [-0.44, -0.32, 0.32, 0.44]) add(book, spine(height / 2 + 0.002, 0.008), gold, { at: [x * width, 0, 0.396], shadow: false });
    add(book, spine(height / 2 + 0.002, width * 0.26), i % 2 ? clay("--deep", "leather") : clay("--cream", "paper"), { at: [0, 0, 0.396], shadow: false });
    for (const y of [-0.2, 0.05]) add(book, spine(height / 2 + 0.004, width * 0.18).scale(1, 0.1, 1), gold, { at: [0, y * height, 0.397], shadow: false });
    add(book, new THREE.BoxGeometry(width - 0.05, height - 0.05, 0.76), paper);
    // The edges of the pages.
    const sheets = Math.round(height / 0.018);
    for (let n = 1; n < sheets; n++) {
      const at = (n / sheets - 0.5) * (height - 0.05);
      for (const side of [-1, 1]) add(book, new THREE.BoxGeometry(0.002, 0.003, 0.75), shadow, { at: [side * (width / 2 - 0.0245), at, 0], shadow: false });
    }
    y += height;
  }
  fuse(root);
  return root;
}

/** The shade leans to the right, over the keyboard. */
export function createLamp() {
  const root = new THREE.Group();
  const paint = clay("--paint", { of: "plain", rough: 0.45 });
  const brass = clay("#f0d3a6", { of: "metal", rough: 0.9 });
  const dark = clay("#3a2c33", { of: "plain", rough: 0.9 });
  add(root, turned([[0, 0], [0.32, 0], [0.33, 0.01], [0.33, 0.034], [0.322, 0.044], [0.3, 0.05], [0.29, 0.066], [0.27, 0.074], [0.09, 0.08], [0.075, 0.1], [0.05, 0.106], [0.045, 0.13], [0, 0.13]], 56), paint);
  add(root, new THREE.TorusGeometry(0.296, 0.007, 8, 56).rotateX(Math.PI / 2), brass, { at: [0, 0.055, 0] });
  // A switch, and a cable that runs off the back of the desk.
  add(root, turned([[0.028, 0], [0.028, 0.012], [0.02, 0.016], [0.02, 0.034], [0.014, 0.04], [0, 0.041]], 20), brass, { at: [0.17, 0.076, 0.1] });
  add(root, strand([[-0.28, 0.026, -0.1], [-0.5, 0.013, -0.12], [-0.86, 0.013, -0.3], [-1.04, 0.013, -0.75], [-1.02, 0.013, -1.3], [-1.05, 0.012, -1.72]], [0.012, 0.012], 7, 36), dark);
  add(root, strand([[0, 0.05, 0], [-0.06, 0.5, 0], [-0.14, 0.95, 0]], [0.03, 0.03, 0.03], 10), brass);
  for (const [x, y, z] of [[-0.14, 0.95, 0], [0.24, 1.62, 0.05]]) {
    add(root, ball(0.06, 24), paint, { at: [x, y, z] });
    // A screw to set it with.
    add(root, turned([[0.034, 0], [0.034, 0.016], [0.022, 0.022], [0.022, 0.034], [0, 0.036]], 18).rotateX(Math.PI / 2), brass, { at: [x, y, z + 0.046] });
  }
  for (const [x, y] of [[-0.052, 0.45], [0.046, 1.31]]) add(root, ball(0.041, 18), brass, { at: [x, y, x > 0 ? 0.021 : 0], scale: [1, 0.7, 1] });
  add(root, strand([[-0.14, 0.95, 0], [0.04, 1.3, 0.02], [0.24, 1.62, 0.05]], [0.03, 0.03, 0.03], 10), brass);
  const shade = group(root, [0.27, 1.64, 0.06]);
  shade.rotation.set(0.25, 0, 0.62);
  // The outside, a rolled edge, and the inside.
  const cone: [number, number][] = [
    [0, 0.165], [0.03, 0.163], [0.036, 0.15], [0.05, 0.146], [0.056, 0.125], [0.1, 0.102], [0.13, 0.066], [0.2, -0.05], [0.262, -0.165], [0.33, -0.295],
    [0.338, -0.3], [0.338, -0.308], [0.33, -0.312], [0.322, -0.304], [0.254, -0.165], [0.19, -0.05], [0.12, 0.06], [0.04, 0.09], [0, 0.09],
  ];
  add(shade, turned([...cone].reverse(), 56), clay("--paint", { of: "plain", rough: 0.45 }));
  add(shade, new THREE.TorusGeometry(0.052, 0.006, 8, 36).rotateX(Math.PI / 2), brass, { at: [0, 0.142, 0], shadow: false });
  add(shade, turned([[0.045, 0], [0.045, 0.07], [0.05, 0.075], [0.05, 0.11]], 20), brass, { at: [0, -0.04, 0], shadow: false });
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
  const trim = clay("--cream", { of: "wood", rough: 0.8, span: 90 });
  const brass = clay(BRASS, "metal");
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
  // Grooves around the frame, a sill with a strip under it, and a handle.
  add(root, framed(width + 0.24, height + 0.24, [[0, 0], [0, 0.1], [0.012, 0.118], [0.03, 0.118], [0.038, 0.106], [0.054, 0.106], [0.062, 0.122], [0.09, 0.122], [0.105, 0.1]], true), trim);
  for (const x of [-width / 4, width / 4]) {
    for (const [y, tall] of [[0.735, 0.93], [-0.515, 1.36]]) {
      add(root, framed(width / 2 - 0.09, tall, [[0, 0.085], [0.012, 0.078], [0.022, 0.05], [0.03, 0.048], [0.034, 0.02]], true), trim, { at: [x, y, 0] });
    }
  }
  add(root, new RoundedBoxGeometry(width + 0.4, 0.09, 0.34, 2, 0.03), trim, { at: [0, -height / 2 - 0.08, 0.14] });
  add(root, moulding([[0.02, -0.13], [0.05, -0.12], [0.06, -0.08], [0.12, -0.05], [0.13, 0]], width + 0.24, 4), trim, { at: [-width / 2 - 0.12, -height / 2 - 0.12, 0] });
  add(root, softBox(0.045, 0.16, 0.02, 0.008), brass, { at: [0, -0.1, 0.12] });
  add(root, strand([[0, -0.1, 0.13], [0, -0.1, 0.165], [0.02, -0.105, 0.18], [0.11, -0.12, 0.18]], [0.013, 0.013, 0.014, 0.01], 10, 16), brass);
  const rod = clay("--paint", { of: "wood", rough: 0.7 });
  const high = height / 2 + 0.24;
  add(root, new THREE.CapsuleGeometry(0.035, width + 1, 6, 16), rod, { at: [0, high, 0.22], turn: [0, 0, Math.PI / 2] });
  for (const side of [-1, 1]) {
    add(root, turned([[0.036, 0], [0.05, 0.012], [0.05, 0.03], [0.034, 0.045], [0.06, 0.09], [0.066, 0.125], [0.05, 0.165], [0.018, 0.19], [0, 0.195]], 26), rod, { at: [side * (width / 2 + 0.5), high, 0.22], turn: [0, 0, side * -Math.PI / 2] });
    for (let i = 0; i < 7; i++) {
      add(root, new THREE.TorusGeometry(0.052, 0.009, 6, 14).rotateY(Math.PI / 2), brass, { at: [side * (width / 2 + 0.06) + (i / 6 - 0.5) * 0.56, high - 0.012, 0.22], shadow: false });
    }
  }

  // Curtains, folded by a wave along their width.
  const cloth = clay("--cloth", "cloth", { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const geometry = new THREE.PlaneGeometry(0.62, height + 0.5, 60, 16);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const down = 0.5 - y / (height + 0.5);
      // The folds are not all the same, and they open towards the floor.
      position.setZ(i, Math.sin(x * 42 + Math.sin(down * 5) * 0.35) * (0.034 + down * 0.018) + Math.sin(x * 17 + 1) * 0.012);
      position.setX(i, x * (1 - 0.34 * Math.sin(down * Math.PI)) + side * 0.1 * Math.sin(down * Math.PI));
    }
    geometry.computeVertexNormals();
    add(root, geometry, cloth, { at: [side * (width / 2 + 0.06), -0.03, 0.24] });
    // A hem at the bottom.
    const hem = Array.from({ length: 41 }, (_, i): Vec => {
      const x = (i / 40 - 0.5) * 0.61;
      return [x + side * (width / 2 + 0.06), -0.03 - (height + 0.5) / 2 + 0.07, 0.24 + Math.sin(x * 42 + Math.sin(4.9) * 0.35) * 0.052 + Math.sin(x * 17 + 1) * 0.012 + 0.004];
    });
    add(root, strand(hem, [0.005, 0.005], 4, 60), cloth, { shadow: false });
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
  const wire = clay("--night-4");
  add(root, strand(points, [0.009, 0.009], 6, 90), wire, { shadow: false });
  const cap = turned([[0.012, 0.1], [0.024, 0.09], [0.03, 0.075], [0.03, 0.05], [0.034, 0.046], [0.034, 0.03]].reverse() as [number, number][], 16);
  const colors = ["#ffd68a", "#f6b0c0", "#d8bdf0", "#bfe0c0"].map((color) => ({
    bulb: new THREE.MeshBasicMaterial({ color }),
    halo: softDisc(color, 0.5),
  }));
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const { bulb, halo } = colors[i % 4];
    add(root, cap, wire, { at: [THREE.MathUtils.lerp(from, to, t), sag(t) - 0.07, 0], shadow: false });
    add(root, ball(0.05, 16), bulb, { at: [THREE.MathUtils.lerp(from, to, t), sag(t) - 0.07, 0], scale: [1, 1.3, 1], shadow: false });
    add(root, new THREE.CircleGeometry(0.27, 28), halo, { at: [THREE.MathUtils.lerp(from, to, t), sag(t) - 0.07, 0.01], shadow: false });
  }
  fuse(root, { glass: true });
  return root;
}

/** The desk: a polished top with a rounded edge, and drawers under it. */
export function createDesk() {
  const root = new THREE.Group();
  const top = clay("--wood-edge", { of: "wood", rough: 0.5, mirror: 1, span: 64 });
  const wood = clay("--wood", { of: "wood", span: 64 });
  const brass = clay(BRASS, "metal");
  add(root, new RoundedBoxGeometry(60, 0.16, 3.4, 4, 0.05), top, { at: [0, -0.08, -0.35] });
  add(root, new THREE.BoxGeometry(60, 4, 0.1), wood, { at: [0, -2.1, 1.15] });
  add(root, moulding([[0.02, -0.13], [0.03, -0.1], [0.06, -0.085], [0.07, -0.05], [0.11, -0.02], [0.115, 0]], 60, 1), wood, { at: [-30, -0.15, 1.2] });
  for (let i = -5; i <= 2; i++) {
    const x = i * 2.35 + 0.25;
    add(root, framed(2.16, 0.62, [[0, 0], [0, 0.03], [0.014, 0.042], [0.06, 0.042], [0.075, 0.02], [0.1, 0.02], [0.13, 0.036]]), wood, { at: [x, -0.66, 1.2] });
    // A handle that hangs from two studs.
    for (const side of [-1, 1]) add(root, turned([[0.036, 0], [0.036, 0.008], [0.018, 0.014], [0.018, 0.034], [0.026, 0.042], [0, 0.05]], 18).rotateX(Math.PI / 2), brass, { at: [x + side * 0.17, -0.63, 1.235] });
    add(root, strand([[x - 0.17, -0.63, 1.27], [x - 0.15, -0.7, 1.285], [x, -0.725, 1.29], [x + 0.15, -0.7, 1.285], [x + 0.17, -0.63, 1.27]], [0.011, 0.014, 0.011], 8, 18), brass);
  }
  fuse(root);
  return { root, top };
}
