import type { Metadata } from "next";

import { Education, Experience, Training } from "@/components/Experience";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Experience" };

export default function ExperiencePage() {
  return (
    <>
      <PageHeader title="Experience" tone="bold" scene="years">
        <p>Where I have worked, newest first.</p>
      </PageHeader>
      <div className="wrap section">
        <Experience />
        <h2 className="section-title mt-20 mb-10">Education</h2>
        <Education />
        <h2 className="section-title mt-20 mb-10">Training and certificates</h2>
        <Training />
      </div>
    </>
  );
}
