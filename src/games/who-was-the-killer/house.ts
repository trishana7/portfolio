// The house of Who Was the Killer, seen from above: a hall with three rooms on
// each side. No drawing in here. x goes right, y goes down, and z is up.
import type { Spot } from "../eye";
import { crossRect, leaveRect, leaveRound, type Point, type Round, type Wall } from "../walls";
import type { Case } from "./cases";

/** The size of a room, of the hall, and of the walls between them. */
export const WIDE = 300;
export const DEEP = 260;
export const HALL = 150;
export const THICK = 12;
export const HIGH = 132;
export const DOOR = { wide: 76, tall: 102 };
export const HOUSE = { w: WIDE * 3 + THICK * 2, h: DEEP * 2 + THICK * 2 + HALL };
/** How wide you are, from the middle. */
export const BODY = 14;

export type RoomName =
  | "kitchen" | "library" | "bedroom" | "music room" | "bathroom" | "garden room" | "hall"
  | "boat room" | "dining room" | "office" | "tea room";

/** Something that stands in a room. It goes from low to tall. */
export type Solid = Wall & { tall: number; low?: number };

type Furniture = {
  solids: Solid[];
  /** Places where something can be hidden. */
  spots: Record<string, Spot>;
  /** The window in the back wall. x is its middle. */
  window?: { x: number; w: number; low: number; tall: number };
};

