import type { MetadataRoute } from "next";

import { profile } from "@/content/profile";

// Indexing is controlled by the robots meta tag in layout.tsx. Crawling stays
// allowed so that search engines can read that tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", profile.siteUrl).href,
  };
}
