import Link from "next/link";

import type { Project } from "@/content/types";
import { projectTone } from "@/lib/tones";

import { ProjectVisual } from "./ProjectVisual";
import { Tilt } from "./Tilt";

type ProjectListProps = { projects: Project[]; headingLevel?: "h2" | "h3" };

export function ProjectList({
  projects,
  headingLevel: Heading = "h2",
}: ProjectListProps) {
  return (
    <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2">
      {projects.map((project, index) => (
        <li key={project.slug} className="reveal">
          <Link href={`/projects/${project.slug}`} className="group block">
            <Tilt>
              <ProjectVisual
                cover={project.cover}
                tone={projectTone(index)}
                className="aspect-[8/5]"
              />
            </Tilt>
            <Heading className="mt-5 text-2xl decoration-2 underline-offset-4 group-hover:underline sm:text-3xl">
              {project.title}
            </Heading>
            <p className="mt-2 max-w-[52ch]">{project.summary}</p>
            <p className="mt-2 text-muted">
              {project.stack.length > 0 ? project.stack.join(", ") : project.kind}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
