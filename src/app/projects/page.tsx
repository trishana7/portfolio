import type { Metadata } from "next";

import { PageHeader } from "@/components/PageHeader";
import { ProjectList } from "@/components/ProjectList";
import { projects } from "@/content/projects";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" tone="warm" scene="work">
        <p>Three professional projects and one of my own. Pick one to read more.</p>
      </PageHeader>
      <div className="wrap section">
        <ProjectList projects={projects} />
      </div>
    </>
  );
}
