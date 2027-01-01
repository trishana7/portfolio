"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CanvasGame, type Input, type Rules } from "../CanvasGame";
import { steer } from "../steer";
import { type Case, cases } from "./cases";
import { CaseList } from "./CaseList";
import { type Colors, getColors } from "./colors";
import { drawGame, houseReady, loadHouse } from "./draw";
import {
  accuse,
  ask,
  close,
  type Controls,
  createGame,
  type Game,
  type GameEvent,
  getGuest,
  getThing,
  hint,
  MOST_STARS,
  nextOf,
  type Open,
  openBook,
  openTarget,
  progressOf,
  score,
  show,
  startAgain,
  step,
  type Target,
  turnPage,
  type Verdict,
  WORLD_HEIGHT,
} from "./engine";
import { Notebook } from "./Notebook";
import { Panel } from "./Panel";
import { Portrait } from "./Portrait";
import { isHalfway, loadProgress, saveProgress, useProgress } from "./progress";
import { Talk } from "./Talk";

function readControls(game: Game, input: Input, dt: number): Controls {
  const { pressed, clicks, touch } = input;
  return {
    ...steer(input, game.width, dt),
    use: pressed.has("e") || pressed.has("E") || (!touch && clicks > 0),
    book: pressed.has("n") || pressed.has("N"),
    touch,
  };
}

const rules: Rules<Game, GameEvent, Colors> = {
  worldHeight: WORLD_HEIGHT,
  minWidth: 460,
  keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "A", "d", "D", "w", "W", "s", "S", "e", "E", "n", "N"],
  grabsMouse: (game) => !game.open && houseReady(game),
  create: (width, height) => createGame(width, height, loadProgress()),
  // Nobody moves until the house is there.
  step: (game, dt, input) => (houseReady(game) ? step(game, dt, readControls(game, input, dt)) : []),
  score,
  notes: {
    find: [523, 659],
    locked: [220, 208],
    talk: [392],
    clash: [440, 622, 587],
    wrong: [262, 233],
    right: [523, 659, 784, 1047],
  },
  getScenery: getColors,
  load: loadHouse,
  draw: drawGame,
};

/** What the panels need to know. The game itself changes all the time. */
type View = {
  case: Case;
  chapter: number;
  near?: Target;
  open?: Open;
  found: string[];
  asked: string[];
  shown: string[];
  wrong: number;
  verdict?: Verdict;
  stars: number[];
  over: boolean;
  touch: boolean;
};

function viewOf(game: Game): View {
  const { case: story, chapter, near, open, found, asked, shown, wrong, verdict, stars, over, touch } = game;
  return {
    case: story,
    chapter,
    near,
    open,
    found: [...found],
    asked: [...asked],
    shown: [...shown],
    wrong,
    verdict,
    stars,
    over,
    touch,
  };
}

const key = "inline-grid h-7 min-w-7 place-items-center rounded-md bg-white/90 px-1.5 text-sm font-semibold text-[#2b1a22] pointer-coarse:hidden";
const pill =
  "pointer-events-auto inline-flex min-h-12 items-center gap-2.5 rounded-full bg-night-1/80 px-5 font-semibold text-white outline-offset-2 hover:bg-night-1 focus-visible:outline-2 focus-visible:outline-white";

