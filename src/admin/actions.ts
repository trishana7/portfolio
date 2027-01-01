"use server";

import { refresh } from "next/cache";

import { check, inOrder } from "./check";
import { sectionIds } from "./fields";
import { isThisComputer, pictureName, readSection, writePublic, writeSection } from "./files";
import { FILE_LIMIT } from "./limits";
import { closeSession, mayEdit, openWith } from "./session";

type Result = { error?: string };

const elsewhere: Result = { error: "This only works on the computer that runs the site." };

/** Shows the login again. What you typed is kept in the browser until then. */
function refuse(): Result {
  refresh();
  return { error: "Log in again to save this." };
}

export async function logIn(_: Result, form: FormData): Promise<Result> {
  if (!(await isThisComputer())) return elsewhere;
  const password = form.get("password");
  return { error: await openWith(typeof password === "string" ? password : "") };
}

export async function logOut() {
  await closeSession();
}

export async function save(name: string, version: string, value: unknown): Promise<Result & { version?: string }> {
  if (!(await mayEdit())) return refuse();
  const id = sectionIds.find((item) => item === name);
  if (!id) return { error: "There is nothing with this name." };

  const { value: tidy, errors } = check(id, value);
  if (Object.keys(errors).length > 0) return { error: "Something is not right yet." };
  if ((await readSection(id)).version !== version) {
    return { error: "The file was changed in the meantime. Press Undo changes to see it, then try again." };
  }
  const saved = await writeSection(id, inOrder(id, tidy));
  refresh();
  return { version: saved };
}

export async function savePicture(form: FormData): Promise<Result & { src?: string }> {
  if (!(await mayEdit())) return refuse();
  const content = await contentOf(form);
  // Every WebP file starts with RIFF, its size, and WEBP.
  if (!content || startOf(content, 0) !== "RIFF" || startOf(content, 8) !== "WEBP") {
    return { error: "This picture could not be used." };
  }
  return { src: await writePublic("pictures", pictureName(content), content) };
}

export async function saveCv(form: FormData): Promise<Result & { src?: string }> {
  if (!(await mayEdit())) return refuse();
  const content = await contentOf(form);
  if (!content || startOf(content, 0) !== "%PDF") return { error: "This is not a PDF." };
  const profile = await readSection("profile");
  const { cvUrl } = check("profile", profile.value).value as { cvUrl?: string };
  return { src: await writePublic("", cvUrl?.slice(1) ?? "cv.pdf", content) };
}

async function contentOf(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || file.size > FILE_LIMIT) return;
  return new Uint8Array(await file.arrayBuffer());
}

const startOf = (content: Uint8Array, at: number) => String.fromCharCode(...content.subarray(at, at + 4));
