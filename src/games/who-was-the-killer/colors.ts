// The colours of the house, from the theme the visitor picked.
import { readPalette } from "@/lib/theme";

import { mix } from "../canvas";
import type { Look } from "./cases";
import type { RoomName } from "./house";

export const HAIR: Record<Look["hair"], string> = { black: "#2b2029", brown: "#94582f", grey: "#b9b3bf" };
export const COAT: Record<Look["coat"], string> = {
  red: "#b8434f",
  blue: "#3b6ea3",
  green: "#4b8057",
  plum: "#7a5290",
  sand: "#c7a26b",
};

export function getColors() {
  const color = readPalette();
  const lampOff = document.documentElement.dataset.theme === "dark";
  const cream = color("--cream");
  const walls: Record<RoomName, string> = {
    hall: mix(color("--wall-low"), color("--soft"), 0.35),
    library: mix(color("--deep"), color("--wall-low"), 0.4),
    "music room": mix(color("--paint"), color("--deep"), 0.3),
    kitchen: mix(color("--warm"), cream, 0.3),
    bedroom: mix(color("--soft"), cream, 0.25),
    bathroom: mix("#7fb3b8", cream, 0.3),
    "garden room": mix("#7f9f78", cream, 0.2),
  };
  return {
    lampOff,
    walls,
    ridges: [color("--night-6"), color("--night-4")],
    sky: [color("--night-1"), color("--night-3"), color("--night-5")],
    glass: color("--night-4"),
    cream,
    ceiling: mix(cream, "#ffffff", 0.35),
    wood: color("--wood"),
    edge: color("--wood-edge"),
    planks: [0, 0.18, 0.32].map((share) => mix(color("--wood-edge"), color("--wood"), share + 0.12)),
    dark: mix(color("--wood"), "#1e0e1a", 0.55),
    cloth: color("--cloth"),
    paint: color("--paint"),
    soft: color("--soft"),
    bold: color("--bold"),
    warm: color("--warm"),
    deep: color("--deep"),
    knit: color("--knit"),
  };
}

export type Colors = ReturnType<typeof getColors>;
