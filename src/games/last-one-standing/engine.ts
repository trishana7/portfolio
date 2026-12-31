// The rules of Last One Standing. No drawing and no browser APIs in here.
import { toScreen } from "../eye";
import { easeTurn, type Steering } from "../steer";
import { crossRound } from "../walls";
import {
  canSee,
  crossSolid,
  freeSpot,
  houses,
  inBush,
  isFree,
  keepOut,
  MAP,
  type Place,
  places,
  type Point,
} from "./map";
import { aimOf, CHEST, eyeOf, fallHeight, GUN, isHidden, roomBehind, type Spot, TALL } from "./view";

export const WORLD_HEIGHT = 680;
export const MAX_LIVES = 3;
export const HEALTH = 100;
export const BODY = 16;
/** How long the parachute takes. */
export const DROP_TIME = 2.8;
/** Seconds that nobody can hurt you after you lose a life. */
const SAFE_TIME = 2.6;
const END_TIME = 1.6;

const YOUR_SPEED = 208;
const RIVAL_SPEED = 146;
/** Walking backwards is slower. */
const BACKWARDS = 0.72;
/** How fast the arrow keys turn you, and how far up and down you can look. */
const TURN_SPEED = 2.7;
const LOOK_UP = 0.5;
const LOOK_DOWN = -0.62;
/** How much a white box gives back, out of HEALTH. */
export const HEAL = 50;
/** How far rivals see, and how close they must be to find you in a bush. */
const SIGHT = 520;
const BUSH_SIGHT = 95;
/** Rivals are after you more than after each other, so most are left for you. */
const RIVAL_SIGHT = 230;
const RIVAL_FORCE = 0.3;
/** How hard they hit you, next to how hard you hit them. */
const FORCE_ON_YOU = 0.55;
/** Your shots are this much faster, so you can aim at people and not in front of them. */
const YOUR_SHOTS = 3.2;
/** Near a rival, the aim moves slower and goes along with them. */
const STICKY = 0.65;
const FOLLOW = 0.75;
/** But not while you turn this fast, in radians a second. */
const SWEEP = 2.4;
/** On touch screens, how fast you get turned to someone near the crosshair, if your finger rests. */
const NUDGE = 2.2;
const RESTING = 0.7;
/** No more than this many come for you at the same time. */
const HUNTERS = 2;
/** Seconds that nobody can hurt you after you land. */
const LANDING_SAFE = 5;

const KNOCK_POINTS = 100;
const WIN_POINTS = 500;
const LIFE_POINTS = 100;

export type GunName = "pistol" | "shotgun" | "rifle";

type Gun = {
  damage: number;
  /** Seconds between shots. */
  wait: number;
  reach: number;
  spread: number;
  speed: number;
  pellets: number;
  /** Shots in one that is found on the ground. */
  rounds: number;
  /** How far away a rival with this gun likes to stand. */
  distance: number;
};

export const guns: Record<GunName, Gun> = {
  pistol: { damage: 26, wait: 0.32, reach: 620, spread: 0.02, speed: 900, pellets: 1, rounds: Infinity, distance: 220 },
  shotgun: { damage: 14, wait: 0.78, reach: 330, spread: 0.2, speed: 860, pellets: 6, rounds: 14, distance: 110 },
  rifle: { damage: 16, wait: 0.12, reach: 900, spread: 0.03, speed: 1050, pellets: 1, rounds: 50, distance: 290 },
};

const names = ["Kiran", "Maya", "Dev", "Tara", "Asha", "Ravi", "Nima", "Sunil", "Lila", "Bina", "Arjun"];
export const RIVALS = names.length;

export type Fighter = Point & {
  /** 0 is you. */
  id: number;
  name: string;
  face: number;
  health: number;
  gun: GunName;
  rounds: number;
  /** Seconds until the next shot. */
  wait: number;
  /** Seconds since the last shot and since the last hit. */
  shot: number;
  hurt: number;
  safe: number;
  out: boolean;
  /** Only rivals use the rest. How fast they move comes first. */
  vx: number;
  vy: number;
  goal: Point;
  target?: number;
  /** Seconds that the target has been in sight. */
  seen: number;
  think: number;
  strafe: number;
  stuck: number;
};

