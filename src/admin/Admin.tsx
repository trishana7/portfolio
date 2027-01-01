"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { logOut, save } from "./actions";
import { check, type Errors, inOrder } from "./check";
import { type Draft, keepSaved, setDraft, useDrafts } from "./drafts";
import { type SectionId, sectionIds, sections } from "./fields";
import type { Saved } from "./files";
import { Input } from "./inputs";

const noErrors: Errors = {};

export function Admin({ id, saved }: { id: SectionId; saved: Record<SectionId, Saved> }) {
  const draftOf = useDrafts(saved);
  const isChanged = (item: SectionId) => {
    const { value, replaced } = draftOf(item);
    return !replaced && JSON.stringify(check(item, value).value) !== JSON.stringify(saved[item].value);
  };

  return (
    <div className="wrap pt-10 pb-20 sm:pt-14">
      <div className="flex items-center justify-between gap-6">
        <h1 className="text-4xl sm:text-5xl">Admin</h1>
        <form action={logOut}>
          <button type="submit" className="button">
            Log out
          </button>
        </form>
      </div>
      <p className="mt-2 text-lg text-muted">
        Change what your site says.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[12rem_minmax(0,46rem)]">
        <nav aria-label="What to change">
          <ul className="flex flex-wrap gap-1 lg:sticky lg:top-24 lg:flex-col">
            {sectionIds.map((item) => (
              <li key={item}>
                <Link
                  href={`/admin/${item}`}
                  aria-current={item === id ? "page" : undefined}
                  className="block rounded-lg px-3 py-2 text-muted hover:text-text aria-[current]:bg-surface aria-[current]:font-semibold aria-[current]:text-text"
                >
                  {sections[item].title}
                  {isChanged(item) && (
                    <span className="text-accent-text">
                      {" •"}
                      <span className="sr-only"> not saved</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Editor key={id} id={id} draft={draftOf(id)} isChanged={isChanged(id)} />
      </div>
    </div>
  );
}

function Editor({ id, draft, isChanged }: { id: SectionId; draft: Draft; isChanged: boolean }) {
  const { title, note, page, field } = sections[id];
  const [tries, setTries] = useState(0);
  const [problem, setProblem] = useState("");
  const [wasSaved, setWasSaved] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  // Nothing is called wrong before you try to save. After that, each message goes as soon as its field is right.
  const errors = tries > 0 ? check(id, draft.value).errors : noErrors;

  useEffect(() => {
    if (tries > 0) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [tries]);

  function submit() {
    const wrong = Object.keys(check(id, draft.value).errors).length;
    if (wrong > 0) {
      setTries(tries + 1);
      setProblem(wrong === 1 ? "One thing is not right yet" : `${wrong} things are not right yet`);
      return;
    }
    startSaving(async () => {
      try {
        const { error, version } = await save(id, draft.version, draft.value);
        if (version) {
          keepSaved(id, draft, inOrder(id, draft.value), version);
          setTries(0);
          setWasSaved(true);
        }
        setProblem(error ?? "");
      } catch {
        setProblem("This could not be saved. Is the site still running?");
      }
    });
  }

  // Letters that you type while it saves are not saved yet.
  const status = isSaving ? "Saving" : problem || (isChanged ? "Not saved yet" : wasSaved ? "Saved" : "");

  return (
    <form
      ref={form}
      noValidate
      aria-label={title}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-3xl">{title}</h2>
        <a href={page} target="_blank" className="link">
          See it on the site
        </a>
        {note && <p className="w-full text-muted">{note}</p>}
      </div>
      <Input
        field={field}
        value={draft.value}
        path=""
        errors={errors}
        onChange={(value) => {
          setProblem("");
          setDraft(id, { value, version: draft.version });
        }}
      />
      <div className="sticky bottom-0 z-10 mt-8 flex flex-wrap items-center gap-3 border-t border-line bg-bg py-4">
        <button
          type="submit"
          aria-disabled={!isChanged || isSaving}
          onClick={(event) => {
            if (!isChanged || isSaving) event.preventDefault();
          }}
          className="button button-primary min-w-28 aria-disabled:cursor-default aria-disabled:opacity-50"
        >
          Save
        </button>
        {isChanged && !isSaving && (
          <button
            type="button"
            className="button"
            onClick={() => {
              setDraft(id, undefined);
              setTries(0);
              setProblem("");
              setWasSaved(false);
            }}
          >
            Undo changes
          </button>
        )}
        <p role="status" className="text-muted">
          {status}
        </p>
      </div>
    </form>
  );
}
