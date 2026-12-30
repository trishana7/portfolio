import type { ReactNode } from "react";

import { profile } from "@/content/profile";
import { type Tone, toneField } from "@/lib/tones";

import { Scene3D } from "./Scene3D";
import { Books, Cat, Clock, Controller, Dice, Letter, Laptop, Mug, Plant } from "./room/objects";

type SceneName = "work" | "years" | "me" | "games" | "post";

/** What stands on the desk, as x positions in a frame 620 wide. */
const scenes: Record<SceneName, { x: number; scale?: number; thing: ReactNode }[]> = {
  work: [
    { x: 96, scale: 0.95, thing: <Plant /> },
    { x: 330, scale: 1.2, thing: <Laptop /> },
    { x: 550, thing: <Mug /> },
  ],
  years: [
    { x: 190, scale: 1.45, thing: <Books /> },
    { x: 418, scale: 1.1, thing: <Clock /> },
    { x: 550, scale: 0.8, thing: <Plant /> },
  ],
  me: [
    { x: 190, scale: 1.5, thing: <Cat /> },
    { x: 470, scale: 1.15, thing: <Plant /> },
  ],
  games: [
    { x: 210, scale: 1.4, thing: <Controller /> },
    { x: 500, scale: 1.3, thing: <Dice /> },
  ],
  post: [
    { x: 230, scale: 1.25, thing: <Letter /> },
    { x: 470, scale: 1.15, thing: <Mug /> },
  ],
};

type PageHeaderProps = {
  title: string;
  tone: Tone;
  scene: SceneName;
  /** Fills the first screen. */
  full?: boolean;
  children?: ReactNode;
};

/** A page title on a coloured wall, with a part of the desk beside it. */
export function PageHeader({ title, tone, scene, full, children }: PageHeaderProps) {
  const { className, theme } = toneField[tone];
  const drawing = (
    <svg
      viewBox="0 0 620 270"
      className="relative z-10 -mb-2 block w-full max-w-155 justify-self-center lg:justify-self-end"
      aria-hidden="true"
    >
      {scenes[scene].map(({ x, scale = 1, thing }, i) => (
        <g key={x} transform={`translate(${x} 268) scale(${scale})`}>
          <g className="settle" style={{ animationDelay: `${i * 50}ms` }}>
            {thing}
          </g>
        </g>
      ))}
    </svg>
  );
  return (
    <header
      data-theme={theme}
      className={`field relative flex flex-col overflow-hidden ${className} ${
        full ? "min-h-[calc(100svh-4rem)]" : ""
      }`}
    >
      <div className="wrap grid flex-1 items-end gap-x-10 gap-y-8 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="arrive self-center lg:pb-16">
          <h1 className="text-[clamp(3rem,8vw,6rem)] leading-none">{title}</h1>
          {children && (
            <div className="mt-4 max-w-[44ch] text-lg sm:text-xl">{children}</div>
          )}
        </div>
        {scene === "me" ? (
          <Scene3D
            view="hello"
            label={`${profile.name} waving, with a sleeping cat`}
            className="relative z-10 -mb-2.5 block h-80 w-full sm:h-96"
          >
            {drawing}
          </Scene3D>
        ) : (
          drawing
        )}
      </div>
      <div aria-hidden="true" className="h-12 border-t-8 border-(--desk-edge) bg-(--desk) sm:h-16" />
    </header>
  );
}
