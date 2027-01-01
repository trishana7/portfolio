// How lamps and windows light the house. Nothing in a room moves, so this is
// worked out once for every corner of every shape.

import type { Shine } from "../paints";
import { DEEP, furniture, HALL, HIGH, type Room, type Solid, THICK, WIDE } from "./house";

/** Where the lamps hang, in the room's own measures. */
export const LAMP_HIGH = 100;
export function lampsOf({ name, w, h }: Room) {
  const across = name === "hall" ? [0, 1, 2].map((i) => i * (WIDE + THICK) + WIDE / 2) : [w / 2];
  return across.map((x) => ({ x, y: h / 2 }));
}

/** Light from several points around the lamp, so that shadows have soft edges. */
const AROUND = Array.from({ length: 7 }, (_, i) => ({
  x: i ? Math.cos((i / 6) * Math.PI * 2) * 15 : 0,
  y: i ? Math.sin((i / 6) * Math.PI * 2) * 15 : 0,
}));
/** The way to the moon: along the wall, up, and out of the window. */
export const MOON = { x: 0.16, z: 0.62, y: -0.77 };

/** Those of them that could be between a place and anywhere in this box. There are few, and they are asked for every ray. */
const close: Solid[] = [];
function gather(solids: Solid[], x: number, y: number, z: number, fromX: number, toX: number, fromY: number, toY: number, toZ: number) {
  close.length = 0;
  for (const solid of solids) {
    if (solid.tall < z || (solid.low ?? 0) > toZ) continue;
    if (solid.x > Math.max(x, toX) || solid.x + solid.w < Math.min(x, fromX)) continue;
    if (solid.y > Math.max(y, toY) || solid.y + solid.h < Math.min(y, fromY)) continue;
    close.push(solid);
  }
}

/** Whether one of the close things stands between two places. */
function blocked(x: number, y: number, z: number, dx: number, dy: number, dz: number) {
  const overX = 1 / (dx || 1e-9);
  const overY = 1 / (dy || 1e-9);
  const overZ = 1 / (dz || 1e-9);
  for (const { x: left, y: top, w, h, low = 0, tall } of close) {
    // A little smaller than it is, so that nothing is in its own shadow.
    const ax = (left + 1.5 - x) * overX;
    const bx = (left + w - 1.5 - x) * overX;
    const ay = (top + 1.5 - y) * overY;
    const by = (top + h - 1.5 - y) * overY;
    const az = (low + 1 - z) * overZ;
    const bz = (tall - 1.5 - z) * overZ;
    const enter = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz));
    // Books on a shelf and the legs of a chair do not stand in their own way.
    if (enter < 0) continue;
    const leave = Math.min(0.98, Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz));
    if (Math.max(0.02, enter) < leave) return true;
  }
  return false;
}

/** Three lights: what is everywhere, the lamps, and the moon. */
export function shineOf(room: Room): Shine {
  const { solids, window: pane } = furniture[room.name];
  const lamps = lampsOf(room);
  const deep = room.name === "hall" ? HALL : DEEP;
  /** How much a wall, the floor or the ceiling darkens what is next to it. */
  const near = (far: number, along: number) => (along < 0.5 && far < 110 ? 1 - 0.3 * Math.exp(-Math.max(0, far) / 16) : 1);

  return (at, facing, into, place) => {
    // Corners are darker, and so is the floor next to something heavy.
    let open = 0.84 + facing.y * 0.16;
    open *= near(at.x, facing.x) * near(room.w - at.x, -facing.x);
    open *= near(at.z, facing.z) * near(deep - at.z, -facing.z);
    open *= near(at.y, facing.y) * near(HIGH - at.y, -facing.y);
    if (facing.y > 0.5 && at.y < 2) {
      for (const { x, y, w, h, low = 0 } of solids) {
        const dx = Math.max(x - at.x, 0, at.x - x - w);
        const dy = Math.max(y - at.z, 0, at.z - y - h);
        open *= 1 - (low > 20 ? 0.12 : 0.34) * Math.exp(-Math.hypot(dx, dy) / 9);
      }
    }

    let lamp = 0;
    const [fromX, fromY, fromZ] = [at.x + facing.x, at.z + facing.z, at.y + facing.y];
    for (const { x, y } of lamps) {
      if (Math.hypot(x - at.x, y - at.z) > 435) continue;
      gather(solids, fromX, fromY, fromZ, x - 16, x + 16, y - 16, y + 16, LAMP_HIGH);
      for (const around of AROUND) {
        const dx = x + around.x - at.x;
        const dy = y + around.y - at.z;
        const dz = LAMP_HIGH - 8 - at.y;
        const away = Math.hypot(dx, dy, dz) || 1;
        if (away > 420) continue;
        const towards = (dx * facing.x + dy * facing.z + dz * facing.y) / away;
        // The shade lets a soft light through to the ceiling.
        const bright = dz < 0 ? 0.3 : Math.max(0, towards);
        if (bright <= 0) continue;
        if (dz > 0 && close.length > 0 && blocked(fromX, fromY, fromZ, dx, dy, dz)) continue;
        lamp += bright / (1 + (away / 120) ** 2) / AROUND.length;
      }
    }

    let moon = 0;
    const towards = MOON.x * facing.x + MOON.y * facing.z + MOON.z * facing.y;
    if (pane && towards > 0 && at.z > 1) {
      const far = at.z / -MOON.y;
      const x = at.x + MOON.x * far;
      const z = at.y + MOON.z * far;
      const inside = Math.abs(x - pane.x) < pane.w / 2 && z > pane.low && z < pane.tall;
      if (inside) {
        gather(solids, fromX, fromY, fromZ, x - 2, x + 2, -2, 2, z + 2);
        if (!blocked(fromX, fromY, fromZ, MOON.x * far, MOON.y * far, MOON.z * far)) moon = towards;
      }
    }
    into[place] = open;
    into[place + 1] = lamp;
    into[place + 2] = moon;
  };
}
