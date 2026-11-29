"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";

function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActiveRoute(pathname, item.href);

        return (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "inline-flex items-center gap-2 rounded-full border border-electric/45 bg-electric/12 px-4 py-2 text-sm font-medium tracking-wide text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                  : "inline-flex items-center gap-2 rounded-full border border-transparent px-4 py-2 text-sm font-medium tracking-wide text-foreground/75 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              }
            >
              <span
                aria-hidden="true"
                className={
                  active
                    ? "h-1.5 w-1.5 rounded-full bg-electric"
                    : "h-1.5 w-1.5 rounded-full bg-transparent"
                }
              />
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
