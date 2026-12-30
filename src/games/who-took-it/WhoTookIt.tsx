"use client";

import { useEffect, useRef, useState } from "react";

import { seededRandom } from "@/lib/random";

import { saveBest, useBest } from "../best-score";
import { type Case, clueRoom, clueText, createCase, MAX_GUESSES, speech } from "./cases";
import { Portrait } from "./Portrait";
import { RoomArt } from "./RoomArt";

// The house behind the first message. It is the same on the server and in the
// browser, so it does not change while the page loads.
const example = createCase(1, seededRandom(12));

type State = {
  current: Case;
  solved: number;
  guesses: number;
  /** The room each person has been put in by the player. */
  put: (number | null)[];
  /** The person who goes in the next room that is pressed. */
  chosen: number | null;
  /** Rooms that have been searched. */
  searched: number[];
  /** People who were accused but told the truth. */
  cleared: number[];
  /** Asks again before accusing this person. */
  doubt: number | null;
  phase: "ready" | "playing" | "solved" | "lost";
};

function open(current: Case, solved: number, guesses: number): State {
  return {
    current,
    solved,
    guesses,
    put: current.people.map(() => null),
    chosen: null,
    searched: [],
    cleared: [],
    doubt: null,
    phase: "playing",
  };
}

function capital(text: string) {
  return text[0].toUpperCase() + text.slice(1);
}

