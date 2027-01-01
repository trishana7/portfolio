import { useEffect, useRef, useState } from "react";

import { clashesOf, fitsOf, getGuest, type Guess, hasAsked, MOST_STARS, reasonsOf, starsFor, type Verdict, weaponsOf } from "./engine";
import type { Case } from "./cases";
import { Panel } from "./Panel";
import { Portrait } from "./Portrait";

type Known = { case: Case; found: string[]; asked: string[]; shown: string[] };

type NotebookProps = {
  known: Known;
  hint: string;
  wrong: number;
  verdict?: Verdict;
  onAccuse: (guess: Guess) => void;
  onStartAgain: () => void;
  onClose: () => void;
};

const tabs = ["Guests", "Clues", "Name the killer"] as const;

export function Notebook({ known, hint, wrong, verdict, onAccuse, onStartAgain, onClose }: NotebookProps) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Guests");

  return (
    <Panel label="Your notebook" wide closeKey="n" onClose={onClose}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl sm:text-3xl">Your notebook</h2>
        <button type="button" onClick={onClose} className="button min-h-11 px-4 text-sm">
          Close
        </button>
      </div>
      <p className="mt-1 text-muted">{hint}.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`button min-h-11 px-3 text-sm sm:px-4 ${tab === name ? "button-primary" : ""}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {tab === "Guests" && <Guests known={known} />}
        {tab === "Clues" && <Clues known={known} />}
        {tab === "Name the killer" && (
          <Accuse known={known} wrong={wrong} verdict={verdict} onAccuse={onAccuse} onStartAgain={onStartAgain} />
        )}
      </div>
    </Panel>
  );
}

function Guests({ known }: { known: Known }) {
  const { guests, victim, time } = known.case;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {guests.map((guest) => {
        const clashes = clashesOf(known, guest.id);
        return (
          <li key={guest.id} className={`rounded-xl border-2 bg-raised p-4 ${clashes.length ? "border-accent" : "border-line"}`}>
            <div className="flex items-center gap-3">
              <Portrait guest={guest} className="w-14 shrink-0" />
              <p className="leading-snug">
                <strong className="text-lg">{guest.name}</strong>
                <span className="block text-muted">{guest.job}</span>
              </p>
            </div>
            <dl className="mt-3 grid gap-2 leading-snug">
              <div>
                <dt className="text-sm text-muted">Where at {time}?</dt>
                <dd>
                  {hasAsked(known, guest.id, "where") ? guest.where.note : <span className="text-muted">Not asked yet</span>}
                  {fitsOf(known, guest.id).map(({ note }) => (
                    <span key={note} className="block font-semibold">
                      ✓ {note}
                    </span>
                  ))}
                  {clashes.map(({ thing, note, now, cleared }) => (
                    <span key={thing} className="block">
                      <span className="block font-semibold text-accent-text">✗ {note}</span>
                      {cleared ? (
                        <span className="block font-semibold">{now}</span>
                      ) : (
                        <span className="block">Show it to {guest.name}, and see what happens.</span>
                      )}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">What about {victim}?</dt>
                <dd>{hasAsked(known, guest.id, "about") ? guest.about.note : <span className="text-muted">Not asked yet</span>}</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

function Clues({ known }: { known: Known }) {
  const { things } = known.case;
  const found = known.found.map((id) => things.find((thing) => thing.id === id)!);
  return (
    <>
      <p className="font-semibold">
        {found.length} of {things.length} found
      </p>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2">
        {found.map(({ id, title, text, means }) => (
          <li key={id} className="border-l-4 border-accent pl-3 leading-snug">
            <strong>{title}</strong>
            <span className="block text-muted">{text}</span>
            <span className="block">{means}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const parts = { who: "The killer", what: "The weapon", why: "The reason" } as const;

/** Such as "Not yet. The reason is right. The killer and the weapon are not." */
function judge(verdict: Verdict) {
  const names = (right: boolean) =>
    (["who", "what", "why"] as const).filter((part) => verdict[part] === right).map((part) => parts[part]);
  const list = (words: string[]) => words.map((word, i) => (i ? word.toLowerCase() : word)).join(" and ");
  const [good, bad] = [names(true), names(false)];
  if (good.length === 0) return "Not yet. None of the three is right.";
  return `Not yet. ${list(good)} ${good.length > 1 ? "are" : "is"} right. ${list(bad)} ${bad.length > 1 ? "are" : "is"} not.`;
}

function Accuse({
  known,
  wrong,
  verdict,
  onAccuse,
  onStartAgain,
}: Pick<NotebookProps, "known" | "wrong" | "verdict" | "onAccuse" | "onStartAgain">) {
  const [guess, setGuess] = useState<Partial<Guess>>({});
  const [sure, setSure] = useState(false);
  const answer = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (verdict) answer.current?.scrollIntoView({ block: "nearest" });
  }, [verdict]);
  const { guests, victim, things } = known.case;
  const weapons = weaponsOf(known);
  const reasons = reasonsOf(known);
  if (!known.found.includes(things[0].id) || !weapons.length || !reasons.length) {
    return <p>First find something that {victim} could have been killed with, and a reason why. Then come back here.</p>;
  }

  const questions: { part: keyof Guess; ask: string; options: { id: string; text: string }[] }[] = [
    { part: "who", ask: `Who killed ${victim}?`, options: guests.map(({ id, name }) => ({ id, text: name })) },
    { part: "what", ask: "With what?", options: weapons.map(({ id, weapon }) => ({ id, text: weapon! })) },
    { part: "why", ask: "Why?", options: reasons },
  ];
  const { who, what, why } = guess;
  const stars = starsFor(wrong);

  return (
    <div className="grid gap-5">
      {questions.map(({ part, ask, options }) => (
        <fieldset key={part}>
          <legend className="text-lg font-semibold">{ask}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map(({ id, text }) => (
              <label
                key={id}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-line bg-raised px-3 py-1.5 has-checked:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name={part}
                  checked={guess[part] === id}
                  onChange={() => setGuess({ ...guess, [part]: id })}
                  className="size-4 shrink-0 accent-accent"
                />
                {part === "who" && <Portrait guest={getGuest(known.case, id)} className="w-9 shrink-0" />}
                {text}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          disabled={!who || !what || !why}
          onClick={() => who && what && why && onAccuse({ who, what, why })}
          className="button button-primary min-w-36 disabled:pointer-events-none disabled:opacity-50"
        >
          This is my answer
        </button>
        <p className="text-muted">
          Worth {stars} of {MOST_STARS} stars.
        </p>
      </div>
      <p ref={answer} role="status" className="scroll-mb-5 text-lg font-semibold empty:hidden">
        {verdict && judge(verdict)}
      </p>
      <button type="button" onClick={() => (sure ? onStartAgain() : setSure(true))} className="link justify-self-start text-sm">
        {sure ? "Yes, forget all clues and start again" : "Start this chapter again"}
      </button>
    </div>
  );
}
