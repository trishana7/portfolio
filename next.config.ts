import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const extensions = ["tsx", "ts"];

export default function config(phase: string): NextConfig {
  return {
    // Files that end in .dev.tsx are pages on your own computer only. They are never part of the published site.
    pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? ["dev.tsx", ...extensions] : extensions,
    // Otherwise `pnpm dev` prints what forms send, and that includes the password of the admin page.
    logging: { serverFunctions: false },
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };
}