export type Shot = Spot & { vx: number; vy: number; vz: number; left: number; by: number; damage: number };
export type Loot = Point & { kind: "shotgun" | "rifle" | "health"; rounds: number };
export type Puff = Spot & { size: number; age: number; kind: "spark" | "out" | "hit" };

export type Zone = Point & {
  r: number;
  /** The next circle, which is the smaller one on the map. */
  next: Point & { r: number };
  stage: number;
  /** Seconds until the circle starts or stops moving. */
  timer: number;
  moving: boolean;
  from: Point & { r: number };
};

export type GameEvent =
  | "land" | "shot" | "rifle" | "shotgun" | "hit" | "hurt" | "knock" | "pick" | "heal"
  | "life" | "zone" | "storm" | "change" | "win" | "lose" | "over";

export type Game = {
  width: number;
  height: number;
  time: number;
  over: boolean;
  /** You first, then the rivals. */
  fighters: Fighter[];
  lives: number;
  knocked: number;
  points: number;
  /** Where you finished, once you have. */
  place?: number;
  /** Where the marker is while you choose where to land. */
  mark: Point;
  landed: boolean;
  /** Seconds since you jumped. */
  dropped: number;
  mapOpen: boolean;
  /** How far up you look. The way you face is in your fighter. */
  pitch: number;
  /** You look through your own eyes, not over your shoulder. */
  close: boolean;
  /** How far back the camera is, from 0 to 1. It comes closer near trees. */
  back: number;
  touch: boolean;
  stick?: Steering["stick"];
  /** Seconds since you last hit someone. */
  struck: number;
  /** The rival in your crosshair, and which way they were. */
  aimed?: { id: number; way: number };
  /** The rival that the shoot key turns you to. */
  locked?: number;
  /** How far a move of the mouse turns you right now. It is less near a rival. */
  grip: number;
  /** How fast the keys turn and move you right now. They start and stop softly. */
  turning: number;
  push: Point;
  /** What you have tried so far, for the hints: how far, how much, how often. */
  tried: { walk: number; look: number; shoot: number };
  shots: Shot[];
  loot: Loot[];
  puffs: Puff[];
  zone: Zone;
  feed: { text: string; age: number; yours: boolean }[];
  here?: { place: Place; age: number };
  /** Seconds since the last fight was won or lost. */
  ended?: number;
  random: () => number;
};

export type Controls = Steering & {
  /** Where the mouse or finger is on the screen, or null. Only for maps. */
  point: Point | null;
  clicked: boolean;
  /** Shoots at the crosshair. */
  held: boolean;
  /** The key that finds a rival, aims and shoots. */
  shoot: boolean;
  /** Playing with fingers, which also shoots by itself. */
  touch: boolean;
  map: boolean;
  view: boolean;
};

/** How the circle closes: wait, then shrink to r. Being outside hurts more each time. */
const stages = [
  { wait: 24, shrink: 20, r: 860, pain: 3 },
  { wait: 14, shrink: 16, r: 560, pain: 5 },
  { wait: 12, shrink: 14, r: 330, pain: 8 },
  { wait: 10, shrink: 12, r: 170, pain: 12 },
  { wait: 8, shrink: 12, r: 60, pain: 16 },
];

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The open map, in the middle of the screen. */
export function bigMap(width: number, height: number) {
  const size = Math.min(width - 32, height - 150);
  return { x: (width - size) / 2, y: (height - size) / 2 + 26, size };
}

/** The small map in the corner. */
export function smallMap(width: number) {
  const size = 124;
  return { x: width - size - 18, y: 98, size };
}

export function you(game: Game) {
  return game.fighters[0];
}

/** What is left of someone's life, from 0 to 100. Only someone who is out has 0. */
export function lifePercent({ health }: Fighter) {
  return Math.max(0, Math.ceil((health / HEALTH) * 100));
}

export function rivalsLeft(game: Game) {
  return game.fighters.reduce((sum, { id, out }) => sum + Number(id > 0 && !out), 0);
}

export function score(game: Game) {
  return game.points;
}

function randomSpot(game: { random: () => number }, around: Point & { r: number }, gap = 24): Point {
  const angle = game.random() * Math.PI * 2;
  const far = Math.sqrt(game.random()) * around.r;
  return freeSpot(around.x + Math.cos(angle) * far, around.y + Math.sin(angle) * far, gap);
}

