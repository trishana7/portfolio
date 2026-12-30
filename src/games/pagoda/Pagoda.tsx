"use client";

import { CanvasGame, type Rules } from "../CanvasGame";
import { drawGame, getScenery } from "./draw";
import { createGame, type Game, type GameEvent, score, step, WORLD_HEIGHT } from "./engine";

const rules: Rules<Game, GameEvent, ReturnType<typeof getScenery>> = {
  worldHeight: WORLD_HEIGHT,
  minWidth: 380,
  keys: [" ", "Enter", "ArrowDown"],
  create: createGame,
  step: (game, dt, { taps }) => step(game, dt, taps > 0),
  score,
  notes: {
    floor: [262],
    perfect: [523, 659],
    wider: [523, 659, 784],
    miss: [330, 262, 196],
  },
  getScenery,
  draw: drawGame,
};

export function Pagoda() {
  return (
    <CanvasGame
      slug="pagoda"
      label="Pagoda: a tower of lit floors rising over the Kathmandu valley"
      rules={rules}
      ready={{
        title: "Ready to build?",
        body: (
          <>
            Press <strong>Space</strong>, click or tap to drop each floor. Line it
            up with the one below.
          </>
        ),
        button: "Build",
      }}
      resume="Keep building"
      over={{ title: "That one missed", button: "Build again" }}
      unit={(floors) => (floors === 1 ? "floor" : "floors")}
      bestLabel="Tallest tower"
    />
  );
}
