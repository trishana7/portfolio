import type { MetadataRoute } from "next";

import { games } from "@/content/games";
import { pages } from "@/content/pages";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    ...pages.map(({ href }) => href),
    ...games.map(({ slug }) => `/play/${slug}`),
    ...projects.map(({ slug }) => `/projects/${slug}`),
  ].map((path) => ({ url: new URL(path, profile.siteUrl).href }));
}