function nextCircle(random: () => number, from: Point & { r: number }, r: number) {
  // The last circles must not close around a house or the lake.
  for (let i = 0; i < 80; i++) {
    const angle = random() * Math.PI * 2;
    const far = random() * Math.max(0, Math.min(from.r - r, 640));
    const x = from.x + Math.cos(angle) * far;
    const y = from.y + Math.sin(angle) * far;
    if (isFree(x, y, 66)) return { x, y, r };
  }
  return { ...freeSpot(from.x, from.y, 40), r };
}

function createFighter(id: number, name: string, spot: Point): Fighter {
  return {
    id, name, ...spot,
    face: 0,
    health: HEALTH,
    gun: "pistol",
    rounds: Infinity,
    wait: 0,
    shot: 9,
    hurt: 9,
    safe: 0,
    out: false,
    vx: 0,
    vy: 0,
    goal: spot,
    seen: 0,
    think: 0,
    strafe: 1,
    stuck: 0,
  };
}

export function createGame(width: number, height: number, random = Math.random): Game {
  const all = { x: MAP / 2, y: MAP / 2, r: 1720 };
  const loot: Loot[] = [];
  const kinds: Loot["kind"][] = ["shotgun", "health", "rifle"];
  // Something by every house, and a few things out in the open.
  [...houses, ...places].forEach((spot, i) => {
    const home = "w" in spot ? { x: spot.x + spot.w / 2, y: spot.y + spot.h + 34 } : { x: spot.x, y: spot.y };
    const kind = kinds[(i + Math.floor(random() * 3)) % 3];
    loot.push({ ...freeSpot(home.x + (random() - 0.5) * 90, home.y, 22), kind, rounds: kind === "health" ? 0 : guns[kind].rounds });
  });
  const start = places[Math.floor(random() * places.length)];
  const game: Game = {
    width,
    height,
    time: 0,
    over: false,
    fighters: [createFighter(0, "You", freeSpot(start.x, start.y + 120))],
    lives: MAX_LIVES,
    knocked: 0,
    points: 0,
    mark: { x: start.x, y: start.y },
    landed: false,
    dropped: 0,
    mapOpen: false,
    pitch: 0,
    close: false,
    back: 1,
    touch: false,
    struck: 9,
    grip: 1,
    turning: 0,
    push: { x: 0, y: 0 },
    tried: { walk: 0, look: 0, shoot: 0 },
    shots: [],
    loot,
    puffs: [],
    zone: {
      ...all,
      next: nextCircle(random, { ...all, r: 1400 }, stages[0].r),
      stage: 0,
      timer: stages[0].wait,
      moving: false,
      from: all,
    },
    feed: [],
    random,
  };
  names.forEach((name, i) => {
    // Spread over the places on the map, two at the first few.
    const home = places[i % places.length];
    game.fighters.push(createFighter(i + 1, name, randomSpot(game, home)));
  });
  return game;
}

function say(game: Game, text: string, yours: boolean) {
  game.feed.push({ text, age: 0, yours });
  if (game.feed.length > 4) game.feed.shift();
}

function puff(game: Game, { x, y, z }: Spot, kind: Puff["kind"], size: number) {
  game.puffs.push({ x, y, z, kind, size, age: 0 });
}

function lose(game: Game): GameEvent[] {
  game.lives -= 1;
  const me = you(game);
  puff(game, { ...me, z: TALL / 2 }, "out", 34);
  if (game.lives > 0) {
    me.health = HEALTH;
    me.safe = SAFE_TIME;
    say(game, game.lives === 1 ? "One life left" : `${game.lives} lives left`, true);
    return ["life"];
  }
  me.out = true;
  game.place = rivalsLeft(game) + 1;
  game.ended = 0;
  return ["life", "lose"];
}

