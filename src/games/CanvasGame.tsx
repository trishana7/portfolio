"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import type { GameSlug } from "@/content/games";
import { watchTheme } from "@/lib/theme";

import { saveBest, useBest } from "./best-score";
import { LOOK_SPEEDS, setLookSpeed, useLookSpeed } from "./look-speed";
import { playNotes, unlockSound } from "./sound";

type Spot = { x: number; y: number };

/** A finger on the game: where it went down, is now, and how far it moved in this step. */
export type Finger = { from: Spot; to: Spot; moved: Spot; last: Spot };

/** The mouse moves in small jumps. The view catches up with them this fast, which looks smooth. */
const CATCH_UP = 42;
/** Browsers sometimes report one huge jump that nobody made, in pixels. */
const JUMP = 320;

/** What the player is doing right now. */
export type Input = {
  /** Keys being held, such as "ArrowLeft". */
  keys: Set<string>;
  /** The mouse button or a finger is down on the game. */
  down: boolean;
  /** Keys pressed since the last step, even if they are up again. */
  pressed: Set<string>;
  /** The mouse button or a finger was let go since the last step. */
  released: boolean;
  /** Where the mouse or finger is, from the left of the game world. */
  x: number | null;
  /** The same, from the top. */
  y: number | null;
  /** It is a finger, not a mouse. */
  touch: boolean;
  fingers: Map<number, Finger>;
  /** How far the mouse moved in this step, in pixels of the screen. */
  moved: Spot;
  /** How fast the player likes to look around. 1 is usual. */
  lookSpeed: number;
  /** The game holds the mouse, so that it can move on forever. */
  grabbed: boolean;
  /** Presses of the mouse button or a finger since the last step. */
  clicks: number;
  /** Presses since the last step, from the keyboard, mouse or a finger. */
  taps: number;
};

type World = { width: number; height: number; over: boolean };

/** Everything that makes one game different from another. */
export type Rules<G extends World, E extends string, S> = {
  /** The world is this tall, unless it would then be narrower than minWidth. */
  worldHeight: number;
  minWidth?: number;
  /** The keys the game uses. Holding one does not scroll the page. */
  keys: string[];
  /** The game draws its own aim, so the mouse arrow is hidden while playing. */
  hidesPointer?: boolean;
  /** Whether moving the mouse turns the player now. The game then holds it until Escape. */
  grabsMouse?: (game: G) => boolean;
  create: (width: number, height: number) => G;
  step: (game: G, dt: number, input: Input) => E[];
  score: (game: G) => number;
  notes: Partial<Record<E, number[]>>;
  getScenery: () => S;
  /** Something that takes a while to load, such as 3D. The game is drawn again once it is there. */
  load?: () => Promise<void>;
  /** A game can put a picture of its own, such as 3D, into the element behind the canvas. */
  draw: (ctx: CanvasRenderingContext2D, game: G, scenery: S, font: string, behind: HTMLElement | null) => void;
};

type Phase = "ready" | "playing" | "paused" | "over";

type CanvasGameProps<G extends World, E extends string, S> = {
  slug: GameSlug;
  /** Describes the game for people who cannot see it. */
  label: string;
  rules: Rules<G, E, S>;
  ready: { title: string; button: string };
  resume: string;
  over: { title: string; body?: ReactNode; button: string };
  /** What the score counts, as in "12 points". */
  unit: (score: number) => string;
  bestLabel?: string;
  /** Shown at the top left of the game, instead of the score. */
  heading?: ReactNode;
  /** Shown at the top right of the game. */
  status?: ReactNode;
  /** Shown at the bottom of the game while playing. */
  prompt?: ReactNode;
  /** Something to read or answer over the game. Until it is closed, the game gets no keys and lets go of the mouse. */
  panel?: { content: ReactNode; close: () => void };
  /** Called when a game starts, and whenever something happens in it. */
  onChange?: (game: G) => void;
};

