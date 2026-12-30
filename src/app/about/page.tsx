import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { Skills } from "@/components/Skills";
import { profile } from "@/content/profile";
import { services } from "@/content/services";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About" tone="soft" scene="me">
        <p>{profile.intro}</p>
      </PageHeader>
      <div className="wrap section">
        <div className="grid gap-x-16 gap-y-6 text-xl leading-relaxed lg:grid-cols-2">
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <h2 className="section-title mt-20">Services</h2>
        <ul className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {services.map(({ title, body }) => (
            <li key={title} className="reveal">
              <h3 className="text-2xl">{title}</h3>
              <p className="mt-2 text-muted">{body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-20 mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 className="section-title">Skills</h2>
          <Link href="/play/moth-light" className="link">
            Catch them all in Moth Light
          </Link>
        </div>
        <Skills />
      </div>
    </>
  );
}
