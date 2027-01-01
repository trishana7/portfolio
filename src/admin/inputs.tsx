"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { ProjectVisual } from "@/components/ProjectVisual";
import type { ProjectCover, SketchName } from "@/content/types";
import { projectTone } from "@/lib/tones";

import { saveCv, savePicture } from "./actions";
import { type Errors, place } from "./check";
import { type Field, type Item, type Json, type ListField, sketchNames } from "./fields";
import { preparePdf, preparePicture } from "./uploads";

type InputProps<F = Field> = {
  field: F;
  value: Json | undefined;
  /** Where this field is, such as "2.sections.0.title". */
  path: string;
  errors: Errors;
  onChange: (value: Json) => void;
};

export const box =
  "block w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 aria-invalid:border-accent-text aria-invalid:border-2";

export function Input(props: InputProps) {
  const { field, value, path, errors, onChange } = props;
  switch (field.kind) {
    case "group":
      return <Inputs fields={field.fields} value={value as Item} path={path} errors={errors} onChange={onChange} />;
    case "list":
      return <List {...props} field={field} />;
    case "cover":
      return <Cover {...props} />;
    case "cv":
      return <Cv {...props} />;
    case "yes":
      return (
        <label className="flex items-center gap-3 font-semibold">
          <input
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
            className="size-5 accent-accent"
          />
          {field.label}
        </label>
      );
    default:
      return <Line {...props} />;
  }
}

function Inputs({
  fields,
  value,
  path,
  errors,
  onChange,
  inRow,
}: {
  fields: Field[];
  value: Item;
  path: string;
  errors: Errors;
  onChange: (value: Item) => void;
  inRow?: boolean;
}) {
  return (
    <div className={`grid grid-cols-1 gap-x-4 gap-y-5 ${inRow ? "sm:grid-cols-[2fr_3fr]" : ""}`}>
      {fields.map((field) => (
        <Input
          key={field.key}
          field={field}
          value={value[field.key]}
          path={place(path, field.key)}
          errors={errors}
          onChange={(next) => onChange({ ...value, [field.key]: next })}
        />
      ))}
    </div>
  );
}

/** A label, the field, and what is wrong with it. */
export function Labelled({
  field,
  error,
  children,
}: {
  field: { label: string; hint?: string; optional?: boolean };
  error?: string;
  children: (props: { id: string; "aria-describedby": string; "aria-invalid": boolean }) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {field.label}
      </label>
      {field.optional && <span className="text-muted"> (optional)</span>}
      <div className="mt-1.5">{children({ id, "aria-describedby": `${id}-help`, "aria-invalid": !!error })}</div>
      <p id={`${id}-help`} className="mt-1 text-sm text-muted empty:hidden">
        {error ? <span className="font-semibold text-accent-text">{error}</span> : field.hint}
      </p>
    </div>
  );
}

