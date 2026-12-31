import { useState } from "react";

import type { Guest, Thing, Topic } from "./cases";
import { Panel } from "./Panel";
import { Portrait } from "./Portrait";

type TalkProps = {
  guest: Guest;
  victim: string;
  time: string;
  /** Their last answer, and what it tells you. */
  says?: string;
  means?: string;
  asked: string[];
  shown: string[];
  /** What you can show them. */
  things: Thing[];
  onAsk: (topic: Topic) => void;
  onShow: (thing: string) => void;
  onClose: () => void;
};

export function Talk({ guest, victim, time, says, means, asked, shown, things, onAsk, onShow, onClose }: TalkProps) {
  const [showing, setShowing] = useState(false);
  const questions: { topic: Topic; text: string }[] = [
    { topic: "where", text: `Where were you at ${time}?` },
    { topic: "about", text: `What did you think of ${victim}?` },
  ];
  // A tick shows what you have done already. You can always do it again.
  const done = (
    <span className="ml-1.5">
      <span aria-hidden>✓</span>
      <span className="sr-only">, done</span>
    </span>
  );

  return (
    <Panel label={`Talking to ${guest.name}`} onClose={onClose}>
      <div className="flex items-start gap-4">
        <Portrait guest={guest} className="hidden w-20 shrink-0 sm:block" />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl">
            {guest.name}, <span className="text-lg text-muted">{guest.job}</span>
          </h2>
          <div aria-live="polite">
            <p className="mt-1 text-lg leading-snug">{says ? `“${says}”` : `What do you want to ask ${guest.name}?`}</p>
            {means && <p className="mt-2 border-l-4 border-accent pl-3 font-semibold">{means}.</p>}
          </div>
        </div>
      </div>

      {showing ? (
        <>
          <h3 className="mt-5 text-lg">What do you show {guest.name}?</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {things.map(({ id, title }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    setShowing(false);
                    onShow(id);
                  }}
                  className="button min-h-11 px-3 text-sm"
                >
                  {title}
                  {shown.includes(`${guest.id} ${id}`) && done}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setShowing(false)} className="link mt-4 self-start">
            Back to the questions
          </button>
        </>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          {questions.map(({ topic, text }) => (
            <button key={topic} type="button" onClick={() => onAsk(topic)} className="button min-h-11 px-4 text-sm">
              {text}
              {asked.includes(`${guest.id} ${topic}`) && done}
            </button>
          ))}
          {things.length > 0 && (
            <button type="button" onClick={() => setShowing(true)} className="button min-h-11 px-4 text-sm">
              Show something
            </button>
          )}
          <button type="button" onClick={onClose} className="button button-primary min-h-11 px-4 text-sm">
            Goodbye
          </button>
        </div>
      )}
    </Panel>
  );
}
