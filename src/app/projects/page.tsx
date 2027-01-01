import type { Metadata } from "next";

import { PageHeader } from "@/components/PageHeader";
import { ProjectList } from "@/components/ProjectList";
import { projects } from "@/content/projects";
import { inWords } from "@/lib/format";

export const metadata: Metadata = { title: "Projects" };

/** Such as "Six professional projects and one of my own." */
function countProjects() {
  const work = projects.filter(({ kind }) => kind === "Professional").length;
  const own = projects.length - work;
  const some = (count: number) => (count === 1 ? "project" : "projects");
  const text =
    work === 0
      ? `${inWords(own)} ${some(own)} of my own.`
      : `${inWords(work)} professional ${some(work)}${own > 0 ? ` and ${inWords(own)} of my own` : ""}.`;
  return text[0].toUpperCase() + text.slice(1);
}

export default function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" tone="warm" scene="work">
        <p>{countProjects()} Pick one to read more.</p>
      </PageHeader>
      <div className="wrap section">
        <ProjectList projects={projects} />
      </div>
    </>
  );
}
