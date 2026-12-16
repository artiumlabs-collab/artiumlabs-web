"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";
import { extractHomeAnchorId, isActiveRoute } from "./nav-utils";
import {
  HOME_SECTION_IDS,
  useActiveHomeSection,
} from "./useActiveHomeSection";

export function NavLinks() {
  const pathname = usePathname();
  const activeSection = useActiveHomeSection(HOME_SECTION_IDS, pathname === "/");

  return (
    <ul className="flex items-center gap-1.5">
      {NAV_ITEMS.map((item) => {
        const active = isActiveRoute(item.href, pathname, activeSection);
        const currentValue =
          extractHomeAnchorId(item.href) !== null ? "location" : "page";

        return (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={active ? currentValue : undefined}
              className={
                active
                  ? "nav-pill-active inline-flex items-center gap-2 rounded-full border px-4 py-2 font-serif-museum text-[15px] font-semibold tracking-wide text-foreground transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
                  : "group inline-flex items-center gap-2 rounded-full border border-transparent px-4 py-2 font-serif-museum text-[15px] font-medium tracking-wide text-foreground/80 transition-all duration-200 hover:border-electric/30 hover:bg-foreground/[0.06] hover:text-foreground hover:shadow-[inset_0_1px_0_0_var(--glass-edge)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none"
              }
            >
              <span
                aria-hidden="true"
                className={
                  active
                    ? "h-1.5 w-1.5 rounded-full bg-flame ring-2 ring-electric/40"
                    : "h-1.5 w-1.5 rounded-full bg-flame/0 transition-colors duration-200 group-hover:bg-flame/80 motion-reduce:transition-none"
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
