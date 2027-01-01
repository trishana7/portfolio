"use client";

import { useActionState } from "react";

import { logIn } from "./actions";
import { box, Labelled } from "./inputs";

export function Login() {
  const [{ error }, send, isSending] = useActionState(logIn, {});
  return (
    <div className="wrap section">
      <form action={send} className="mx-auto grid max-w-96 gap-5">
        <h1 className="text-4xl">Log in</h1>
        <Labelled field={{ label: "Password" }}>
          {(props) => (
            <input
              {...props}
              type="password"
              name="password"
              autoComplete="current-password"
              required
              autoFocus
              className={box}
            />
          )}
        </Labelled>
        <button type="submit" disabled={isSending} className="button button-primary disabled:opacity-50">
          Log in
        </button>
        <p role="alert" className="font-semibold text-accent-text empty:hidden">
          {!isSending && error}
        </p>
      </form>
    </div>
  );
}
