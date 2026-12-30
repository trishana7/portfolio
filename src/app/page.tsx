import Link from "next/link";

import { GameList } from "@/components/GameList";
import { Hero } from "@/components/Hero";
import { ProjectList } from "@/components/ProjectList";
import { projects } from "@/content/projects";

export default function HomePage() {
  return (
    <>
      <Hero />

      <section className="wrap section">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 className="section-title">Recent projects</h2>
          <Link href="/projects" className="link">
            All {projects.length} projects
          </Link>
        </div>
        <ProjectList projects={projects.slice(0, 2)} headingLevel="h3" />
      </section>

      <section className="bg-surface">
        <div className="wrap section">
          <h2 className="section-title">Play something</h2>
          <p className="mt-3 mb-10 max-w-[52ch] text-lg text-muted">
            Four small games, built into this site.
          </p>
          <GameList headingLevel="h3" className="sm:grid-cols-2 lg:grid-cols-4" />
        </div>
      </section>
    </>
  );
}