function Line({ field, value, path, errors, onChange }: InputProps) {
  // Lists of texts are one text while you type. See check.ts.
  const text = Array.isArray(value) ? value.join(field.kind === "lines" ? "\n\n" : ", ") : String(value ?? "");
  const long = field.kind === "lines" || field.kind === "words" || (field.kind === "text" && field.long);
  const format = field.kind === "text" ? field.format : undefined;
  return (
    <Labelled field={field} error={errors[path]}>
      {(props) =>
        field.kind === "choice" ? (
          <select {...props} value={text} onChange={(event) => onChange(event.target.value)} className={box}>
            {field.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ) : long ? (
          <textarea
            {...props}
            value={text}
            onChange={(event) => onChange(event.target.value)}
            className={`${box} field-sizing-content min-h-12 resize-none`}
          />
        ) : (
          <input
            {...props}
            type={format === "month" ? "month" : format === "email" ? "email" : "text"}
            inputMode={format === "year" ? "numeric" : format === "url" ? "url" : undefined}
            autoComplete="off"
            value={text}
            onChange={(event) => onChange(event.target.value)}
            className={`${box} ${format === "month" || format === "year" ? "max-w-56" : ""}`}
          />
        )
      }
    </Labelled>
  );
}

// Items have no name of their own, so each gets a number that stays with it while it moves or changes.
const numbers = new WeakMap<object, number>();
let lastNumber = 0;

function numberOf(item: Item) {
  const number = numbers.get(item) ?? ++lastNumber;
  numbers.set(item, number);
  return number;
}

function blank(fields: Field[]): Item {
  const values = fields.map((field): [string, Json] => {
    switch (field.kind) {
      case "yes":
        return [field.key, false];
      case "choice":
        return [field.key, field.options[0]];
      case "cover":
        return [field.key, { kind: "sketch", name: sketchNames[0] }];
      case "group":
        return [field.key, blank(field.fields)];
      case "list":
        return [field.key, []];
      default:
        return [field.key, ""];
    }
  });
  return Object.fromEntries(values);
}

function List({ field, value, path, errors, onChange }: InputProps<ListField>) {
  const items = (value ?? []) as Item[];
  const [added, setAdded] = useState<number>();
  const [removed, setRemoved] = useState<{ item: Item; at: number }>();
  const nameOf = (item: Item) =>
    field.title.map((key) => item[key]).filter(Boolean).join(", ") || `New ${field.one}`;

  function add() {
    const item = blank(field.fields);
    setAdded(numberOf(item));
    onChange(field.newest ? [item, ...items] : [...items, item]);
  }

  function move(from: number, to: number) {
    onChange(items.with(from, items[to]).with(to, items[from]));
  }

  return (
    <div role={field.label ? "group" : undefined} aria-label={field.label || undefined}>
      {field.label && (
        <p className="mb-2 font-semibold">
          {field.label}
          {field.optional && <span className="font-normal text-muted"> (optional)</span>}
        </p>
      )}
      <ul className="grid grid-cols-1 gap-3">
        {items.map((item, i) => (
          <ListItem
            key={numberOf(item)}
            field={field}
            name={nameOf(item)}
            isNew={numberOf(item) === added}
            hasError={Object.keys(errors).some((key) => key.startsWith(`${place(path, i)}.`))}
            onUp={!field.newest && i > 0 ? () => move(i, i - 1) : undefined}
            onDown={!field.newest && i < items.length - 1 ? () => move(i, i + 1) : undefined}
            canMove={!field.newest && items.length > 1}
            onRemove={() => {
              setRemoved({ item, at: i });
              onChange(items.toSpliced(i, 1));
            }}
          >
            <Inputs
              fields={field.fields}
              value={item}
              path={place(path, i)}
              errors={errors}
              inRow={field.flat && !field.fields.some((part) => part.kind === "text" && part.long)}
              onChange={(next) => {
                numbers.set(next, numberOf(item));
                onChange(items.with(i, next));
              }}
            />
          </ListItem>
        ))}
      </ul>
      {errors[path] && <p className="mt-2 text-sm font-semibold text-accent-text">{errors[path]}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={add} className="button">
          Add a {field.one}
        </button>
        <p role="status" className="text-muted">
          {removed && !items.includes(removed.item) && (
            <>
              {nameOf(removed.item)} is removed.{" "}
              <button
                type="button"
                className="link py-2 font-semibold text-text"
                onClick={() => {
                  onChange(items.toSpliced(removed.at, 0, removed.item));
                  setRemoved(undefined);
                }}
              >
                Put it back
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function ListItem({
  field,
  name,
  isNew,
  hasError,
  canMove,
  onUp,
  onDown,
  onRemove,
  children,
}: {
  field: ListField;
  name: string;
  isNew: boolean;
  hasError: boolean;
  canMove: boolean;
  onUp?: () => void;
  onDown?: () => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(isNew);
  const isOpen = open || hasError;
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isNew) content.current?.querySelector<HTMLElement>("input, textarea")?.focus();
  }, [isNew]);

  const buttons = (
    <>
      {canMove && (
        <>
          <IconButton label={`Move ${name} up`} path="M12 19V5M6 11l6-6 6 6" onClick={onUp} />
          <IconButton label={`Move ${name} down`} path="M12 5v14M6 13l6 6 6-6" onClick={onDown} />
        </>
      )}
      <IconButton label={`Remove ${name}`} path="M6 6l12 12M18 6L6 18" onClick={onRemove} />
    </>
  );

  if (field.flat) {
    return (
      <li className="flex gap-2 rounded-2xl border border-line py-4 pr-2 pl-4">
        <div ref={content} className="min-w-0 flex-1">
          {children}
        </div>
        <div className="flex max-sm:flex-col sm:pt-8">{buttons}</div>
      </li>
    );
  }

  return (
    <li className="rounded-2xl border border-line">
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-3.5 pl-4 text-left font-semibold"
        >
          <Icon path="M9 6l6 6-6 6" className={isOpen ? "rotate-90" : ""} />
          <span className="min-w-0 truncate">{name}</span>
        </button>
        {buttons}
      </div>
      {isOpen && (
        <div ref={content} className="border-t border-line p-4 sm:p-5">
          {children}
        </div>
      )}
    </li>
  );
}

function Icon({ path, className = "" }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-5 shrink-0 ${className}`} aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconButton({ label, path, onClick }: { label: string; path: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      // Not `disabled`, which would take the keyboard focus away at the end of the list.
      aria-disabled={!onClick}
      onClick={onClick}
      className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:text-text aria-disabled:cursor-default aria-disabled:opacity-30"
    >
      <Icon path={path} />
    </button>
  );
}

/** A button that sends one file, and says when it is there. */
function FileButton({
  label,
  accept,
  done,
  send,
}: {
  label: string;
  accept: string;
  done: string;
  send: (file: File) => Promise<string | undefined>;
}) {
  const [status, setStatus] = useState("");
  return (
    <>
      <label className="button cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent-text">
        {label}
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            // Lets you pick the same file again.
            event.target.value = "";
            if (!file) return;
            setStatus("One moment");
            try {
              setStatus((await send(file)) ?? done);
            } catch (error) {
              const tooLarge = error instanceof Error && error.message === "too large";
              setStatus(tooLarge ? "This file is too large. It can be up to 0.9 MB" : "This file could not be used");
            }
          }}
        />
      </label>
      <span role="status" className="text-muted">
        {status}
      </span>
    </>
  );
}

function Cv({ field, value, path, errors, onChange }: InputProps) {
  return (
    <div>
      <p className="font-semibold">{field.label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <FileButton
          label="Choose a new PDF"
          accept="application/pdf"
          done="Your new CV is in place"
          send={async (file) => {
            const { src, error } = await saveCv(preparePdf(file));
            if (src && src !== value) onChange(src);
            return error;
          }}
        />
        {value && (
          <a href={String(value)} target="_blank" className="link">
            Open the CV
          </a>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">{errors[path] ?? "It replaces the old one right away"}</p>
    </div>
  );
}

function Cover({ field, value, path, errors, onChange }: InputProps) {
  const cover = value as ProjectCover;
  const isPicture = cover.kind === "image";
  return (
    <div role="group" aria-label={field.label}>
      <p className="font-semibold">{field.label}</p>
      <div className="mt-2 grid grid-cols-1 items-start gap-5 sm:grid-cols-[16rem_minmax(0,1fr)]">
        <ProjectVisual cover={cover} tone={projectTone(Number.parseInt(path))} className="aspect-[8/5]" />
        <div className="grid gap-4">
          {isPicture ? (
            <Line
              field={{ key: "alt", label: "What is in the picture", kind: "text" }}
              value={cover.alt}
              path={place(path, "alt")}
              errors={errors}
              onChange={(alt) => onChange({ ...cover, alt })}
            />
          ) : (
            <Labelled field={{ label: "Drawing" }} error={errors[path]}>
              {(props) => (
                <select
                  {...props}
                  value={cover.name}
                  onChange={(event) => onChange({ kind: "sketch", name: event.target.value as SketchName })}
                  className={`${box} capitalize`}
                >
                  {sketchNames.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              )}
            </Labelled>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <FileButton
              label={isPicture ? "Choose another picture" : "Use your own picture"}
              accept="image/*"
              done=""
              send={async (file) => {
                const { src, error } = await savePicture(await preparePicture(file));
                if (src) onChange({ kind: "image", src, alt: isPicture ? cover.alt : "" });
                return error;
              }}
            />
            {isPicture && (
              <button
                type="button"
                className="link py-2"
                onClick={() => onChange({ kind: "sketch", name: sketchNames[0] })}
              >
                Use a drawing
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
