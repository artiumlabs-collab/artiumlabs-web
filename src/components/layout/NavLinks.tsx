"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_ITEMS } from "./nav-items";

function isActiveRoute(
  pathname: string,
  href: string,
  activeHash: string,
): boolean {
  if (href.startsWith("/#")) {
    return pathname === "/" && activeHash === href.slice(1);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function scrollToHomeAnchor(href: string) {
  if (!href.startsWith("/#")) return;
  const targetId = href.slice(2);
  const target = document.getElementById(targetId);
  if (target) {
    target.scrollIntoView();
  }
}

export function NavLinks() {
  const pathname = usePathname();
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash);
    };

    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  return (
    <ul className="flex items-center gap-1.5">
      {NAV_ITEMS.map((item) => {
        const active = isActiveRoute(pathname, item.href, activeHash);

        return (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={active ? "location" : undefined}
              onClick={() => {
                if (item.href.startsWith("/#")) {
                  setActiveHash(item.href.slice(1));
                  if (pathname === "/") {
                    scrollToHomeAnchor(item.href);
                  }
                }
              }}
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