/** Every room has its back wall at y = 0 and its door in the middle of the front. */
export const furniture: Record<RoomName, Furniture> = {
  kitchen: {
    solids: [
      { x: 0, y: 0, w: 198, h: 43, tall: 44 },
      { x: 238, y: 0, w: 62, h: 46, tall: 112 },
      { x: 66, y: 118, w: 96, h: 58, tall: 42, low: 37 },
      { x: 42, y: 138, w: 18, h: 18, tall: 25 },
      { x: 168, y: 138, w: 18, h: 18, tall: 25 },
    ],
    spots: {
      table: { x: 114, y: 147, z: 50 },
      drawer: { x: 150, y: 46, z: 34 },
      cupboard: { x: 268, y: 48, z: 60 },
    },
    window: { x: 98, w: 74, low: 60, tall: 112 },
  },
  library: {
    solids: [
      { x: 6, y: 0, w: 124, h: 26, tall: 116 },
      { x: 0, y: 62, w: 26, h: 124, tall: 116 },
      { x: 186, y: 34, w: 100, h: 48, tall: 42, low: 6 },
      { x: 238, y: 190, w: 52, h: 52, tall: 34 },
    ],
    spots: {
      floor: { x: 150, y: 151, z: 20 },
      desk: { x: 236, y: 60, z: 48 },
      shelf: { x: 68, y: 30, z: 62 },
    },
    window: { x: 236, w: 70, low: 50, tall: 114 },
  },
  bedroom: {
    solids: [
      { x: 14, y: 0, w: 98, h: 146, tall: 33 },
      { x: 118, y: 0, w: 28, h: 28, tall: 32 },
      { x: 262, y: 40, w: 38, h: 98, tall: 112 },
      { x: 166, y: 14, w: 20, h: 20, tall: 24 },
    ],
    spots: {
      basket: { x: 176, y: 24, z: 28 },
      bedside: { x: 132, y: 16, z: 38 },
      wardrobe: { x: 258, y: 89, z: 58 },
    },
    window: { x: 206, w: 72, low: 46, tall: 114 },
  },
  "music room": {
    solids: [
      { x: 28, y: 0, w: 126, h: 52, tall: 62 },
      { x: 62, y: 64, w: 56, h: 20, tall: 24 },
      { x: 250, y: 84, w: 50, h: 112, tall: 26 },
      { x: 254, y: 10, w: 32, h: 32, tall: 70 },
    ],
    spots: {
      piano: { x: 91, y: 38, z: 56 },
      sofa: { x: 262, y: 140, z: 32 },
      bench: { x: 90, y: 74, z: 30 },
    },
    window: { x: 206, w: 60, low: 46, tall: 114 },
  },
  bathroom: {
    solids: [
      { x: 18, y: 6, w: 140, h: 58, tall: 34 },
      { x: 258, y: 62, w: 42, h: 52, tall: 46 },
      { x: 186, y: 10, w: 26, h: 26, tall: 25 },
    ],
    spots: {
      cabinet: { x: 288, y: 88, z: 68 },
      tub: { x: 88, y: 60, z: 40 },
      stool: { x: 199, y: 23, z: 30 },
    },
    window: { x: 200, w: 50, low: 64, tall: 112 },
  },
  "garden room": {
    solids: [
      { x: 10, y: 14, w: 40, h: 40, tall: 34 },
      { x: 248, y: 14, w: 40, h: 40, tall: 34 },
      { x: 12, y: 196, w: 34, h: 34, tall: 30 },
      { x: 122, y: 92, w: 56, h: 56, tall: 40, low: 36 },
      { x: 84, y: 108, w: 24, h: 24, tall: 25 },
      { x: 192, y: 108, w: 24, h: 24, tall: 25 },
    ],
    spots: {
      pot: { x: 262, y: 42, z: 44 },
      table: { x: 150, y: 120, z: 46 },
      corner: { x: 30, y: 212, z: 40 },
    },
    window: { x: 150, w: 170, low: 36, tall: 116 },
  },
  "boat room": {
    solids: [
      { x: 92, y: 40, w: 176, h: 52, tall: 46, low: 20 },
      { x: 0, y: 66, w: 16, h: 84, tall: 112 },
      { x: 264, y: 132, w: 36, h: 90, tall: 42 },
      { x: 14, y: 10, w: 40, h: 40, tall: 40 },
    ],
    spots: {
      floor: { x: 150, y: 156, z: 20 },
      boat: { x: 180, y: 94, z: 44 },
      rack: { x: 20, y: 108, z: 16 },
      bench: { x: 262, y: 176, z: 48 },
    },
    window: { x: 190, w: 96, low: 56, tall: 114 },
  },
  "dining room": {
    solids: [
      { x: 72, y: 96, w: 156, h: 60, tall: 42, low: 37 },
      { x: 0, y: 68, w: 32, h: 124, tall: 44 },
      { x: 272, y: 82, w: 28, h: 96, tall: 62 },
      ...[88, 138, 188].flatMap((x) => [{ x, y: 74, w: 24, h: 24, tall: 25 }, { x, y: 154, w: 24, h: 24, tall: 25 }]),
    ],
    spots: {
      table: { x: 150, y: 126, z: 50 },
      sideboard: { x: 34, y: 130, z: 50 },
      fireplace: { x: 292, y: 130, z: 88 },
    },
    window: { x: 150, w: 120, low: 46, tall: 114 },
  },
  office: {
    solids: [
      { x: 92, y: 66, w: 116, h: 50, tall: 42, low: 6 },
      { x: 138, y: 34, w: 24, h: 24, tall: 25 },
      { x: 248, y: 0, w: 46, h: 42, tall: 50 },
      { x: 10, y: 0, w: 52, h: 32, tall: 78 },
      { x: 0, y: 84, w: 26, h: 124, tall: 116 },
    ],
    spots: {
      floor: { x: 150, y: 170, z: 20 },
      desk: { x: 150, y: 92, z: 48 },
      safe: { x: 271, y: 44, z: 28 },
      cabinet: { x: 36, y: 36, z: 50 },
    },
    window: { x: 150, w: 86, low: 50, tall: 114 },
  },
  "tea room": {
    solids: [
      { x: 14, y: 0, w: 184, h: 18, tall: 116 },
      { x: 30, y: 56, w: 172, h: 28, tall: 46 },
      { x: 40, y: 152, w: 44, h: 44, tall: 40, low: 36 },
      { x: 226, y: 140, w: 44, h: 44, tall: 40, low: 36 },
      { x: 88, y: 164, w: 18, h: 18, tall: 24 },
      { x: 204, y: 152, w: 18, h: 18, tall: 24 },
    ],
    spots: {
      till: { x: 172, y: 76, z: 58 },
      tins: { x: 106, y: 76, z: 54 },
      table: { x: 62, y: 174, z: 46 },
    },
    window: { x: 248, w: 66, low: 50, tall: 114 },
  },
  hall: {
    solids: [
      { x: 290, y: 0, w: 32, h: 18, tall: 104 },
      { x: 270, y: 132, w: 70, h: 18, tall: 40 },
      { x: 600, y: 134, w: 54, h: 16, tall: 26 },
    ],
    spots: {
      bench: { x: 627, y: 136, z: 34 },
      clock: { x: 306, y: 20, z: 60 },
      console: { x: 305, y: 134, z: 46 },
    },
  },
};

/** A room in its place. Those below the hall are turned around, so that all doors lead to it. */
export type Room = Wall & { name: RoomName; turned: boolean };

export type House = { rooms: Room[]; walls: Wall[]; solids: Wall[] };

/** Somewhere in a room: a spot with a name, or the wall of the hall next to the room's door. */
export type Place = { room: RoomName; spot: string } | { nextTo: RoomName };

/** From inside a room to the house. */
export function toHouse(room: Room, { x, y }: Point): Point {
  return room.turned ? { x: room.x + room.w - x, y: room.y + room.h - y } : { x: room.x + x, y: room.y + y };
}

function buildWalls(): Wall[] {
  const { w, h } = HOUSE;
  const walls: Wall[] = [
    { x: -40, y: -40, w: w + 80, h: 40 },
    { x: -40, y: h, w: w + 80, h: 40 },
    { x: -40, y: 0, w: 40, h },
    { x: w, y: 0, w: 40, h },
  ];
  for (const x of [WIDE, WIDE * 2 + THICK]) {
    walls.push({ x, y: 0, w: THICK, h: DEEP }, { x, y: h - DEEP, w: THICK, h: DEEP });
  }
  for (const y of [DEEP, DEEP + THICK + HALL]) {
    let from = 0;
    for (const column of [0, 1, 2]) {
      const door = column * (WIDE + THICK) + (WIDE - DOOR.wide) / 2;
      walls.push({ x: from, y, w: door - from, h: THICK });
      from = door + DOOR.wide;
    }
    walls.push({ x: from, y, w: w - from, h: THICK });
  }
  return walls;
}

