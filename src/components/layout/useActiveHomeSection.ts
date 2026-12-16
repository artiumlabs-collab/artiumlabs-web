"use client";

import { useEffect, useState } from "react";

export const HOME_SECTION_IDS = [
  "pilar-arte",
  "pilar-empresas",
  "pilar-productos",
  "pilar-academy",
] as const;

const OBSERVER_OPTIONS: IntersectionObserverInit = {
  rootMargin: "-35% 0px -45% 0px",
  threshold: [0, 0.25, 0.5, 0.75, 1],
};

export function useActiveHomeSection(
  ids: readonly string[],
  enabled: boolean,
): string {
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    if (!enabled || ids.length === 0) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const targets = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (targets.length === 0) {
      return;
    }

    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio > 0) {
          ratios.set(entry.target.id, entry.intersectionRatio);
        } else {
          ratios.delete(entry.target.id);
        }
      }

      let bestId = "";
      let bestRatio = 0;

      for (const id of ids) {
        const ratio = ratios.get(id) ?? 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      }

      setActiveSection(bestId);
    }, OBSERVER_OPTIONS);

    for (const target of targets) {
      observer.observe(target);
    }

    return () => {
      observer.disconnect();
      ratios.clear();
    };
  }, [ids, enabled]);

  return enabled ? activeSection : "";
}
