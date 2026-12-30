import { Fragment } from "react";

import { type Control, type GameSlug, getGame } from "@/content/games";

function List({ items, className }: { items: Control[]; className: string }) {
  return (
    <dl className={`grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 ${className}`}>
      {items.map((item) => (
        <Fragment key={item.for}>
          <dt className="flex gap-1">
            {item.use.map((name) => (
              <kbd
                key={name}
                className="inline-grid h-8 min-w-8 place-items-center rounded-lg border border-b-3 border-line bg-raised px-2 font-sans text-sm font-semibold whitespace-nowrap"
              >
                {name}
              </kbd>
            ))}
          </dt>
          <dd>{item.for}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** Everything there is to know about a game, for under it. */
export function Guide({ slug }: { slug: GameSlug }) {
  const { goal, controls, touch = controls, things, rules } = getGame(slug);
  return (
    <section id="how-to-play" className="mt-14 scroll-mt-20 border-t border-line pt-8">
      <h2 className="text-3xl">How to play</h2>
      <p className="mt-2 text-lg">{goal}</p>
      <div className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
        <div>
          <h3 className="mb-4 text-xl">Controls</h3>
          {/* Phones and tablets get the version for fingers. */}
          <List items={controls} className="grid pointer-coarse:hidden" />
          <List items={touch} className="hidden pointer-coarse:grid" />
        </div>
        <div>
          <h3 className="mb-4 text-xl">{things.title}</h3>
          <dl className="grid gap-3">
            {things.items.map(({ name, text }) => (
              <div key={name}>
                <dt className="font-semibold">{name}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <h3 className="mt-10 text-xl">Good to know</h3>
      <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {rules.map(({ name, text }) => (
          <div key={name}>
            <dt className="font-semibold">{name}</dt>
            <dd className="text-muted">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-muted">Your best result is saved in this browser only.</p>
    </section>
  );
}
