"use client";

import { useSyncExternalStore } from "react";

export type ThemeChoice = "light" | "dark";

const THEME_EVENT = "ledger-theme";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(THEME_EVENT, onStoreChange);
  return () => window.removeEventListener(THEME_EVENT, onStoreChange);
}

function currentTheme(): ThemeChoice {
  const stored = document.documentElement.dataset.theme;
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light" as ThemeChoice);

  function toggle() {
    const next: ThemeChoice = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return { theme, toggle };
}
