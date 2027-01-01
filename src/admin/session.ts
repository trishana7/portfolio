import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { isThisComputer } from "./files";

const COOKIE = "admin";
const PATH = "/admin";
const HOURS = 12;
const TRIES = 5;
const PAUSE = 60_000;

let wrongTries = 0;
let pausedUntil = 0;

/** Set in .env.local, which git ignores. Without it, nobody gets in. */
const getPassword = () => process.env.ADMIN_PASSWORD ?? "";

/** Signed with the password, so a new password also ends every login. */
const sign = (text: string) => createHmac("sha256", getPassword()).update(text).digest("hex");

function isSame(a: string, b: string) {
  const [one, other] = [Buffer.from(a), Buffer.from(b)];
  return one.length === other.length && timingSafeEqual(one, other);
}

/** Whoever asks is on this computer and logged in. Every action has to check this, not only the page. */
export async function mayEdit() {
  if (!getPassword() || !(await isThisComputer())) return false;
  const [until = "", signature = ""] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return isSame(signature, sign(until)) && Number(until) > Date.now();
}

/** Returns what is wrong, if anything. */
export async function openWith(password: string) {
  if (!getPassword()) return "Add ADMIN_PASSWORD to the file .env.local first.";
  if (Date.now() < pausedUntil) return "Too many tries. Wait a minute, then try again.";
  if (!isSame(sign(password), sign(getPassword()))) {
    wrongTries += 1;
    if (wrongTries >= TRIES) {
      wrongTries = 0;
      pausedUntil = Date.now() + PAUSE;
    }
    return "This password is not right.";
  }
  wrongTries = 0;
  const until = String(Date.now() + HOURS * 3_600_000);
  (await cookies()).set(COOKIE, `${until}.${sign(until)}`, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: PATH,
    maxAge: HOURS * 3600,
  });
}

export async function closeSession() {
  (await cookies()).set(COOKIE, "", { path: PATH, maxAge: 0 });
}
