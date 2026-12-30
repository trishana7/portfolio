"use client";

import { CanvasGame, type Rules } from "../CanvasGame";
import { drawGame, getScenery } from "./draw";
import { createGame, type Game, type GameEvent, JAR, score, step, WORLD_HEIGHT } from "./engine";

const rules: Rules<Game, GameEvent, ReturnType<typeof getScenery>> = {
  worldHeight: WORLD_HEIGHT,
  minWidth: JAR + 40,
  keys: ["ArrowLeft", "ArrowRight", "ArrowDown", " ", "Enter", "a", "A", "d", "D"],
  create: (width, height) => createGame(width, height),
  step: (game, dt, { keys, pressed, released, x }) => {
    const held = (...names: string[]) => names.some((name) => keys.has(name));
    return step(game, dt, {
      x: x === null ? null : x - (game.width - JAR) / 2,
      direction: Number(held("ArrowRight", "d", "D")) - Number(held("ArrowLeft", "a", "A")),
      // With a finger, you slide to the right place and let go.
      drop: released || [" ", "Enter", "ArrowDown"].some((key) => pressed.has(key)),
    });
  },
  score,
  notes: {
    join: [392, 494],
    big: [392, 494, 587],
    moon: [523, 659, 784, 1047],
    full: [330, 262, 196],
  },
  getScenery,
  draw: drawGame,
};

export function MoonJar() {
  return (
    <CanvasGame
      slug="moon-jar"
      label="Moon Jar: a glass jar on a table, filling with beads, buttons, biscuits and other round things"
      rules={rules}
      ready={{
        title: "There is no moon tonight",
        body: (
          <>
            So make one. Move with the mouse, a finger or the arrow keys, and let
            go or press <strong>Space</strong> to drop. Two of a kind join.
          </>
        ),
        button: "Fill the jar",
      }}
      resume="Keep filling"
      over={{ title: "The jar is full", button: "Empty it and try again" }}
      unit={(points) => (points === 1 ? "point" : "points")}
    />
  );
}
