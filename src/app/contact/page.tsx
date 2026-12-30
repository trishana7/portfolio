import type { Metadata } from "next";

import { CopyEmail } from "@/components/CopyEmail";
import { PageHeader } from "@/components/PageHeader";
import { profile } from "@/content/profile";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <PageHeader title="Contact" tone="bold" scene="post" full>
      <p>{profile.contactNote}</p>
      <a
        href={`mailto:${profile.email}`}
        className="display mt-8 inline-block max-w-full text-[clamp(1.375rem,2.5vw,2.125rem)] leading-tight break-words underline decoration-2 underline-offset-[0.2em] hover:decoration-4"
      >
        {profile.email}
      </a>
      {profile.phone && (
        <p className="mt-3 text-xl">
          <a
            href={`tel:${profile.phone.replaceAll(" ", "")}`}
            className="inline-block py-1 underline underline-offset-4 hover:decoration-2"
          >
            {profile.phone}
          </a>
        </p>
      )}
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-base">
        <CopyEmail email={profile.email} />
        {profile.social.map(({ label, url }) => (
          <a
            key={label}
            href={url}
            className="py-2 font-semibold underline underline-offset-4 hover:decoration-2"
          >
            {label}
          </a>
        ))}
      </div>
    </PageHeader>
  );
}
