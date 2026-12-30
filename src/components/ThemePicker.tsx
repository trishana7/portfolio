"use client";

import { useSyncExternalStore } from "react";

import {
  type Lamp,
  type PaletteId,
  palettes,
  setLamp,
  setPalette,
  watchTheme,
} from "@/lib/theme";

import { MoonIcon, SunIcon } from "./LampIcons";

const MENU = "theme-menu";

const lamps: { id: Lamp; name: string; Icon: typeof SunIcon }[] = [
  { id: "light", name: "Light", Icon: SunIcon },
  { id: "dark", name: "Dark", Icon: MoonIcon },
];

/** The girl at her desk, very small, in the colours of one theme. */
function Swatch({ palette }: { palette: PaletteId }) {
  return (
    <svg
      viewBox="0 0 120 72"
      data-palette={palette}
      className="block w-full rounded-lg outline-offset-2 outline-text peer-checked:outline-2 peer-focus-visible:outline-3 peer-focus-visible:outline-accent-text"
      aria-hidden="true"
    >
      <rect width="120" height="72" fill="var(--wall-low)" />
      <path d="M76 8H108V40H76Z" fill="var(--night-3)" stroke="var(--cream)" strokeWidth="3" />
      <circle cx="98" cy="18" r="4" fill="#fff0cf" />
      <path d="M70 5H80Q82 28 76 45H70ZM114 5H104Q102 28 108 45H114Z" fill="var(--cloth)" />
      <path d="M18 60 14 42 24 30" fill="none" stroke="var(--cream)" strokeWidth="2.5" />
      <path d="M19 24 32 32 20 41Z" fill="var(--paint)" />
      <path d="M40 36C38 16 74 16 72 36L74 50H38Z" fill="#4a2b2c" />
      <path d="M36 72C36 52 46 49 56 49S76 52 76 72Z" fill="var(--knit)" />
      <circle cx="56" cy="36" r="12" fill="#f0bf9d" />
      <path d="M43 34C46 22 62 20 69 34 62 32 58 28 56 26 53 30 48 33 43 34Z" fill="#4a2b2c" />
      <g fill="none" stroke="var(--glasses)" strokeWidth="1.6">
        <circle cx="51" cy="37" r="3.8" />
        <circle cx="61" cy="37" r="3.8" />
      </g>
      <path d="M0 60H120V72H0Z" fill="var(--wood-edge)" />
    </svg>
  );
}

export function ThemePicker() {
  const current = useSyncExternalStore(
    watchTheme,
    () => document.documentElement.dataset.palette,
    () => palettes[0].id,
  );
  const lamp = useSyncExternalStore(
    watchTheme,
    () => document.documentElement.dataset.theme,
    () => "light",
  );

  return (
    <>
      <button
        type="button"
        popoverTarget={MENU}
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-md text-muted transition-colors hover:text-text"
      >
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
          <path d="M12 12V2A10 10 0 0 1 20.7 17Z" fill="var(--bold)" />
          <path d="M12 12 20.7 17A10 10 0 0 1 3.3 17Z" fill="var(--warm)" />
          <path d="M12 12 3.3 17A10 10 0 0 1 12 2Z" fill="var(--wall-low)" />
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <span className="max-lg:sr-only">Themes</span>
      </button>
      <div
        id={MENU}
        popover="auto"
        className="theme-menu max-h-[calc(100dvh-5rem)] w-72 overflow-y-auto rounded-2xl border border-line bg-raised p-4 text-text shadow-xl"
      >
        <fieldset>
          <legend className="display text-xl">Pick a theme</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {palettes.map(({ id, name }) => (
              <label key={id} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="palette"
                  value={id}
                  checked={current === id}
                  onChange={() => setPalette(id)}
                  className="peer sr-only"
                />
                <Swatch palette={id} />
                <span className="mt-1.5 block text-center text-sm peer-checked:font-semibold">
                  {name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-4 border-t border-line pt-4">
          <legend className="sr-only">Light or dark</legend>
          <div className="grid grid-cols-2 gap-3">
            {lamps.map(({ id, name, Icon }) => (
              <label
                key={id}
                className="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line text-sm outline-offset-2 outline-text has-checked:font-semibold has-checked:outline-2 has-focus-visible:outline-3 has-focus-visible:outline-accent-text"
              >
                <input
                  type="radio"
                  name="lamp"
                  value={id}
                  checked={lamp === id}
                  onChange={() => setLamp(id)}
                  className="sr-only"
                />
                <Icon className="size-5" />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </>
  );
}
