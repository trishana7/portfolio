import Link from "next/link";

import { profile } from "@/content/profile";

import { MobileMenu } from "./MobileMenu";
import { Moth } from "./Moth";
import { NavLinks } from "./NavLinks";
import { ThemePicker } from "./ThemePicker";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-bg">
      <div className="wrap flex h-16 items-center justify-between gap-2 sm:gap-6">
        <Link href="/" className="display flex items-center gap-2 text-lg whitespace-nowrap sm:gap-2.5 sm:text-xl">
          <Moth className="h-9 rotate-12 max-[22rem]:hidden" />
          {profile.name}
        </Link>
        <div className="flex items-center md:gap-3 lg:gap-5">
          <nav aria-label="Main" className="hidden md:block">
            <NavLinks />
          </nav>
          <ThemePicker />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
