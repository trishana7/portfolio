import { education, jobs, training } from "@/content/experience";
import { formatMonth } from "@/lib/format";

export function Experience() {
  return (
    <ol>
      {jobs.map((job) => (
        <li
          key={`${job.company}-${job.start}`}
          className="reveal grid gap-x-12 gap-y-5 border-t border-line py-12 first:border-0 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,6fr)]"
        >
          <p
            aria-hidden="true"
            className="display text-5xl leading-none text-accent-text tabular-nums sm:text-6xl"
          >
            {job.start.slice(0, 4)}
          </p>
          <div>
            <h2 className="text-2xl">{job.company}</h2>
            <p className="mt-2">{job.role}</p>
            <p className="text-muted">{job.location}</p>
            <p className="text-muted">
              <time dateTime={job.start}>{formatMonth(job.start)}</time>
              {" to "}
              {job.end ? (
                <time dateTime={job.end}>{formatMonth(job.end)}</time>
              ) : (
                "now"
              )}
            </p>
          </div>
          <div className="max-w-[64ch]">
            <p className="text-lg">{job.summary}</p>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-muted marker:text-accent">
              {job.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            <p className="mt-4">{job.stack.join(", ")}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Education() {
  return (
    <ul className="grid gap-y-12">
      {education.map(({ degree, school, location, start, end }) => (
        <li
          key={degree}
          className="reveal grid gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,6fr)]"
        >
          <p
            aria-hidden="true"
            className="display text-5xl leading-none text-accent-text tabular-nums sm:text-6xl"
          >
            {end}
          </p>
          <div className="lg:col-span-2">
            <h3 className="max-w-[32ch] text-2xl">{degree}</h3>
            <p className="mt-2">{school}</p>
            {location && <p className="text-muted">{location}</p>}
            <p className="text-muted">
              <time dateTime={start}>{start}</time> to <time dateTime={end}>{end}</time>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Training() {
  return (
    <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {training.map(({ title, provider, date }) => (
        <li key={title} className="reveal">
          <h3 className="text-xl">{title}</h3>
          <p className="mt-2 text-muted">
            {provider}, <time dateTime={date}>{formatMonth(date)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}
