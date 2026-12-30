/** The colour themes. Their colours are at the top of globals.css. */
export const palettes = [
  { id: "lilac", name: "Lilac" },
  { id: "rose", name: "Rose" },
  { id: "sage", name: "Sage" },
  { id: "ocean", name: "Ocean" },
] as const;

export type PaletteId = (typeof palettes)[number]["id"];

const LAMP_KEY = "theme";
const PALETTE_KEY = "palette";
const ids: string[] = palettes.map(({ id }) => id);

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

/** Light means the lamp is on; dark means it is off. */
export type Lamp = "light" | "dark";

export function setLamp(lamp: Lamp) {
  document.documentElement.dataset.theme = lamp;
  save(LAMP_KEY, lamp);
}

export function toggleTheme() {
  setLamp(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
}

export function setPalette(id: PaletteId) {
  document.documentElement.dataset.palette = id;
  save(PALETTE_KEY, id);
}

export function applySavedTheme() {
  try {
    const { dataset } = document.documentElement;
    const palette = localStorage.getItem(PALETTE_KEY);
    if (localStorage.getItem(LAMP_KEY) === "dark") dataset.theme = "dark";
    if (palette && ids.includes(palette)) dataset.palette = palette;
  } catch {}
}

/** The same as applySavedTheme, to run in the page before it is first painted. */
export const themeScript = `(function(){try{var d=document.documentElement.dataset,p=localStorage.getItem("${PALETTE_KEY}");if(localStorage.getItem("${LAMP_KEY}")==="dark")d.theme="dark";if(${JSON.stringify(ids)}.includes(p))d.palette=p}catch(e){}})()`;

/** Calls back when the lamp is switched or another palette is chosen. */
export function watchTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme", "data-palette"],
  });
  return () => observer.disconnect();
}

/** Returns a function that looks up colours such as "--wood" for canvas drawings. */
export function readPalette() {
  const style = getComputedStyle(document.documentElement);
  return (name: string) => style.getPropertyValue(name).trim();
}
