import { type Field, type Item, type Json, type ListField, type SectionId, sections, sketchNames, type TextField } from "./fields";

/** What is wrong, by the place of the field, such as "2.sections.0.title". */
export type Errors = Record<string, string>;

const LONGEST = 5000;

const formats: Record<NonNullable<TextField["format"]>, { test: (text: string) => boolean; error: string }> = {
  email: { test: (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text), error: "This is not an email address" },
  phone: { test: (text) => /^\+?[\d ()-]{6,24}$/.test(text), error: "This is not a phone number" },
  url: { test: isWebAddress, error: "Start with https:// and write the whole address" },
  month: { test: (text) => /^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(text), error: "Pick a month and a year" },
  year: { test: (text) => /^(19|20)\d\d$/.test(text), error: "Write a year, such as 2022" },
  slug: {
    test: (text) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(text),
    error: "Use small letters, numbers and single dashes",
  },
};

function isWebAddress(text: string) {
  try {
    return /^https?:$/.test(new URL(text).protocol) && !/\s/.test(text);
  } catch {
    return false;
  }
}

/** "My new app!" becomes "my-new-app". */
export function toSlug(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const place = (path: string, key: string | number) => (path ? `${path}.${key}` : String(key));

const isItem = (value: unknown): value is Item =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const isEmpty = (value: Json) => value === "" || (Array.isArray(value) && value.length === 0);

/**
 * Tidies what was typed and says what is wrong with it. The admin page uses this while you type, and the server
 * again before it saves, so only the fields in fields.ts can end up in a file.
 */
export function check(id: SectionId, value: unknown) {
  const errors: Errors = {};
  return { value: tidy(sections[id].field, value, "", errors), errors };
}

function tidy(field: Field, value: unknown, path: string, errors: Errors): Json {
  switch (field.kind) {
    case "text":
      return tidyText(field, value, path, errors);
    case "yes":
      return value === true;
    case "choice":
      if (!field.options.includes(value as string)) errors[path] = "Pick one";
      return toText(value);
    case "words":
    case "lines":
      return tidyTexts(field, value, path, errors);
    case "group":
      return tidyItem(field.fields, value, path, errors);
    case "list":
      return tidyList(field, value, path, errors);
    case "cover":
      return tidyCover(value, path, errors);
    case "cv": {
      const text = toText(value);
      if (text && !/^\/[\w-]+\.pdf$/.test(text)) errors[path] = "This is not a PDF of this site";
      return text;
    }
  }
}

function tidyText(field: TextField, value: unknown, path: string, errors: Errors) {
  const text = toText(value);
  if (!text) {
    if (!field.optional) errors[path] = "Fill this in";
  } else if (text.length > LONGEST) {
    errors[path] = "This is too long";
  } else if (field.format && !formats[field.format].test(text)) {
    errors[path] = formats[field.format].error;
  }
  return text;
}

function tidyTexts(field: Field, value: unknown, path: string, errors: Errors) {
  // While you type, these are one text.
  const parts = typeof value === "string" ? value.split(field.kind === "words" ? "," : "\n") : value;
  const texts = (Array.isArray(parts) ? parts : []).map(toText).filter(Boolean);
  const twice = texts.find((text, i) => texts.indexOf(text) !== i);
  if (twice) errors[path] = `This is in here twice: ${twice.length > 40 ? `${twice.slice(0, 40)}…` : twice}`;
  else if (texts.length === 0 && !field.optional) errors[path] = "Fill this in";
  else if (texts.some((text) => text.length > LONGEST)) errors[path] = "This is too long";
  return texts;
}

function tidyItem(fields: Field[], value: unknown, path: string, errors: Errors) {
  const given = isItem(value) ? value : {};
  const item: Item = {};
  for (const field of fields) {
    let from: Json | undefined = given[field.key];
    if (field.kind === "text" && field.from && !toText(from)) from = toSlug(toText(given[field.from]));
    const at = place(path, field.key);
    const tidied = tidy(field, from, at, errors);
    // Links always have a list, even an empty one. Other empty things are left out of the file.
    if (field.optional && isEmpty(tidied) && !keptEmpty.has(field.key)) continue;
    item[field.key] = tidied;
    if (field.kind === "text" && field.after && !errors[at] && tidied && tidied < item[field.after]) {
      errors[at] = "This is before the start";
    }
  }
  return item;
}

// The site reads these without asking whether they are there.
const keptEmpty = new Set(["social", "stack", "sections"]);

function tidyList(field: ListField, value: unknown, path: string, errors: Errors) {
  const items = (Array.isArray(value) ? value : []).map((item, i) => tidyItem(field.fields, item, place(path, i), errors));
  for (const key of field.unique ?? []) {
    const seen = new Set<string>();
    items.forEach((item, i) => {
      const text = String(item[key]).toLowerCase();
      if (text && seen.has(text)) errors[place(place(path, i), key)] ??= "There is already one with this name";
      seen.add(text);
    });
  }
  const min = field.min ?? 0;
  if (items.length < min) errors[path] = min === 1 ? `Keep at least one ${field.one}` : `Keep at least ${min} ${field.one}s`;
  return items;
}

/** Newest first, if the list is sorted by date. Only for saving, so that nothing moves while you type. */
export function inOrder(id: SectionId, value: Json) {
  const { field } = sections[id];
  if (field.kind !== "list" || !field.newest) return value;
  const { newest } = field;
  return (value as Item[]).toSorted((a, b) => String(b[newest]).localeCompare(String(a[newest])));
}

function tidyCover(value: unknown, path: string, errors: Errors): Json {
  const given = isItem(value) ? value : {};
  if (given.kind === "image") {
    const src = toText(given.src);
    const alt = toText(given.alt);
    if (!/^\/([\w-]+\/)*[\w-]+\.(webp|png|jpe?g|avif)$/.test(src)) errors[path] = "Choose a picture";
    else if (!alt) errors[place(path, "alt")] = "Say what is in the picture, for people who cannot see it";
    return { kind: "image", src, alt };
  }
  if (!sketchNames.some((name) => name === given.name)) errors[path] = "Pick a drawing";
  return { kind: "sketch", name: toText(given.name) };
}
