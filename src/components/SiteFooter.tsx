import Link from "next/link";

import { pages } from "@/content/pages";
import { profile } from "@/content/profile";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-8">
        <p className="text-muted">
          <span className="font-semibold text-text">{profile.name}</span>,{" "}
          {profile.location}
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="block py-2 text-muted hover:text-text">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