function knockOut(game: Game, fighter: Fighter, by?: Fighter): GameEvent[] {
  if (fighter.id === 0) return lose(game);
  fighter.out = true;
  puff(game, { ...fighter, z: TALL / 2 }, "out", 34);
  const { x, y, gun, rounds } = fighter;
  if (gun !== "pistol" && rounds > 0) game.loot.push({ x, y, kind: gun, rounds });
  else if (game.random() < 0.45) game.loot.push({ x, y, kind: "health", rounds: 0 });

  const events: GameEvent[] = ["change"];
  if (by?.id === 0) {
    game.knocked += 1;
    game.points += KNOCK_POINTS;
    events.push("knock");
    say(game, `You knocked out ${fighter.name}`, true);
  } else {
    say(game, by ? `${by.name} knocked out ${fighter.name}` : `The storm got ${fighter.name}`, false);
  }
  if (rivalsLeft(game) === 0 && game.lives > 0) {
    game.points += WIN_POINTS + game.lives * LIFE_POINTS;
    game.place = 1;
    game.ended = 0;
    events.push("win");
  }
  return events;
}

function harm(game: Game, fighter: Fighter, damage: number, by?: Fighter): GameEvent[] {
  if (fighter.out || fighter.safe > 0 || game.ended !== undefined) return [];
  fighter.health -= damage;
  fighter.hurt = 0;
  // Rivals turn on whoever shoots them.
  if (by && fighter.id > 0 && fighter.target === undefined) {
    fighter.goal = { x: by.x, y: by.y };
    fighter.think = Math.min(fighter.think, 0.1);
  }
  if (fighter.health <= 0) return knockOut(game, fighter, by);
  if (fighter.id === 0) return ["hurt"];
  return by?.id === 0 ? ["hit"] : [];
}

/** Where shots come out: at the end of the gun, a little to the right. */
function muzzle({ x, y, face }: Fighter): Spot {
  return {
    x: x + Math.cos(face) * 14 - Math.sin(face) * 5,
    y: y + Math.sin(face) * 14 + Math.cos(face) * 5,
    z: GUN,
  };
}

/** Shoots around to angle and up to rise. */
function fire(game: Game, fighter: Fighter, angle: number, rise = 0): GameEvent[] {
  const gun = guns[fighter.gun];
  const yours = fighter.id === 0;
  if (fighter.wait > 0) return [];
  const from = muzzle(fighter);
  const speed = gun.speed * (yours ? YOUR_SHOTS : 1);
  // Rivals take their time between shots.
  fighter.wait = gun.wait * (yours ? 1 : 1.35 + game.random() * 0.6);
  fighter.shot = 0;
  for (let i = 0; i < gun.pellets; i++) {
    const even = gun.pellets > 1 ? i / (gun.pellets - 1) - 0.5 : game.random() - 0.5;
    const way = angle + even * gun.spread * 2;
    const up = rise + (game.random() - 0.5) * gun.spread;
    game.shots.push({
      ...from,
      vx: Math.cos(way) * Math.cos(up) * speed,
      vy: Math.sin(way) * Math.cos(up) * speed,
      vz: Math.sin(up) * speed,
      left: gun.reach,
      by: fighter.id,
      damage: gun.damage,
    });
  }
  const name = fighter.gun;
  fighter.rounds -= 1;
  if (fighter.rounds <= 0) {
    fighter.gun = "pistol";
    fighter.rounds = Infinity;
    if (yours) say(game, "Out of rounds, back to the pistol", true);
  }
  if (!yours) return [];
  return [name === "pistol" ? "shot" : name];
}

function moveShots(game: Game, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  game.shots = game.shots.filter((shot) => {
    const dx = shot.vx * dt;
    const dy = shot.vy * dt;
    const dz = shot.vz * dt;
    let first = crossSolid(shot, dx, dy);
    if (shot.z + dz < 0) first = Math.min(first, shot.z / -dz);
    let hit: Fighter | undefined;
    for (const fighter of game.fighters) {
      if (fighter.out || fighter.id === shot.by || (fighter.id === 0 && !standing(game))) continue;
      // Close is good enough when you shoot.
      const r = BODY + (shot.by === 0 ? 6 : 0);
      const t = crossRound(shot, dx, dy, { x: fighter.x, y: fighter.y, r });
      if (t >= first || shot.z + dz * t > TALL + 4) continue;
      first = t;
      hit = fighter;
    }
    if (first <= 1) {
      const spot = { x: shot.x + dx * first, y: shot.y + dy * first, z: shot.z + dz * first };
      if (hit && shot.by === 0) game.struck = 0;
      puff(game, spot, hit ? "hit" : "spark", hit ? 9 : 6);
      const force = shot.by === 0 ? 1 : hit?.id === 0 ? FORCE_ON_YOU : RIVAL_FORCE;
      if (hit) events.push(...harm(game, hit, shot.damage * force, game.fighters[shot.by]));
      return false;
    }
    shot.x += dx;
    shot.y += dy;
    shot.z += dz;
    shot.left -= Math.hypot(dx, dy);
    return shot.left > 0;
  });
  return events;
}

