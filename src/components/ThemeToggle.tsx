"use client";

import { useLayoutEffect } from "react";

import { applySavedTheme, toggleTheme } from "@/lib/theme";

import { MoonIcon, SunIcon } from "./LampIcons";

export function ThemeToggle() {
  // React's development remount clears the attribute set by the script in
  // layout.tsx, so apply the saved value again. This changes nothing in production.
  useLayoutEffect(applySavedTheme, []);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between dark and light theme"
      className="grid size-11 place-items-center rounded-md text-muted transition-colors hover:text-text"
    >
      <SunIcon className="size-5 light:hidden" />
      <MoonIcon className="hidden size-5 light:block" />
    </button>
  );
}
