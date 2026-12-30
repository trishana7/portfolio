import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProjectVisual } from "@/components/ProjectVisual";
import { projects } from "@/content/projects";
import { projectTone, toneField } from "@/lib/tones";

// Every project is built ahead of time; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  return project
    ? { title: project.title, description: project.summary }
    : {};
}

export default async function ProjectPage({
  params,
}: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const index = projects.findIndex((item) => item.slug === slug);
  if (index === -1) notFound();

  const project = projects[index];
  const nextIndex = (index + 1) % projects.length;
  const next = projects[nextIndex];
  const nextField = toneField[projectTone(nextIndex)];

  return (
    <article>
      <header className="wrap pt-10 sm:pt-16">
        <Link href="/projects" className="link text-muted">
          All projects
        </Link>
        <h1 className="mt-8 text-[clamp(2.25rem,12vw,2.75rem)] sm:text-[clamp(2.75rem,8vw,5.5rem)] leading-none">
          {project.title}
        </h1>
        <p className="mt-5 max-w-[42ch] text-xl text-muted sm:text-2xl sm:leading-snug">
          {project.summary}
        </p>
        <ProjectVisual
          cover={project.cover}
          tone={projectTone(index)}
          priority
          className="mt-10 aspect-[8/5] sm:mt-14 sm:aspect-[2/1]"
        />
      </header>

      <div className="wrap grid gap-12 py-14 sm:py-20 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-20">
        <aside aria-label="Project details">
          <dl className="grid gap-6 sm:grid-cols-3 lg:sticky lg:top-24 lg:grid-cols-1">
            <Detail term="Type">{project.kind}</Detail>
            {project.role && <Detail term="Role">{project.role}</Detail>}
            {project.years && <Detail term="Year">{project.years}</Detail>}
            {project.stack.length > 0 && (
              <Detail term="Built with">{project.stack.join(", ")}</Detail>
            )}
            {(project.liveUrl || project.sourceUrl) && (
              <Detail term="Links">
                <span className="flex flex-col items-start gap-1">
                  {project.liveUrl && (
                    <a href={project.liveUrl} className="link">
                      Visit the site
                    </a>
                  )}
                  {project.sourceUrl && (
                    <a href={project.sourceUrl} className="link">
                      Read the source
                    </a>
                  )}
                </span>
              </Detail>
            )}
          </dl>
        </aside>

        <div className="max-w-[66ch] space-y-14">
          <p className="text-xl leading-relaxed">{project.overview}</p>
          {project.sections.map(({ title, body, points }) => (
            <section key={title}>
              <h2 className="text-3xl">{title}</h2>
              {body && <p className="mt-4">{body}</p>}
              {points && (
                <div className="mt-6 space-y-8">
                  {points.map((point) => (
                    <div key={point.title}>
                      <h3 className="text-xl">{point.title}</h3>
                      <p className="mt-2 text-muted">{point.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      <nav
        aria-label="Next project"
        data-theme={nextField.theme}
        className={`field ${nextField.className}`}
      >
        <Link
          href={`/projects/${next.slug}`}
          className="group block"
        >
          <span className="wrap block py-12 sm:py-16">
            <span className="text-muted">Next project</span>
            <span className="display mt-2 block text-4xl leading-tight decoration-2 underline-offset-8 group-hover:underline sm:text-6xl">
              {next.title}
            </span>
            <span className="mt-3 block max-w-[50ch] text-muted">
              {next.summary}
            </span>
          </span>
        </Link>
      </nav>
    </article>
  );
}

function Detail({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{term}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