/** You are down from the parachute and can be hit. */
function standing(game: Game) {
  return game.landed && game.dropped >= DROP_TIME;
}

function pickUp(game: Game, fighter: Fighter): GameEvent[] {
  const events: GameEvent[] = [];
  game.loot = game.loot.filter((item) => {
    if (apart(item, fighter) > BODY + 18) return true;
    if (item.kind === "health") {
      if (fighter.health > HEALTH - 5) return true;
      fighter.health = Math.min(HEALTH, fighter.health + HEAL);
      if (fighter.id === 0) events.push("heal");
      return false;
    }
    // A better gun is only dropped when it is empty.
    if (fighter.gun !== "pistol" && fighter.gun !== item.kind) return true;
    fighter.rounds = (fighter.gun === item.kind ? fighter.rounds : 0) + item.rounds;
    fighter.gun = item.kind;
    if (fighter.id === 0) {
      say(game, `Picked up a ${item.kind}`, true);
      events.push("pick");
    }
    return false;
  });
  return events;
}

/** The difference between two directions, from -π to π. */
export function between(a: number, b: number) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

const wayTo = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

/** The best rival to shoot at, no further to the side than this. */
function pickRival(game: Game, side: number) {
  const me = you(game);
  let best: Fighter | undefined;
  let least = Infinity;
  for (const rival of game.fighters) {
    if (rival.id === 0 || rival.out || isHidden(rival)) continue;
    const away = apart(me, rival);
    const off = Math.abs(between(wayTo(me, rival), me.face));
    if (off > side || away > guns[me.gun].reach * 0.94) continue;
    // Close and in front comes first, but do not switch all the time.
    const cost = away + off * 160 - (rival.id === game.locked ? 160 : 0);
    if (cost < least && canSee(me, rival)) {
      least = cost;
      best = rival;
    }
  }
  return best;
}

/** Turns you until a rival is in the crosshair, no faster than this. */
function turnTo(game: Game, rival: Fighter, dt: number, fast: number) {
  const { width, height } = game;
  const me = you(game);
  const eye = eyeOf(game);
  const at = toScreen(eye, { x: rival.x, y: rival.y, z: CHEST }, width, height);
  const far = height / 2 / Math.tan(eye.angle / 2);
  const across = at ? Math.atan((at.x - width / 2) / far) : between(wayTo(me, rival), me.face);
  const up = at ? Math.atan((height / 2 - at.y) / far) : 0;
  const share = Math.min(1, dt * 13);
  me.face += clamp(across * share, -fast * dt, fast * dt);
  game.pitch = clamp(game.pitch + clamp(up * share, -fast * dt, fast * dt), LOOK_DOWN, LOOK_UP);
}

function walk(fighter: Fighter, across: number, down: number, distance: number) {
  const long = Math.hypot(across, down);
  if (long < 0.05) return;
  const share = distance * Math.min(1, long);
  fighter.x += (across / long) * share;
  fighter.y += (down / long) * share;
  keepOut(fighter, BODY);
}

/** Fires so that the shot goes from your gun to this spot. */
function fireAt(game: Game, spot: Spot & { rival?: number }) {
  const me = you(game);
  const from = muzzle(me);
  let { x, y } = spot;
  let away = Math.hypot(x - from.x, y - from.y);
  if (spot.rival !== undefined) {
    // Where they will be when the shot arrives.
    const late = away / (guns[me.gun].speed * YOUR_SHOTS);
    const { vx, vy } = game.fighters[spot.rival];
    x += vx * late;
    y += vy * late;
  } else if (away < 40) {
    // Right in front of a wall, the gun and the camera would disagree.
    return fire(game, me, me.face, game.pitch);
  }
  away = Math.max(1, Math.hypot(x - from.x, y - from.y));
  return fire(game, me, Math.atan2(y - from.y, x - from.x), Math.atan2(spot.z - from.z, away));
}

