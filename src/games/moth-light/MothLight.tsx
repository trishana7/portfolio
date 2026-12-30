"use client";

import { useCallback, useMemo, useState } from "react";

import { Moth } from "@/components/Moth";

import { CanvasGame, type Rules } from "../CanvasGame";
import { drawGame, getScenery } from "./draw";
import {
  createGame,
  type Game,
  type GameEvent,
  MAX_LIVES,
  score,
  step,
  WORLD_HEIGHT,
} from "./engine";

const CLIMB_KEYS = [" ", "ArrowUp", "w", "W"];

export function MothLight({ skills }: { skills: string[] }) {
  const [lives, setLives] = useState(MAX_LIVES);
  const [caught, setCaught] = useState<string[]>([]);

  const rules = useMemo<Rules<Game, GameEvent, ReturnType<typeof getScenery>>>(
    () => ({
      worldHeight: WORLD_HEIGHT,
      keys: CLIMB_KEYS,
      create: (width) => createGame(skills, width),
      step: (game, dt, { keys, down }) => step(game, dt, down || keys.size > 0),
      score,
      notes: {
        firefly: [880],
        skill: [523, 659, 784],
        bloom: [392, 523, 659],
        hit: [196, 147],
        complete: [523, 659, 784, 1047, 1319],
        over: [330, 262, 196],
      },
      getScenery,
      draw: drawGame,
    }),
    [skills],
  );

  const onChange = useCallback((game: Game) => {
    setLives(game.lives);
    setCaught([...game.caught]);
  }, []);

  return (
    <>
      <CanvasGame
        slug="moth-light"
        label="Moth Light: a luna moth flying over a garden at night"
        rules={rules}
        onChange={onChange}
        ready={{
          title: "Ready to fly?",
          body: (
            <>
              Hold <strong>Space</strong>, or press and hold the screen, to climb.
              Let go to drop.
            </>
          ),
          button: "Fly",
        }}
        resume="Keep flying"
        over={{
          title: caught.length === skills.length ? "Every light is on!" : "Your light went out",
          body: `You caught ${caught.length} of ${skills.length} skills.`,
          button: "Fly again",
        }}
        unit={() => "points"}
        status={
          <p className="flex items-center gap-1.5 pt-1">
            <span className="sr-only">{lives} moths left</span>
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <Moth key={i} className={`h-8 ${i < lives ? "" : "opacity-30"}`} />
            ))}
          </p>
        }
      />

      <section className="mt-10">
        <h2 className="text-2xl">
          Skills on your string: {caught.length} of {skills.length}
        </h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {skills.map((skill) => {
            const isCaught = caught.includes(skill);
            return (
              <li
                key={skill}
                className={`rounded-lg border px-3 py-1 ${
                  isCaught
                    ? "border-accent bg-accent font-semibold text-on-accent"
                    : "border-line text-muted"
                }`}
              >
                {skill}
                {isCaught && <span className="sr-only"> (caught)</span>}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
