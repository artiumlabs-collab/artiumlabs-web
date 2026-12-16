"use client";

import { useEffect, useState } from "react";

type ArtiumTheme = "obsidian" | "porcelain";

const THEME_STORAGE_KEY = "artium-theme";
const THEME_CHANGE_EVENT = "artium-theme-change";

function readStoredTheme(): ArtiumTheme | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "obsidian" || stored === "porcelain") {
      return stored;
    }
  } catch {
    // Ignorar errores de almacenamiento (modo privado o cuotas bloqueadas)
  }
  return null;
}

function readDocumentTheme(): ArtiumTheme {
  return document.documentElement.dataset.theme === "porcelain"
    ? "porcelain"
    : "obsidian";
}

function resolveAndSyncTheme(): ArtiumTheme {
  const stored = readStoredTheme();
  const domTheme = readDocumentTheme();
  const resolved = stored ?? domTheme;

  if (document.documentElement.dataset.theme !== resolved) {
    document.documentElement.dataset.theme = resolved;
  }

  return resolved;
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ArtiumTheme | null>(null);

  useEffect(() => {
    const syncFromStorageOrDom = () => {
      setTheme(resolveAndSyncTheme());
    };

    const syncFromDom = () => {
      setTheme(readDocumentTheme());
    };

    syncFromStorageOrDom();

    const observer = new MutationObserver(() => {
      // Si React/Next rehidrata <html data-theme="obsidian"> tras una ruta 404,
      // restauramos la preferencia guardada en localStorage cuando exista.
      const stored = readStoredTheme();
      const domTheme = readDocumentTheme();
      if (stored && domTheme !== stored) {
        document.documentElement.dataset.theme = stored;
        setTheme(stored);
      } else {
        setTheme(domTheme);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    window.addEventListener(THEME_CHANGE_EVENT, syncFromDom);
    window.addEventListener("storage", syncFromStorageOrDom);
    window.addEventListener("pageshow", syncFromStorageOrDom);

    return () => {
      observer.disconnect();
      window.removeEventListener(THEME_CHANGE_EVENT, syncFromDom);
      window.removeEventListener("storage", syncFromStorageOrDom);
      window.removeEventListener("pageshow", syncFromStorageOrDom);
    };
  }, []);

  const handleToggle = () => {
    const current = readDocumentTheme();
    const next: ArtiumTheme = current === "porcelain" ? "obsidian" : "porcelain";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignorar errores de almacenamiento (modo privado o cuotas bloqueadas)
    }
    document.documentElement.dataset.theme = next;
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
      aria-label={`Tema: ${label}`}
      aria-pressed={isPorcelain}
      className="lab-instrument-btn group inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full px-2.5 font-mono-tech text-xs tracking-wider text-foreground transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric motion-reduce:transition-none motion-reduce:transform-none sm:px-3.5"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-electric/35 bg-background/90 shadow-inner transition-colors duration-200 group-hover:border-electric motion-reduce:transition-none"
      >
        <span
          className={
            isPorcelain
              ? "h-2.5 w-2.5 rounded-full bg-flame ring-2 ring-flame/30 transition-all duration-200 motion-reduce:transition-none"
              : "h-2.5 w-2.5 rounded-full bg-solar-fill ring-2 ring-flame/30 transition-all duration-200 motion-reduce:transition-none"
          }
        />
      </span>
      <span className="hidden text-foreground/90 transition-colors duration-200 group-hover:text-foreground motion-reduce:transition-none sm:inline">
        {label}
      </span>
    </button>
  );
}
