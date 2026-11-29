import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4 print:hidden">
      <div className="relative mx-auto max-w-6xl">
        <div className="neo-dock flex items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-5 sm:py-2.5">
          <Link
            href="/"
            className="inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-full px-1.5 text-foreground transition-colors hover:text-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-electric/50 bg-background/80"
            >
              <span className="h-2 w-2 rounded-full bg-flame" />
            </span>
            <span className="flex items-baseline gap-1 truncate leading-none">
              <span className="font-neo-display text-sm font-bold tracking-wider uppercase sm:text-base">
                Artium
              </span>
              <span className="font-serif-museum text-base italic text-foreground/85 sm:text-lg">
                Labs
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navegación principal"
            className="hidden md:block"
          >
            <NavLinks />
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