export function CanvasGame<G extends World, E extends string, S>({
  slug,
  label,
  rules,
  ready,
  resume,
  over,
  unit,
  bestLabel = "Best score",
  heading,
  status,
  prompt,
  panel,
  onChange,
}: CanvasGameProps<G, E, S>) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const behind = useRef<HTMLDivElement>(null);
  const game = useRef<G | null>(null);
  const input = useRef<Input>({
    keys: new Set(),
    down: false,
    pressed: new Set(),
    released: false,
    x: null,
    y: null,
    touch: false,
    fingers: new Map(),
    moved: { x: 0, y: 0 },
    lookSpeed: 1,
    grabbed: false,
    clicks: 0,
    taps: 0,
  });
  // How far the mouse moved that the game has not seen yet.
  const toMove = useRef<Spot>({ x: 0, y: 0 });
  // Browsers only let a game hold the mouse shortly after a click or a key.
  const mayGrab = useRef(false);
  // A lifted finger is nowhere, but only once the game has seen where it was.
  const fingerGone = useRef(false);
  const mainButton = useRef<HTMLButtonElement>(null);
  const closePanel = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [sound, setSound] = useState(false);
  const best = useBest(slug);
  const lookSpeed = useLookSpeed();

  useEffect(() => {
    input.current.lookSpeed = lookSpeed;
  }, [lookSpeed]);

  // Keep the canvas sharp and the world as wide as the screen allows.
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;

    let scenery = rules.getScenery();
    function draw() {
      if (!element || !ctx || !game.current) return;
      const scale = element.height / game.current.height;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      rules.draw(ctx, game.current, scenery, getComputedStyle(element).fontFamily, behind.current);
    }

    function resize() {
      if (!element) return;
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(width * density);
      element.height = Math.round(height * density);
      const worldHeight = Math.max(
        rules.worldHeight,
        ((rules.minWidth ?? 0) * height) / width,
      );
      const worldWidth = (width / height) * worldHeight;
      if (game.current) {
        game.current.width = worldWidth;
        game.current.height = worldHeight;
      } else {
        game.current = rules.create(worldWidth, worldHeight);
      }
      draw();
    }

    // The observer answers in the next frame. Somebody who presses the button sooner needs a game too.
    if (!game.current) resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    let gone = false;
    void rules.load?.().then(() => gone || draw());
    const unwatch = watchTheme(() => {
      scenery = rules.getScenery();
      draw();
    });
    if (phase !== "playing") {
      return () => {
        gone = true;
        observer.disconnect();
        unwatch();
      };
    }

    function grab() {
      mayGrab.current = false;
      if (!element?.requestPointerLock || input.current.touch || !matchMedia("(pointer: fine)").matches) return;
      // If the browser says no, the mouse still turns the player while it is on the game.
      Promise.resolve(element.requestPointerLock()).then(
        () => (gone || closePanel.current) && document.exitPointerLock(),
        () => {},
      );
    }

    mayGrab.current = true;
    let last = performance.now();
    let sinceScore = 0;
    let frame = requestAnimationFrame(function tick(now) {
      const current = game.current;
      if (!current) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const share = 1 - Math.exp(-dt * CATCH_UP);
      const take = (from: Spot, to: Spot) => ({ x: (to.x - from.x) * share, y: (to.y - from.y) * share });
      const { moved } = input.current;
      Object.assign(moved, take({ x: 0, y: 0 }, toMove.current));
      toMove.current = { x: toMove.current.x - moved.x, y: toMove.current.y - moved.y };
      for (const finger of input.current.fingers.values()) {
        finger.moved = take(finger.last, finger.to);
        finger.last = { x: finger.last.x + finger.moved.x, y: finger.last.y + finger.moved.y };
      }
      const events = rules.step(current, dt, input.current);
      input.current.taps = 0;
      input.current.clicks = 0;
      input.current.pressed.clear();
      input.current.released = false;
      if (fingerGone.current) input.current.x = input.current.y = null;
      fingerGone.current = false;
      if (mayGrab.current && rules.grabsMouse?.(current)) grab();
      if (sound) events.forEach((event) => playNotes(rules.notes[event] ?? []));
      draw();

      sinceScore += dt;
      const total = rules.score(current);
      if (events.length > 0 || sinceScore > 0.1) {
        sinceScore = 0;
        setScore(total);
        if (events.length > 0) onChange?.(current);
      }
      if (current.over) {
        setScore(total);
        setNewBest(total > best);
        saveBest(slug, total);
        setPhase("over");
        return;
      }
      frame = requestAnimationFrame(tick);
    });

    return () => {
      gone = true;
      if (document.pointerLockElement === element) document.exitPointerLock();
      cancelAnimationFrame(frame);
      observer.disconnect();
      unwatch();
    };
  }, [phase, rules, sound, best, slug, onChange]);

  // Controls that only matter during a game.
  useEffect(() => {
    if (phase !== "playing") return;
    const current = input.current;
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (closePanel.current) {
        if (event.key === "Escape") closePanel.current();
        return;
      }
      if (event.key === "Escape" || event.key === "p" || event.key === "P") {
        setPhase("paused");
        return;
      }
      // Space on a focused button should still press that button.
      if (event.target instanceof HTMLButtonElement) return;
      // The arrows still move the slider.
      if (event.target instanceof HTMLInputElement && event.key.startsWith("Arrow")) return;
      if (!rules.keys.includes(event.key)) return;
      event.preventDefault();
      current.keys.add(event.key);
      if (!game.current || !rules.grabsMouse?.(game.current)) current.x = current.y = null;
      if (event.repeat) return;
      current.taps += 1;
      current.pressed.add(event.key);
    }
    function onKeyUp(event: KeyboardEvent) {
      // Shift may have been pressed in between, which turns "w" into "W".
      for (const key of [event.key, event.key.toLowerCase(), event.key.toUpperCase()]) {
        current.keys.delete(key);
      }
    }
    function lift(event: PointerEvent) {
      if (current.down && event.type === "pointerup") current.released = true;
      current.down = false;
      current.fingers.delete(event.pointerId);
      if (event.pointerType !== "mouse") fingerGone.current = true;
    }
    function onLock() {
      const grabbed = document.pointerLockElement !== null && document.pointerLockElement === canvas.current;
      // Escape gives the mouse back, and the game waits.
      if (current.grabbed && !grabbed && !closePanel.current) setPhase("paused");
      current.grabbed = grabbed;
    }
    function pause() {
      setPhase("paused");
    }
    function onVisibility() {
      if (document.hidden) pause();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    window.addEventListener("blur", pause);
    document.addEventListener("pointerlockchange", onLock);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      current.keys.clear();
      current.down = false;
      current.pressed.clear();
      current.released = false;
      current.x = current.y = null;
      current.clicks = 0;
      current.taps = 0;
      current.fingers.clear();
      current.moved = { x: 0, y: 0 };
      toMove.current = { x: 0, y: 0 };
      current.grabbed = false;
      fingerGone.current = false;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      window.removeEventListener("blur", pause);
      document.removeEventListener("pointerlockchange", onLock);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase, rules]);

  // A panel takes over the keys and the mouse, and gives them back when it closes.
  const reading = phase === "playing" && panel !== undefined;
  const close = panel?.close;
  useEffect(() => {
    closePanel.current = (reading && close) || null;
  }, [reading, close]);
  useEffect(() => {
    if (!reading) return;
    const { current } = input;
    current.keys.clear();
    current.fingers.clear();
    current.down = false;
    current.x = current.y = null;
    toMove.current = { x: 0, y: 0 };
    const frame = stage.current;
    if (document.pointerLockElement) document.exitPointerLock();
    return () => {
      mayGrab.current = true;
      frame?.focus({ preventScroll: true });
    };
  }, [reading]);

  useEffect(() => {
    if (phase === "paused") mainButton.current?.focus();
    if (phase !== "over") return;
    // A short wait, so a key still held from playing does not restart the game.
    // Until then, that key does not scroll the page either.
    const timer = setTimeout(() => mainButton.current?.focus(), 500);
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement) return;
      if (rules.keys.includes(event.key)) event.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, rules]);

  function play() {
    if (phase !== "paused" && game.current) {
      game.current = rules.create(game.current.width, game.current.height);
      setScore(0);
      setNewBest(false);
      onChange?.(game.current);
    }
    setPhase("playing");
    stage.current?.focus({ preventScroll: true });
  }

  function follow(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!game.current) return;
    const { current } = input;
    const { left, top, height } = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - left) / height) * game.current.height;
    const y = ((event.clientY - top) / height) * game.current.height;
    Object.assign(current, { x, y, touch: event.pointerType === "touch" });
    if (current.touch) {
      const finger = current.fingers.get(event.pointerId);
      if (finger) finger.to = { x, y };
      else if (event.type === "pointerdown") current.fingers.set(event.pointerId, { from: { x, y }, to: { x, y }, moved: { x: 0, y: 0 }, last: { x, y } });
    } else if (Math.max(Math.abs(event.movementX), Math.abs(event.movementY)) < JUMP) {
      toMove.current.x += event.movementX;
      toMove.current.y += event.movementY;
    }
  }

  function toggleSound() {
    if (!sound) unlockSound();
    setSound(!sound);
  }

  return (
    <div>
      <div
        ref={stage}
        tabIndex={-1}
        className="relative overflow-hidden rounded-2xl bg-deep outline-none select-none"
      >
        <div ref={behind} className="absolute inset-0" />
        <canvas
          ref={canvas}
          role="img"
          aria-label={label}
          className={`relative block h-[min(34rem,72svh)] min-h-88 w-full touch-none [-webkit-touch-callout:none] ${
            rules.hidesPointer && phase === "playing" ? "cursor-none" : ""
          }`}
          onPointerDown={(event) => {
            if (phase !== "playing" || event.button !== 0) return;
            input.current.down = true;
            input.current.clicks += 1;
            input.current.taps += 1;
            fingerGone.current = false;
            mayGrab.current = !input.current.grabbed;
            follow(event);
          }}
          onPointerMove={(event) => {
            if (phase === "playing") follow(event);
          }}
          onContextMenu={(event) => event.preventDefault()}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 [text-shadow:0_1px_5px_rgb(30_14_26/0.55)] sm:p-5">
          {heading ?? (
            <p className="display text-4xl text-white tabular-nums">
              <span className="sr-only">Score </span>
              {score}
            </p>
          )}
          {status}
        </div>
        {phase === "playing" && !reading && prompt && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4 sm:p-6">{prompt}</div>
        )}
        {reading && panel.content}

        {phase !== "playing" && (
          <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-night-1/55 p-4">
            <div
              data-theme="light"
              className="field w-full max-w-md rounded-2xl bg-bg p-6 sm:p-8"
            >
              <h2 className="text-3xl sm:text-4xl">
                {phase === "ready" && ready.title}
                {phase === "paused" && "Paused"}
                {phase === "over" && over.title}
              </h2>
              {phase === "over" && (
                <p className="mt-3" role="status">
                  <strong className="display text-3xl">{score}</strong> {unit(score)}
                  {newBest ? ", a new best" : ""}. {over.body}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button
                  ref={mainButton}
                  type="button"
                  onClick={play}
                  className="button button-primary min-w-36"
                >
                  {phase === "ready" && ready.button}
                  {phase === "paused" && resume}
                  {phase === "over" && over.button}
                </button>
                {phase !== "over" && (
                  <a href="#how-to-play" className="link">
                    How to play
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-lg">
          {bestLabel}: <strong className="tabular-nums">{best}</strong>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {rules.grabsMouse && (
            <label className="mr-3 flex items-center gap-3">
              Look speed
              <input
                type="range"
                {...LOOK_SPEEDS}
                value={lookSpeed}
                onChange={(event) => setLookSpeed(Number(event.target.value))}
                aria-valuetext={`${Math.round(lookSpeed * 100)}%`}
                className="h-11 w-32 cursor-pointer accent-(--accent)"
              />
            </label>
          )}
          <button
            type="button"
            disabled={phase !== "playing"}
            onClick={() => setPhase("paused")}
            className="button disabled:pointer-events-none disabled:opacity-50"
          >
            Pause
          </button>
          <button type="button" onClick={toggleSound} className="button">
            Sound: {sound ? "on" : "off"}
          </button>
        </div>
      </div>
    </div>
  );
}