function look(game: Game, dt: number, { turn, lookX, lookY }: Controls) {
  const me = you(game);
  const near = game.aimed && game.fighters[game.aimed.id];
  const sweep = Math.min(1, Math.hypot(lookX, lookY) / Math.max(dt, 0.001) / SWEEP);
  const wanted = near && !near.out ? STICKY + (1 - STICKY) * sweep : 1;
  // Never all at once, or the aim would seem to catch on something.
  game.grip += (wanted - game.grip) * Math.min(1, dt * 12);
  if (game.aimed && near && !near.out) {
    const way = wayTo(me, near);
    me.face += between(way, game.aimed.way) * FOLLOW;
    game.aimed.way = way;
  }
  game.turning = easeTurn(game.turning, turn, dt);
  const turned = (game.turning * TURN_SPEED * dt + lookX) * game.grip;
  me.face += turned;
  game.tried.look += Math.abs(turned);
  game.pitch = clamp(game.pitch - lookY * game.grip, LOOK_DOWN, LOOK_UP);
}

function playYou(game: Game, dt: number, controls: Controls): GameEvent[] {
  const events: GameEvent[] = [];
  const me = you(game);
  const { push, tried } = game;
  const { point, touch, held, shoot, clicked, stick } = controls;
  if (controls.map) game.mapOpen = !game.mapOpen;
  if (controls.view) game.close = !game.close;
  if (touch && clicked && point) {
    const { x, y, size } = smallMap(game.width);
    const onMap = point.x > x && point.x < x + size && point.y > y && point.y < y + size;
    game.mapOpen = !game.mapOpen && onMap;
  }
  game.stick = stick;
  game.touch = touch;

  const soft = Math.min(1, dt * 14);
  push.x += (controls.across - push.x) * soft;
  push.y += (controls.ahead - push.y) * soft;
  const cos = Math.cos(me.face);
  const sin = Math.sin(me.face);
  const before = { x: me.x, y: me.y };
  walk(me, cos * push.y - sin * push.x, sin * push.y + cos * push.x, YOUR_SPEED * dt * (push.y < 0 ? BACKWARDS : 1));
  tried.walk += apart(before, me);

  // The key turns you to anyone in sight. A finger only gets help with the last bit.
  // The more your own finger turns you, the less help there is.
  const rest = Math.max(0, 1 - Math.hypot(controls.lookX, controls.lookY) / Math.max(dt, 0.001) / RESTING);
  const wanted = shoot ? pickRival(game, Math.PI) : touch && rest > 0 ? pickRival(game, 0.45) : undefined;
  game.locked = wanted?.id;
  if (wanted) turnTo(game, wanted, dt, shoot ? 7.5 : NUDGE * rest);

  const aim = aimOf(game, eyeOf(game));
  const target = aim.rival === undefined ? undefined : game.fighters[aim.rival];
  game.aimed = target && { id: target.id, way: wayTo(me, target) };
  const byItself = touch && target && !game.mapOpen;
  if (held || byItself || (shoot && (target || !wanted))) {
    const fired = fireAt(game, aim);
    tried.shoot += fired.length;
    events.push(...fired);
  }
  events.push(...pickUp(game, me));

  const place = places.find((spot) => apart(spot, me) < spot.r);
  if (place && place !== game.here?.place) game.here = { place, age: 0 };
  return events;
}

/** Whether a rival can see someone else. */
function notices(game: Game, rival: Fighter, other: Fighter) {
  if (other.out || other.id === rival.id || other.safe > 0) return false;
  if (other.id === 0 && !standing(game)) return false;
  const away = apart(rival, other);
  if (other.id > 0) return away < RIVAL_SIGHT && canSee(rival, other);
  const hunters = game.fighters.filter(({ id, out, target }) => !out && target === 0 && id !== rival.id);
  if (hunters.length >= HUNTERS) return false;
  const hidden = other.shot > 1.2 && inBush(other);
  return away < (hidden ? BUSH_SIGHT : SIGHT) && canSee(rival, other);
}

