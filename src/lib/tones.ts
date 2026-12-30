export type Tone = "deep" | "soft" | "warm" | "bold";

/** Each colour field, and the theme whose text colours read well on it. */
export const toneField: Record<
  Tone,
  { className: string; theme: "light" | "dark" }
> = {
  deep: { className: "bg-deep", theme: "dark" },
  soft: { className: "field-pale bg-soft", theme: "light" },
  warm: { className: "field-pale bg-warm", theme: "light" },
  bold: { className: "field-bold bg-bold", theme: "light" },
};

const projectTones: Tone[] = ["deep", "soft", "warm", "bold"];

/** The colour a project keeps in the list and on its own page. */
export function projectTone(index: number) {
  return projectTones[index % projectTones.length];
}