export function WhoTookIt() {
  const [state, setState] = useState<State>(() => ({ ...open(example, 0, MAX_GUESSES), phase: "ready" }));
  const best = useBest("who-took-it");
  const nextButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const { current, solved, guesses, put, chosen, searched, cleared, doubt, phase } = state;
  const { people, rooms, columns, scene, claims, clues, thief, truth, thing } = current;
  const done = phase === "solved" || phase === "lost";
  const at = done ? truth : put;
  const unread = clues.filter((clue) => !searched.includes(clueRoom(clue))).length;

  useEffect(() => {
    if (done) nextButton.current?.focus();
  }, [done]);

  function change(next: Partial<State>) {
    setState({ ...state, ...next });
  }

  function begin(again: boolean) {
    const count = again ? 0 : solved;
    setState(open(createCase(count, Math.random), count, again ? MAX_GUESSES : guesses));
    title.current?.focus({ preventScroll: true });
  }

  function pressRoom(room: number) {
    const inside = put.indexOf(room);
    if (chosen !== null) {
      // One person in each room, so whoever was here goes back.
      const next = put.map((old, who) => (who === chosen ? room : old === room ? null : old));
      change({ put: next, chosen: null });
    } else if (!searched.includes(room)) {
      change({ searched: [...searched, room] });
    } else if (inside >= 0) {
      change({ chosen: inside });
    }
  }

  function pressPerson(who: number) {
    if (chosen === who) {
      // Pressing twice takes someone out of the house again.
      change({ chosen: null, put: put.map((room, i) => (i === who ? null : room)) });
    } else {
      change({ chosen: who });
    }
  }

  function accuse(who: number) {
    if (who === thief) {
      saveBest("who-took-it", solved + 1);
      change({ phase: "solved", solved: solved + 1, chosen: null, doubt: null });
      return;
    }
    change({
      guesses: guesses - 1,
      cleared: [...cleared, who],
      chosen: null,
      doubt: null,
      phase: guesses === 1 ? "lost" : "playing",
    });
  }

  const culprit = people[thief];

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-surface">
        <div inert={phase === "ready"} className="grid gap-8 p-4 sm:p-7 lg:grid-cols-[1.35fr_1fr]">
          <section aria-label="The house">
            <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
              <h2 ref={title} tabIndex={-1} className="text-2xl outline-none sm:text-3xl">
                The {thing} is gone
              </h2>
              <p className="text-muted">
                Case {phase === "solved" ? solved : solved + 1}, {guesses} {guesses === 1 ? "guess" : "guesses"} left
              </p>
            </div>

            <div className={`mt-5 ${columns === 2 ? "max-w-md" : ""}`}>
              <svg viewBox="0 0 400 44" className="block w-full" aria-hidden="true">
                <path d="M306 22V2H330V30Z" fill="var(--wood)" />
                <path d="M0 44L46 8H354L400 44Z" fill="var(--paint)" />
                <path d="M12 35H388M25 25H375M37 15H363" stroke="#000" strokeWidth="2" opacity=".14" />
              </svg>
              <ul
                className={`grid gap-1.5 bg-wood p-1.5 ${columns === 2 ? "grid-cols-2" : "grid-cols-3"}`}
              >
                {rooms.map((room, i) => {
                  const who = at.findIndex((where) => where === i);
                  const looked = done || searched.includes(i);
                  const label = [
                    capital(room),
                    i < columns ? "upstairs" : "downstairs",
                    i === scene && `the ${thing} was here`,
                    who >= 0 && `${people[who].name} is here`,
                    chosen !== null ? `put ${people[chosen].name} here` : !looked && "search this room",
                  ].filter(Boolean).join(", ");
                  return (
                    <li key={room} className="relative">
                      <button
                        type="button"
                        aria-label={label}
                        disabled={done}
                        onClick={() => pressRoom(i)}
                        className={`relative block w-full overflow-hidden text-left ${
                          chosen !== null ? "outline-2 -outline-offset-2 outline-white/70 hover:outline-4" : ""
                        }`}
                      >
                        <RoomArt room={room} />
                        <span
                          className={`absolute inset-0 bg-night-1 transition-opacity ${looked ? "opacity-0" : "opacity-45"}`}
                        />
                        {i === scene && (
                          <span className="absolute top-1.5 left-1.5 rounded-md bg-accent px-1.5 py-0.5 text-xs font-semibold text-on-accent sm:text-sm">
                            Taken here
                          </span>
                        )}
                        {!looked && (
                          <svg
                            viewBox="0 0 24 24"
                            className="absolute top-1/2 left-1/2 w-9 -translate-1/2 sm:w-11"
                            fill="none"
                            stroke="#fff"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <circle cx="10" cy="10" r="6.5" fill="#fff" fillOpacity=".2" />
                            <path d="M15 15L21 21" />
                          </svg>
                        )}
                        {who >= 0 && (
                          <Portrait
                            person={people[who]}
                            className="settle absolute bottom-0 left-1/2 w-[46%] -translate-x-1/2 drop-shadow-md"
                          />
                        )}
                      </button>
                      <p aria-hidden="true" className="bg-wood pt-1 text-center text-sm font-semibold text-white">
                        {capital(room)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>

            {!done && (
              <>
                <p className="mt-5 text-muted" role="status">
                  {chosen === null
                    ? "Search the rooms. Then pick a person and press the room they were in."
                    : `Where was ${people[chosen].name}?`}
                </p>
                <ul className="mt-3 grid max-w-md grid-cols-5 gap-2">
                  {people.map((person, who) => (
                    <li key={person.name}>
                      <button
                        type="button"
                        aria-pressed={chosen === who}
                        onClick={() => pressPerson(who)}
                        className={`w-full rounded-xl border-2 bg-raised p-1 text-center text-sm font-semibold ${
                          chosen === who ? "border-accent" : "border-line"
                        }`}
                      >
                        <Portrait person={person} className={put[who] !== null && chosen !== who ? "opacity-35" : ""} />
                        {person.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section aria-label="Notebook">
            {done ? (
              <div className="rounded-2xl bg-raised p-5 sm:p-6" role="status">
                <div className="flex items-center gap-4">
                  <Portrait person={culprit} className="w-20 shrink-0" />
                  <h3 className="text-2xl">
                    {phase === "solved" ? `It was ${culprit.name}!` : `${culprit.name} got away`}
                  </h3>
                </div>
                <p className="mt-4">
                  “{speech(claims[thief], thief, current)}” was the lie. {culprit.name} was in the {rooms[scene]}.
                </p>
                {phase === "lost" && (
                  <p className="mt-2">
                    You solved {solved} {solved === 1 ? "case" : "cases"}.
                  </p>
                )}
                <button
                  ref={nextButton}
                  type="button"
                  onClick={() => begin(phase === "lost")}
                  className="button button-primary mt-5 min-w-36"
                >
                  {phase === "solved" ? "Next case" : "Start again"}
                </button>
              </div>
            ) : (
              <p className="text-muted">Only the thief lies.</p>
            )}

            <h3 className="mt-6 text-xl">What they say</h3>
            <ul className="mt-3 grid gap-2.5">
              {people.map((person, who) => (
                <li key={person.name} className="flex items-center gap-3 rounded-xl bg-raised p-2.5">
                  <Portrait person={person} className="w-13 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-muted">
                      {person.name}
                      {cleared.includes(who) && ", told the truth"}
                      {done && who === thief && ", lied"}
                    </p>
                    <p className="leading-snug">“{speech(claims[who], who, current)}”</p>
                  </div>
                  {!done && !cleared.includes(who) && (
                    <button
                      type="button"
                      aria-label={doubt === who ? `Yes, accuse ${person.name}` : `Accuse ${person.name}`}
                      onClick={() => (doubt === who ? accuse(who) : change({ doubt: who }))}
                      className={`button min-h-11 shrink-0 px-3 text-sm ${doubt === who ? "button-primary" : ""}`}
                    >
                      {doubt === who ? "Sure?" : "Accuse"}
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <h3 className="mt-6 text-xl">What you found</h3>
            <ul className="mt-3 grid gap-2" aria-live="polite">
              {clues
                .filter((clue) => done || searched.includes(clueRoom(clue)))
                .map((clue) => (
                  <li key={clueText(clue, current)} className="border-l-4 border-accent pl-3 leading-snug">
                    {clueText(clue, current)}
                  </li>
                ))}
              {!done && unread > 0 && (
                <li className="text-muted">
                  {unread} {unread === 1 ? "clue is" : "clues are"} still hidden in the house.
                </li>
              )}
            </ul>
          </section>
        </div>

        {phase === "ready" && (
          <div className="absolute inset-0 flex items-start justify-center bg-night-1/55 p-4 pt-20 sm:pt-28">
            <div data-theme="light" className="field w-full max-w-md rounded-2xl bg-bg p-6 sm:p-8">
              <h2 className="text-3xl sm:text-4xl">Somebody is lying</h2>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button type="button" onClick={() => begin(true)} className="button button-primary min-w-36">
                  Open the case
                </button>
                <a href="#how-to-play" className="link">
                  How to play
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="mt-4 text-lg">
        Most cases solved: <strong className="tabular-nums">{best}</strong>
      </p>
    </div>
  );
}