function chooseGoal(game: Game, rival: Fighter) {
  const { zone, random } = game;
  const safe = zone.next;
  const useful = game.loot
    .filter((item) => (item.kind === "health" ? rival.health < 70 : rival.gun === "pistol"))
    .filter((item) => apart(item, rival) < 520 && apart(item, zone) < zone.r - 20)
    .sort((a, b) => apart(a, rival) - apart(b, rival))[0];
  const late = zone.moving || zone.timer < 8;
  if (late && apart(rival, safe) > safe.r * 0.85) rival.goal = randomSpot(game, { ...safe, r: safe.r * 0.7 });
  else if (useful) rival.goal = { x: useful.x, y: useful.y };
  else if (random() < 0.5) rival.goal = randomSpot(game, { ...safe, r: safe.r * 0.9 });
  else rival.goal = randomSpot(game, { x: rival.x, y: rival.y, r: 380 });
}

function playRival(game: Game, rival: Fighter, dt: number): GameEvent[] {
  const { random, zone } = game;
  rival.think -= dt;
  if (rival.think <= 0) {
    rival.think = 0.18 + random() * 0.12;
    const seen = game.fighters
      .filter((other) => notices(game, rival, other))
      .sort((a, b) => apart(rival, a) - apart(rival, b))[0];
    if (seen?.id !== rival.target) {
      rival.seen = 0;
      const last = rival.target === undefined ? undefined : game.fighters[rival.target];
      // Go and look where the last one was seen.
      if (!seen && last && !last.out) rival.goal = { x: last.x, y: last.y };
    }
    rival.target = seen?.id;
    if (random() < 0.16) rival.strafe = -rival.strafe;
    if (!seen && (apart(rival, rival.goal) < 30 || rival.stuck > 0.5)) {
      rival.stuck = 0;
      chooseGoal(game, rival);
    }
  }

  const target = rival.target === undefined ? undefined : game.fighters[rival.target];
  const outside = apart(rival, zone) > zone.r - 12;
  const before = { x: rival.x, y: rival.y };
  let events: GameEvent[] = [];
  let across: number;
  let down: number;
  if (outside) {
    across = zone.next.x - rival.x;
    down = zone.next.y - rival.y;
  } else if (target && !target.out) {
    // Keep a good distance, and step from side to side.
    const away = apart(rival, target) || 1;
    const wanted = guns[rival.gun].distance * (rival.health < 35 ? 1.6 : 1);
    const push = clamp((away - wanted) / 80, -1, 1);
    const x = (target.x - rival.x) / away;
    const y = (target.y - rival.y) / away;
    across = x * push - y * rival.strafe * 0.7;
    down = y * push + x * rival.strafe * 0.7;
  } else {
    across = rival.goal.x - rival.x;
    down = rival.goal.y - rival.y;
  }
  const long = Math.hypot(across, down) || 1;
  // Go around whatever is in the way.
  const turn = rival.stuck > 0.12 ? rival.strafe * 1.2 : 0;
  const x = across / long;
  const y = down / long;
  walk(
    rival,
    x * Math.cos(turn) - y * Math.sin(turn),
    x * Math.sin(turn) + y * Math.cos(turn),
    RIVAL_SPEED * dt * (target ? 0.5 : 1),
  );
  rival.vx = (rival.x - before.x) / dt;
  rival.vy = (rival.y - before.y) / dt;
  const moved = apart(before, rival);
  rival.stuck = moved < RIVAL_SPEED * dt * 0.35 ? rival.stuck + dt : Math.max(0, rival.stuck - dt * 0.35);

  if (target && !target.out && target.safe <= 0) {
    rival.seen += dt;
    const angle = Math.atan2(target.y - rival.y, target.x - rival.x);
    rival.face = angle;
    if (rival.seen > 0.55 && apart(rival, target) < guns[rival.gun].reach * 0.95) {
      // The longer a rival looks, the better it aims.
      let miss = 0.19 - Math.min(0.1, rival.seen * 0.03);
      // You cannot see who is behind you, so they miss more often.
      if (target.id === 0 && Math.abs(between(angle + Math.PI, target.face)) > 1) miss *= 1.8;
      events = fire(game, rival, angle + (random() + random() - 1) * miss);
    }
  } else {
    rival.face = Math.atan2(down, across);
  }
  pickUp(game, rival);
  return events;
}

