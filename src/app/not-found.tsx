import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="wrap section">
      <h1 className="section-title">This page does not exist</h1>
      <p className="mt-5 max-w-[55ch] text-lg text-muted">
        The address may be mistyped, or the project may have been removed.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="button button-primary">
          Go to the home page
        </Link>
        <Link href="/projects" className="button">
          See the projects
        </Link>
      </div>
    </div>
  );
}