/** Somebody who lies on the floor, around their middle. You walk around them. */
const LYING: Solid = { x: -46, y: -17, w: 92, h: 34, tall: 13 };

/** Six rooms, three above the hall and three below it, from left to right. */
export function buildHouse({ rooms: order, things }: Pick<Case, "rooms" | "things">): House {
  const [{ at: victim }] = things;
  const rooms: Room[] = order.map((name, i) => ({
    name,
    x: (i % 3) * (WIDE + THICK),
    y: i < 3 ? 0 : HOUSE.h - DEEP,
    w: WIDE,
    h: DEEP,
    turned: i >= 3,
  }));
  rooms.push({ name: "hall", x: 0, y: DEEP + THICK, w: HOUSE.w, h: HALL, turned: false });
  const solids = rooms.flatMap((room) => {
    const { solids, spots } = furniture[room.name];
    const all = [...solids];
    if ("room" in victim && victim.room === room.name) {
      const { x, y } = spots[victim.spot];
      all.push({ ...LYING, x: x + LYING.x, y: y + LYING.y });
    }
    return all.map(({ x, y, w, h }) => ({ ...toHouse(room, room.turned ? { x: x + w, y: y + h } : { x, y }), w, h }));
  });
  return { rooms, walls: buildWalls(), solids };
}

export function getRoom({ rooms }: House, name: RoomName) {
  return rooms.find((room) => room.name === name)!;
}

/** The room that a point is in. Doorways belong to the hall. */
export function roomAt(house: House, { x, y }: Point) {
  const inside = house.rooms.find((room) => x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h);
  return inside ?? getRoom(house, "hall");
}

/** The two ends of a room's door, on the side of the hall. */
function doorOf({ x, w, turned }: Room) {
  const y = turned ? DEEP + THICK + HALL : DEEP + THICK;
  return { y, from: x + (w - DOOR.wide) / 2, to: x + (w + DOOR.wide) / 2 };
}

/**
 * The rooms that can be seen from somewhere, through the doors. Side is how far to the
 * left and to the right you see, in radians.
 */
export function inSight(house: House, from: Point, face: number, side: number) {
  const here = roomAt(house, from);
  const names = new Set<RoomName>([here.name]);
  /** Whether a part of the door is in front of you. */
  const inView = (door: ReturnType<typeof doorOf>) => {
    // In the doorway itself, there is a door on both sides of you.
    if (Math.abs(from.y - door.y) < THICK * 2 && from.x > door.from - BODY && from.x < door.to + BODY) return true;
    const [one, two] = [door.from, door.to].map((x) => {
      const way = Math.atan2(door.y - from.y, x - from.x) - face;
      return Math.atan2(Math.sin(way), Math.cos(way));
    });
    if (Math.abs(one) < side || Math.abs(two) < side) return true;
    return one * two < 0 && Math.abs(one - two) < Math.PI;
  };
  if (here.name === "hall") {
    for (const room of house.rooms) if (room !== here && inView(doorOf(room))) names.add(room.name);
    return names;
  }
  const mine = doorOf(here);
  if (!inView(mine)) return names;
  names.add("hall");
  for (const room of house.rooms) {
    if (room.name === "hall" || room.turned === here.turned) continue;
    const door = doorOf(room);
    // Your own door, as wide as it looks on the wall across the hall.
    const share = (door.y - from.y) / (mine.y - from.y);
    const [left, right] = [mine.from, mine.to].map((x) => from.x + (x - from.x) * share);
    if (right > door.from && left < door.to) names.add(room.name);
  }
  return names;
}

export function spotOf(house: House, place: Place): Spot {
  if ("nextTo" in place) {
    const { x, turned } = getRoom(house, place.nextTo);
    return { x: x + WIDE / 2 + 54, y: turned ? DEEP + THICK + HALL - 2 : DEEP + THICK + 2, z: 64 };
  }
  const spot = furniture[place.room].spots[place.spot];
  return { ...toHouse(getRoom(house, place.room), spot), z: spot.z };
}

/** Pushes you out of walls, furniture and people. */
export function keepOut(house: House, people: Round[], spot: Point) {
  // Leaving one thing can push you into the next, so go around a few times.
  for (let i = 0; i < 3; i++) {
    for (const solid of house.solids) leaveRect(spot, solid, BODY);
    for (const person of people) leaveRound(spot, person, BODY);
    for (const wall of house.walls) leaveRect(spot, wall, BODY);
  }
}

/** Whether there is no wall between two places. You can look over furniture. */
export function canSee({ walls }: House, from: Point, to: Point) {
  // What hangs on a wall should not be hidden by that wall.
  return walls.every((wall) => crossRect(from, (to.x - from.x) * 0.97, (to.y - from.y) * 0.97, wall) === Infinity);
}
