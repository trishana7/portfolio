import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Admin } from "@/admin/Admin";
import { sectionIds } from "@/admin/fields";
import { isThisComputer, readSections } from "@/admin/files";
import { Login } from "@/admin/Login";
import { mayEdit } from "@/admin/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

type AdminPageProps = { params: Promise<{ section?: string[] }> };

// The name of this file ends in .dev.tsx, so it is only a page during `pnpm dev`. See next.config.ts.
export default async function AdminPage({ params }: AdminPageProps) {
  const { section = [sectionIds[0]] } = await params;
  const id = sectionIds.find((item) => item === section.join("/"));
  if (!id || !(await isThisComputer())) notFound();
  if (!(await mayEdit())) return <Login />;
  return <Admin id={id} saved={await readSections()} />;
}
