"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { seededRandom } from "@/lib/random";

import { saveBest, useBest } from "../best-score";
import { Portrait } from "./Portrait";
import { saveStory, useSavedStory } from "./progress";
import { RoomArt } from "./RoomArt";
import {
  accuse,
  alive,
  ask,
  type Case,
  chapters,
  clueText,
  createCase,
  DAYS,
  isDead,
  known,
  type Look,
  MOST_SAVED,
  ruledOut,
  search,
  sleep,
  type Story,
  suspects,
} from "./story";

// The house behind the first message. It is the same on the server and in the
// browser, so it does not change while the page loads.
const first: Story = { seed: 12, chapter: 0, saved: 0 };
const example = createCase(first, seededRandom(12));

const facts: { look: Look; label: string }[] = [
  { look: "hair", label: "Hair" },
  { look: "coat", label: "Coat" },
  { look: "wears", label: "Wears" },
];

function capital(text: string) {
  return text[0].toUpperCase() + text.slice(1);
}

/** What the player can do now. */
function advice(game: Case) {
  if (suspects(game).length === 1) return "Only one guest is left. Accuse them.";
  const { search, ask } = game.today;
  if (search && ask) return game.day === DAYS ? "Last chance. Accuse someone now." : "Accuse someone, or end the day and lose a guest.";
  if (search) return "Now question a guest.";
  if (ask) return "Now search a room.";
  return "Search one room and question one guest.";
}