export function WhoWasTheKiller() {
  const game = useRef<Game | null>(null);
  const [view, setView] = useState<View | null>(null);
  const progress = useProgress();
  /** Another case is another game, which starts with its own pop-up. */
  const [round, setRound] = useState(0);

  const onChange = useCallback((next: Game) => {
    game.current = next;
    setView(viewOf(next));
    saveProgress(progressOf(next));
  }, []);

  // It loads while the visitor reads the rules.
  useEffect(() => {
    void loadHouse();
  }, []);

  /** For buttons: changes the game, and the next step shows it. */
  function act(change: (game: Game) => void) {
    if (game.current) change(game.current);
  }
  const closePanel = useCallback(() => {
    if (game.current) close(game.current);
  }, []);

  function pick(chapter: number) {
    saveProgress({ ...loadProgress(), chapter });
    game.current = null;
    setView(null);
    setRound(round + 1);
  }

  const chapter = view?.chapter ?? (progress.chapter < cases.length ? progress.chapter : 0);
  const story = cases[chapter];
  const { near, open } = view ?? {};
  const stars = view?.stars ?? [];
  const next = cases[nextOf(chapter, stars)];
  const closed = cases.every((_, i) => stars[i]);

  let content;
  if (view && open?.kind === "thing") {
    const { title, text, means } = getThing(story, open.id);
    content = (
      <Panel key={open.id} label={title} closeKey="e" onClose={closePanel}>
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <p className="mt-1 text-lg leading-snug">{text}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="border-l-4 border-accent pl-3 font-semibold">{means}</p>
          <button type="button" onClick={closePanel} className="button button-primary min-h-11 min-w-32">
            Go on
          </button>
        </div>
      </Panel>
    );
  } else if (view && open?.kind === "locked") {
    const { lock } = getThing(story, open.id);
    content = lock && (
      <Panel key={`${open.id} locked`} label={lock.title} closeKey="e" onClose={closePanel}>
        <h2 className="text-2xl sm:text-3xl">{lock.title}</h2>
        <p className="mt-1 text-lg leading-snug">{lock.text}</p>
        <button type="button" onClick={closePanel} className="button button-primary mt-4 min-h-11 min-w-32 self-end">
          Go on
        </button>
      </Panel>
    );
  } else if (view && open?.kind === "talk") {
    content = (
      <Talk
        key={open.id}
        guest={getGuest(story, open.id)}
        victim={story.victim}
        time={story.time}
        says={open.says}
        means={open.means}
        asked={view.asked}
        shown={view.shown}
        things={view.found.map((id) => getThing(story, id))}
        onAsk={(topic) => act((now) => ask(now, open.id, topic))}
        onShow={(thing) => act((now) => show(now, open.id, thing))}
        onClose={closePanel}
      />
    );
  } else if (view && open?.kind === "book") {
    content = (
      <Notebook
        known={view}
        hint={hint(view)}
        wrong={view.wrong}
        verdict={view.verdict}
        onAccuse={(guess) => act((now) => accuse(now, guess))}
        onStartAgain={() => act(startAgain)}
        onClose={closePanel}
      />
    );
  } else if (view && open?.kind === "truth") {
    const killer = getGuest(story, story.answer.who);
    const last = open.page === story.truth.length - 1;
    content = (
      <Panel label="The truth">
        <div className="flex items-start gap-4">
          <Portrait guest={killer} className="hidden w-24 shrink-0 sm:block" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl sm:text-3xl">It was {killer.name}</h2>
            <p className="mt-1 text-lg leading-snug" aria-live="polite">
              {story.truth[open.page]}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => act(turnPage)} className="button button-primary mt-5 min-w-32 self-end">
          {last ? "Close the case" : "Go on"}
        </button>
      </Panel>
    );
  }

  let use = "";
  if (near) use = near.kind === "thing" ? getThing(story, near.id).look : `Talk to ${getGuest(story, near.id).name}`;

  return (
    <>
      <CanvasGame
        key={round}
        slug="who-was-the-killer"
        label={`Who Was the Killer: you walk through ${story.house} in 3D, search its rooms and talk to the guests`}
        rules={rules}
        onChange={onChange}
        ready={{ title: `Case ${chapter + 1}: ${story.house}`, button: isHalfway(progress, chapter) ? "Go back inside" : "Go inside" }}
        resume="Back to the house"
        over={{
          title: closed ? "All five cases closed" : "Case closed",
          body: `This case gave you ${stars[chapter] ?? 0} of ${MOST_STARS}.`,
          button: `Go to ${next.house}`,
        }}
        unit={(stars) => (stars === 1 ? "star" : "stars")}
        bestLabel="Most stars"
        heading={
          view && !open && !view.over ? (
            <div className="max-w-[62%] rounded-xl bg-night-1/65 px-4 py-2.5 text-white">
              <p className="display text-xl leading-tight sm:text-2xl">Who killed {story.victim}, with what, and why?</p>
              <p className="mt-1 font-semibold sm:text-lg" role="status">
                {hint(view)}
              </p>
            </div>
          ) : (
            <span />
          )
        }
        status={
          view && !open && !view.over && (
            <button type="button" onClick={() => act(openBook)} className={pill}>
              <kbd className={`${key} font-sans`}>N</kbd>
              Notebook
            </button>
          )
        }
        prompt={
          use && (
            <button type="button" onClick={() => act((now) => openTarget(now))} className={`${pill} min-h-14 px-6 text-lg`}>
              <kbd className={`${key} font-sans`}>E</kbd>
              {use}
            </button>
          )
        }
        panel={content ? { content, close: closePanel } : undefined}
      />
      <CaseList chapter={chapter} progress={progress} onPick={pick} />
    </>
  );
}
