import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { headers } from "next/headers";

import { type Json, type SectionId, sectionIds } from "./fields";

/** What is in a file, and a mark that changes when the file does. */
export type Saved = { value: Json; version: string };

const DATA = join(process.cwd(), "src", "content", "data");
const PUBLIC = join(process.cwd(), "public");

const markOf = (content: string | Uint8Array) => createHash("sha256").update(content).digest("hex").slice(0, 12);

/**
 * `-H localhost` in package.json makes `pnpm dev` listen to this computer only. This is a second check, for when
 * somebody leaves that out. Headers can be faked, so it is not enough by itself: see session.ts for the login.
 */
export async function isThisComputer() {
  const list = await headers();
  const host = (list.get("host") ?? "").replace(/:\d+$/, "");
  const from = (list.get("x-forwarded-for") ?? "").split(",").map((address) => address.trim());
  return (
    ["localhost", "127.0.0.1", "[::1]"].includes(host) &&
    from.every((address) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address))
  );
}

export async function readSection(id: SectionId): Promise<Saved> {
  const text = await readFile(join(DATA, `${id}.json`), "utf8");
  return { value: JSON.parse(text), version: markOf(text) };
}

export async function readSections() {
  const all = await Promise.all(sectionIds.map(async (id) => [id, await readSection(id)] as const));
  return Object.fromEntries(all) as Record<SectionId, Saved>;
}

/** Returns the mark of the new file. */
export async function writeSection(id: SectionId, value: Json) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  await writeFile(join(DATA, `${id}.json`), text);
  return markOf(text);
}

/** Puts a file in public/ and returns its address on the site. */
export async function writePublic(folder: string, name: string, content: Uint8Array) {
  await mkdir(join(PUBLIC, folder), { recursive: true });
  await writeFile(join(PUBLIC, folder, name), content);
  return folder ? `/${folder}/${name}` : `/${name}`;
}

/** A new picture gets a new name, so that no browser keeps showing the old one. */
export const pictureName = (content: Uint8Array) => `${markOf(content)}.webp`;
