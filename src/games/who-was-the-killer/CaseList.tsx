import { cases } from "./cases";
import { MOST_STARS } from "./engine";
import { isHalfway, type Progress } from "./progress";

type CaseListProps = {
  /** The one that is being played. */
  chapter: number;
  progress: Progress;
  onPick: (chapter: number) => void;
};

/** All cases, below the game. You can play them in any order, and each keeps its own notebook. */
export function CaseList({ chapter, progress, onPick }: CaseListProps) {
  return (
    <section aria-labelledby="cases" className="mt-8">
      <h2 id="cases" className="text-2xl sm:text-3xl">
        Five cases, one story
      </h2>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cases.map(({ house, victim }, i) => {
          const stars = progress.stars[i] ?? 0;
          const here = i === chapter;
          let state = "Not solved yet";
          if (stars) state = "Solved";
          else if (isHalfway(progress, i)) state = "Halfway";
          return (
            <li key={house}>
              <button
                type="button"
                aria-current={here || undefined}
                onClick={() => !here && onPick(i)}
                className={`flex h-full w-full flex-col items-start rounded-xl border-2 bg-raised p-4 text-left leading-snug outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent ${
                  here ? "border-accent" : "border-line hover:border-accent"
                }`}
              >
                <span className="text-sm text-muted">Case {i + 1}</span>
                <strong className="text-lg first-letter:uppercase">{house}</strong>
                <span>Who killed {victim}?</span>
                <span className="mt-auto pt-2 text-sm font-semibold">
                  {stars > 0 && (
                    <span aria-hidden className="mr-2 tracking-widest text-accent-text">
                      {"★".repeat(stars)}
                      {"☆".repeat(MOST_STARS - stars)}
                    </span>
                  )}
                  {state}
                  {stars > 0 && <span className="sr-only">, {stars} of {MOST_STARS} stars</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
