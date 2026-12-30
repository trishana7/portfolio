"use client";

import { CanvasGame, type Rules } from "../CanvasGame";
import { drawGame, getScenery } from "./draw";
import {
  COLUMN,
  createGame,
  type Game,
  type GameEvent,
  score,
  step,
  WORLD_HEIGHT,
} from "./engine";

const rules: Rules<Game, GameEvent, ReturnType<typeof getScenery>> = {
  worldHeight: WORLD_HEIGHT,
  minWidth: COLUMN + 36,
  keys: ["ArrowLeft", "ArrowRight", "a", "A", "d", "D"],
  create: (width, height) => createGame(width, height),
  step: (game, dt, { keys, x }) => {
    const held = (...names: string[]) => names.some((name) => keys.has(name));
    const direction =
      Number(held("ArrowRight", "d", "D")) - Number(held("ArrowLeft", "a", "A"));
    return step(game, dt, {
      direction,
      x: x === null ? null : x - (game.width - COLUMN) / 2,
    });
  },
  score,
  notes: {
    bounce: [294],
    spring: [392, 587],
    book: [247],
    button: [784, 988],
    drop: [330, 262, 196],
  },
  getScenery,
  draw: drawGame,
};

export function YarnBounce() {
  return (
    <CanvasGame
      slug="yarn-bounce"
      label="Yarn Bounce: a ball of yarn bouncing up the shelves of a tall bookcase"
      rules={rules}
      ready={{
        title: "Ready to bounce?",
        body: (
          <>
            The yarn bounces by itself. Steer it with the mouse, a finger, or the{" "}
            <strong>left</strong> and <strong>right</strong> arrow keys.
          </>
        ),
        button: "Bounce",
      }}
      resume="Keep bouncing"
      over={{ title: "The cat got your yarn", button: "Bounce again" }}
      unit={() => "points"}
    />
  );
}
