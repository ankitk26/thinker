import { useSyncExternalStore } from "react";

/** Theme switching: a `dark` class on <html> flips the CSS palette. A
 *  choice is stored in localStorage; with no stored choice the theme
 *  follows the OS. The init script in void.config.ts applies this before
 *  first paint, so everything here only needs to keep it up to date. */

const STORAGE_KEY = "theme";
const THEME_EVENT = "themechange";

/** Browser-tab chrome color per theme, matching the palettes in
 *  pages/style.css. Kept in sync with void.config.ts. */
const THEME_COLORS = { light: "#fbfbfa", dark: "#0f0f0e" } as const;

export type Theme = keyof typeof THEME_COLORS;

export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the theme still applies.
  }

  apply(theme);
}

/** Flip to the other theme, persist the choice, and return it. */
export function toggleTheme(): Theme {
  const theme: Theme = getTheme() === "dark" ? "light" : "dark";
  setTheme(theme);

  return theme;
}

// One shared storage listener, installed lazily on first subscribe (this
// module also loads on the server, where `window` doesn't exist).
let storageSyncInstalled = false;

function subscribe(onChange: () => void) {
  if (!storageSyncInstalled) {
    storageSyncInstalled = true;
    window.addEventListener("storage", (event) => {
      // Another tab picked a theme: adopt it here too, so tabs follow.
      if (event.key === STORAGE_KEY && (event.newValue === "dark" || event.newValue === "light")) {
        apply(event.newValue);
      }
    });
  }

  window.addEventListener(THEME_EVENT, onChange);

  return () => window.removeEventListener(THEME_EVENT, onChange);
}

/** React hook for the current theme. Server snapshot is "dark" to match
 *  the dark-first default; the early theme script has already set the real
 *  class by the time this hydrates. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => "dark" as const);
}