function moveZone(game: Game, dt: number): GameEvent[] {
  const { zone, random } = game;
  if (zone.stage >= stages.length) return [];
  const { shrink } = stages[zone.stage];
  zone.timer -= dt;
  if (zone.moving) {
    const way = clamp(1 - zone.timer / shrink, 0, 1);
    zone.x = zone.from.x + (zone.next.x - zone.from.x) * way;
    zone.y = zone.from.y + (zone.next.y - zone.from.y) * way;
    zone.r = zone.from.r + (zone.next.r - zone.from.r) * way;
  }
  if (zone.timer > 0) return [];
  zone.moving = !zone.moving;
  if (zone.moving) {
    zone.from = { x: zone.x, y: zone.y, r: zone.r };
    zone.timer = shrink;
    say(game, "The storm is closing in", true);
    return ["zone"];
  }
  zone.stage += 1;
  if (zone.stage < stages.length) {
    zone.next = nextCircle(random, zone, stages[zone.stage].r);
    zone.timer = stages[zone.stage].wait;
  }
  return [];
}

function chooseLanding(game: Game, dt: number, controls: Controls): GameEvent[] {
  const { point, clicked } = controls;
  const map = bigMap(game.width, game.height);
  const scale = MAP / map.size;
  game.mark.x = clamp(game.mark.x + (controls.across || controls.turn) * 900 * dt, 0, MAP);
  game.mark.y = clamp(game.mark.y - controls.ahead * 900 * dt, 0, MAP);
  let chosen = controls.shoot;
  if (point) {
    const x = (point.x - map.x) * scale;
    const y = (point.y - map.y) * scale;
    const inside = x > 0 && y > 0 && x < MAP && y < MAP;
    if (inside) game.mark = { x, y };
    chosen ||= clicked && inside;
  }
  if (!chosen) return [];
  const spot = freeSpot(game.mark.x, game.mark.y);
  Object.assign(you(game), spot);
  game.landed = true;
  // Look at the middle of the island on the way down.
  you(game).face = Math.atan2(MAP / 2 - spot.y, MAP / 2 - spot.x);
  game.pitch = -0.42;
  you(game).safe = DROP_TIME + LANDING_SAFE;
  return ["land"];
}

/** Moves the game forward by dt seconds and returns what happened. */
export function step(game: Game, dt: number, controls: Controls): GameEvent[] {
  if (game.over) return [];
  if (!game.landed) return chooseLanding(game, dt, controls);

  const events: GameEvent[] = [];
  game.time += dt;
  game.dropped += dt;
  game.struck += dt;
  for (const fighter of game.fighters) {
    fighter.wait = Math.max(0, fighter.wait - dt);
    fighter.safe = Math.max(0, fighter.safe - dt);
    fighter.shot += dt;
    fighter.hurt += dt;
  }
  for (const item of game.puffs) item.age += dt;
  game.puffs = game.puffs.filter(({ age, kind }) => age < (kind === "out" ? 0.6 : 0.25));
  for (const line of game.feed) line.age += dt;
  game.feed = game.feed.filter(({ age }) => age < 4.5);
  if (game.here) game.here.age += dt;

  if (game.ended !== undefined) {
    game.ended += dt;
    moveShots(game, dt);
    if (game.ended < END_TIME) return events;
    game.over = true;
    return ["over"];
  }

  look(game, dt, controls);
  const room = roomBehind(game);
  game.back += (room - game.back) * Math.min(1, dt * (room < game.back ? 12 : 3));
  if (standing(game)) events.push(...playYou(game, dt, controls));
  // Look up again while you come down.
  else if (fallHeight(game) < 260) game.pitch += (0 - game.pitch) * Math.min(1, dt * 3);
  for (const fighter of game.fighters) {
    if (fighter.id > 0 && !fighter.out) events.push(...playRival(game, fighter, dt));
  }
  events.push(...moveShots(game, dt), ...moveZone(game, dt));

  const pain = stages[Math.min(game.zone.stage, stages.length - 1)].pain * dt;
  for (const fighter of game.fighters) {
    if (fighter.out || game.ended !== undefined || apart(fighter, game.zone) < game.zone.r) continue;
    // The storm hurts all the time, so it only counts when your number goes down.
    const before = lifePercent(fighter);
    events.push(...harm(game, fighter, pain).filter((event) => event !== "hurt"));
    if (fighter.id === 0 && lifePercent(fighter) !== before) events.push("storm");
  }
  return events;
}