export function WhoWasTheKiller() {
  const [story, setStory] = useState<Story>(first);
  const [game, setGame] = useState<Case>(example);
  const [ready, setReady] = useState(true);
  /** Asks again before accusing this guest. */
  const [doubt, setDoubt] = useState<number | null>(null);
  const saved = useSavedStory();
  const best = useBest("who-was-the-killer");
  const button = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const { guests, rooms, killer, day, today, clues, dead, scenes, searched, asked, phase } = game;
  const chapter = chapters[game.chapter];
  const last = game.chapter === chapters.length - 1;
  const message = ready || phase !== "day";
  const left = suspects(game);

  useEffect(() => {
    if (phase !== "day") button.current?.focus({ preventScroll: true });
  }, [phase, day]);

  function begin(next: Story) {
    setStory(next);
    setGame(createCase(next, Math.random));
    setDoubt(null);
    setReady(false);
    title.current?.focus();
  }

  function beginAgain() {
    saveStory(null);
    begin({ seed: Math.floor(Math.random() * 1e9), chapter: 0, saved: 0 });
  }

  function change(next: Case) {
    setGame(next);
    setDoubt(null);
    if (next.phase !== "caught") return;
    const total = story.saved + alive(next).length;
    const after = { ...story, chapter: story.chapter + 1, saved: total };
    setStory(after);
    saveBest("who-was-the-killer", total);
    saveStory(last ? null : after);
  }

  function wakeUp() {
    setGame({ ...game, phase: "day" });
    title.current?.focus();
  }

  const victim = dead.at(-1);
  const news = victim
    ? `${guests[victim.who].name} was found dead in the ${rooms[victim.room]}.`
    : `${chapter.host} was found dead in the ${rooms[scenes[0]]}.`;

  const sorry = game.wrong === null ? "" : `It was not ${guests[game.wrong].name}. `;

  return (
    <div>
      <div className="relative overflow-clip rounded-2xl bg-surface">
        <div inert={message} className="grid gap-8 p-4 sm:p-7 lg:grid-cols-[1.2fr_1fr]">
          <section aria-label="The house">
            <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
              <h2 ref={title} tabIndex={-1} className="scroll-mt-24 text-2xl outline-none sm:text-3xl">
                {chapter.house}
              </h2>
              <p className="text-muted">
                Chapter {game.chapter + 1}, day {day} of {DAYS}
              </p>
            </div>
            <p className="mt-2">{day === 1 ? chapter.start : news}</p>

            <div className="mt-5">
              <svg viewBox="0 0 400 44" className="block w-full" aria-hidden="true">
                <path d="M306 22V2H330V30Z" fill="var(--wood)" />
                <path d="M0 44L46 8H354L400 44Z" fill="var(--paint)" />
                <path d="M12 35H388M25 25H375M37 15H363" stroke="#000" strokeWidth="2" opacity=".14" />
              </svg>
              <ul className="grid grid-cols-3 gap-1.5 bg-wood p-1.5">
                {rooms.map((room, i) => {
                  const looked = searched.includes(i);
                  const scene = scenes.includes(i);
                  return (
                    <li key={room} className="relative">
                      <button
                        type="button"
                        aria-label={[
                          capital(room),
                          scene && "somebody was found here",
                          looked ? "searched" : "search this room",
                        ].filter(Boolean).join(", ")}
                        disabled={looked || today.search}
                        onClick={() => change(search(game, i, Math.random))}
                        className="group relative block w-full overflow-hidden text-left"
                      >
                        <RoomArt room={room} />
                        <span
                          className={`absolute inset-0 bg-night-1 transition-opacity ${
                            looked ? "opacity-0" : "opacity-50 group-enabled:group-hover:opacity-25"
                          }`}
                        />
                        {!looked && !today.search && (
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
                        {scene && (
                          <span className="absolute top-1.5 left-1.5 rounded-md bg-accent px-1.5 py-0.5 text-xs font-semibold text-on-accent sm:text-sm">
                            Found here
                          </span>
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

            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-2xl bg-raised p-4">
              <p className="text-lg font-semibold" role="status">
                {advice(game)}
              </p>
              <button type="button" onClick={() => change(sleep(game, Math.random))} className="button">
                End the day
              </button>
            </div>

            <h3 className="mt-7 text-xl">Your notes</h3>
            <ul className="mt-3 grid gap-3" aria-live="polite">
              {clues.length === 0 && <li className="text-muted">Nothing yet.</li>}
              {clues.map((clue, i) => {
                const { found, means } = clueText(game, clue);
                return (
                  <li key={i} className="border-l-4 border-accent pl-3 leading-snug">
                    <span className="block text-muted">{found}</span>
                    <strong className="font-semibold">{means}</strong>
                  </li>
                );
              }).reverse()}
            </ul>
          </section>

          <section aria-label="The guests">
            <h3 className="text-xl">The killer</h3>
            <dl className="mt-3 grid grid-cols-3 gap-2">
              {facts.map(({ look, label }) => {
                const value = known(game, look);
                return (
                  <div
                    key={look}
                    className={`rounded-xl border-2 px-3 py-2 ${value ? "border-accent bg-raised" : "border-dashed border-line"}`}
                  >
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-semibold">
                      {value ? capital(value) : <span aria-label="not known yet">?</span>}
                    </dd>
                  </div>
                );
              })}
            </dl>

            <h3 className="mt-7 text-xl">
              {left.length === 1 ? "One guest it could be" : `${left.length} guests it could be`}
            </h3>
            <ul className="mt-3 grid gap-2.5">
              {guests.map((guest, who) => {
                const reason = ruledOut(game, who);
                const other = game.partner[who];
                return (
                  <li
                    key={guest.name}
                    className={`rounded-xl p-2.5 ${reason ? "border border-line" : "bg-raised"}`}
                  >
                    <div className="flex items-center gap-3">
                      <Portrait
                        guest={guest}
                        className={`shrink-0 ${reason ? "w-11 opacity-40" : "w-16"} ${isDead(game, who) ? "grayscale" : ""}`}
                      />
                      <div className="min-w-0 flex-1 leading-snug">
                        <p className={reason ? "text-muted" : "font-semibold"}>{guest.name}</p>
                        <p className="text-sm text-muted">
                          {reason ?? `${capital(guest.hair)} hair, ${guest.coat} coat, ${guest.wears}`}
                        </p>
                        {!reason && asked.includes(who) && other === null && (
                          <p className="mt-1 text-sm">“I was alone. Nobody saw me.”</p>
                        )}
                      </div>
                    </div>
                    {!reason && (
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          aria-label={`Question ${guest.name}`}
                          disabled={today.ask || asked.includes(who)}
                          onClick={() => change(ask(game, who))}
                          className="button min-h-11 flex-1 px-3 text-sm disabled:pointer-events-none disabled:opacity-50"
                        >
                          {asked.includes(who) ? "Questioned" : "Question"}
                        </button>
                        <button
                          type="button"
                          aria-label={doubt === who ? `Yes, accuse ${guest.name}` : `Accuse ${guest.name}`}
                          onClick={() => (doubt === who ? change(accuse(game, who, Math.random)) : setDoubt(who))}
                          className={`button min-h-11 flex-1 px-3 text-sm ${doubt === who ? "button-primary" : ""}`}
                        >
                          {doubt === who ? "Are you sure?" : "Accuse"}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {message && (
          <div className="absolute inset-0 bg-night-1/60 p-4 pt-16 sm:pt-24">
            {/* It stays in view, wherever the page was scrolled to. */}
            <div
              data-theme="light"
              className="field sticky top-24 mx-auto w-full max-w-md rounded-2xl bg-bg p-6 sm:p-8"
            >
              {ready && (
                <Message title="The killer is still here">
                  <button
                    type="button"
                    onClick={() => (saved ? begin(saved) : beginAgain())}
                    className="button button-primary min-w-36"
                  >
                    {saved ? `Go on with chapter ${saved.chapter + 1}` : "Open the case"}
                  </button>
                  <a href="#how-to-play" className="link">
                    How to play
                  </a>
                </Message>
              )}
              {!ready && phase === "morning" && victim && (
                <Message
                  title={`Day ${day}`}
                  portrait={<Portrait guest={guests[victim.who]} className="w-20 shrink-0 grayscale" />}
                  text={sorry + news}
                >
                  <button ref={button} type="button" onClick={wakeUp} className="button button-primary min-w-36">
                    Look for clues
                  </button>
                </Message>
              )}
              {!ready && phase === "caught" && (
                <Message
                  title={`It was ${guests[killer].name}!`}
                  portrait={<Portrait guest={guests[killer]} className="w-20 shrink-0" />}
                  text={chapter.end}
                  more={
                    last
                      ? `You saved ${story.saved} of ${MOST_SAVED} people.`
                      : `You saved ${alive(game).length} of ${guests.length - 1} guests.`
                  }
                >
                  <button
                    ref={button}
                    type="button"
                    onClick={() => (last ? beginAgain() : begin(story))}
                    className="button button-primary min-w-36"
                  >
                    {last ? "Play the story again" : `Go to ${chapters[game.chapter + 1].house.replace("The ", "the ")}`}
                  </button>
                </Message>
              )}
              {!ready && phase === "escaped" && (
                <Message
                  title={`${guests[killer].name} got away`}
                  portrait={<Portrait guest={guests[killer]} className="w-20 shrink-0" />}
                  text={`${sorry}The road opened, and the killer was gone.`}
                >
                  <button ref={button} type="button" onClick={() => begin(story)} className="button button-primary min-w-36">
                    Try this chapter again
                  </button>
                </Message>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-lg">
          Most people saved: <strong className="tabular-nums">{best}</strong> of {MOST_SAVED}
        </p>
        {saved && (
          <button type="button" onClick={beginAgain} className="button">
            Start from chapter 1
          </button>
        )}
      </div>
    </div>
  );
}

function Message({
  title,
  portrait,
  text,
  more,
  children,
}: {
  title: string;
  portrait?: ReactNode;
  text?: string;
  more?: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex items-center gap-4">
        {portrait}
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
      </div>
      {text && (
        <p className="mt-4" role="status">
          {text}
        </p>
      )}
      {more && <p className="mt-2 font-semibold">{more}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>
    </>
  );
}
