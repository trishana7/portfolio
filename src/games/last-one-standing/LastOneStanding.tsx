"use client";

import { useCallback, useEffect, useState } from "react";

import { CanvasGame, type Input, type Rules } from "../CanvasGame";
import { steer, steerByKeys } from "../steer";
import { drawGame, islandReady, loadIsland } from "./draw";
import {
  type Controls,
  createGame,
  type Game,
  type GameEvent,
  lifePercent,
  MAX_LIVES,
  RIVALS,
  score,
  step,
  WORLD_HEIGHT,
  you,
} from "./engine";
import { getScenery } from "./scenery";

function readControls(game: Game, input: Input, dt: number): Controls {
  const { keys, pressed, clicks, down, touch, x, y } = input;
  const held = (...names: string[]) => names.some((name) => keys.has(name));
  const hit = (...names: string[]) => names.some((name) => pressed.has(name));
  return {
    ...(game.landed ? steer(input, game.width, dt) : steerByKeys(input)),
    point: x === null || y === null ? null : { x, y },
    clicked: clicks > 0,
    held: !touch && (down || clicks > 0),
    shoot: held(" ", "Enter") || hit(" ", "Enter"),
    touch,
    map: hit("m", "M"),
    view: hit("v", "V"),
  };
}

const rules: Rules<Game, GameEvent, ReturnType<typeof getScenery>> = {
  worldHeight: WORLD_HEIGHT,
  minWidth: 460,
  keys: [
    "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Enter",
    "a", "A", "d", "D", "w", "W", "s", "S", "m", "M", "v", "V",
  ],
  hidesPointer: true,
  grabsMouse: (game) => game.landed,
  create: (width, height) => createGame(width, height),
  // Nobody moves until the island is there.
  step: (game, dt, input) => (game.landed && !islandReady() ? [] : step(game, dt, readControls(game, input, dt))),
  score,
  notes: {
    land: [392, 523],
    shot: [185],
    rifle: [220],
    shotgun: [131],
    hit: [587],
    hurt: [147],
    knock: [523, 659, 784],
    pick: [659, 880],
    heal: [523, 784],
    life: [294, 220],
    zone: [440, 415],
    win: [523, 659, 784, 1047],
    lose: [330, 262, 196],
  },
  getScenery,
  draw: drawGame,
};

function placeName(place: number) {
  return `${place}${place === 2 ? "nd" : place === 3 ? "rd" : "th"}`;
}

export function LastOneStanding() {
  const [state, setState] = useState({ lives: MAX_LIVES, life: 100, place: 0, knocked: 0 });
  const onChange = useCallback((game: Game) => {
    setState({
      lives: game.lives,
      life: lifePercent(you(game)),
      place: game.place ?? 0,
      knocked: game.knocked,
    });
  }, []);
  const { lives, life, place, knocked } = state;

  // It loads while the visitor reads the rules and picks a place to land.
  useEffect(() => {
    void loadIsland();
  }, []);

  return (
    <CanvasGame
      slug="last-one-standing"
      label="Last One Standing: you walk over a 3D island with villages, a temple, a lake and eleven rivals"
      rules={rules}
      onChange={onChange}
      ready={{
        title: "One island, twelve players",
        button: "Jump",
      }}
      resume="Back to the island"
      over={{
        title: place === 1 ? "Last one standing!" : `You came ${placeName(place)}`,
        body: `You knocked out ${knocked} of ${RIVALS}.`,
        button: "Jump again",
      }}
      unit={() => "points"}
      status={
        <div className="flex items-center gap-3 text-white">
          <p className="flex gap-1">
            <span className="sr-only">{lives} lives left</span>
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <svg key={i} viewBox="0 0 24 22" className={`h-6 ${i < lives ? "" : "opacity-30"}`} aria-hidden="true">
                <path
                  d="M12 21C-6 9 3-3 12 5 21-3 30 9 12 21Z"
                  fill="#ee6a5f"
                  stroke="#fff"
                  strokeWidth="1.5"
                />
              </svg>
            ))}
          </p>
          <p className="display text-3xl tabular-nums">
            <span className="sr-only">Life </span>
            {life}%
          </p>
        </div>
      }
    />
  );
}
