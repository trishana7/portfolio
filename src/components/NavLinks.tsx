"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { pages } from "@/content/pages";

export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex gap-7">
      {pages.map(({ href, label }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className="relative block py-2 text-muted transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-accent after:transition-transform hover:text-text hover:after:scale-x-100 aria-[current=page]:text-text aria-[current=page]:after:scale-x-100"
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
