"use client";

import { useEffect, useState } from "react";

type ArtiumTheme = "obsidian" | "porcelain";

const THEME_STORAGE_KEY = "artium-theme";
const THEME_CHANGE_EVENT = "artium-theme-change";

function readDocumentTheme(): ArtiumTheme {
  return document.documentElement.dataset.theme === "porcelain"
    ? "porcelain"
    : "obsidian";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ArtiumTheme | null>(null);

  useEffect(() => {
    const syncTheme = () => setTheme(readDocumentTheme());
    syncTheme();
    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
  }, []);

  const handleToggle = () => {
    const current = theme ?? readDocumentTheme();
    const next: ArtiumTheme = current === "porcelain" ? "obsidian" : "porcelain";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignorar errores de almacenamiento (modo privado o cuotas bloqueadas)
    }
    setTheme(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  const isPorcelain = theme === "porcelain";
  const label =
    theme === null
      ? "Tema"
      : isPorcelain
        ? "Porcelain"
        : "Obsidian";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Alternar tema visual"
      aria-pressed={isPorcelain}
      className="inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-subtle bg-surface px-2.5 font-mono-tech text-xs tracking-wider text-foreground transition-colors hover:border-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none sm:px-3.5"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-foreground/40 bg-background"
      >
        <span
          className={
            isPorcelain
              ? "h-2 w-2 rounded-full bg-flame"
              : "h-2 w-2 rounded-full bg-solar-fill"
          }
        />
      </span>
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
