// The page's colour scheme: what the system asks for, and the page put in a theme.
import type { Theme } from "er-chart-react";

/** Whether the system asks for a dark page. */
export function prefersDark(): boolean {
  return (
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

/** Puts the page in the theme: Tailwind's and HeroUI's `dark` class, and the browser's own controls. */
export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}
