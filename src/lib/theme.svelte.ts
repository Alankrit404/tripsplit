/**
 * Material 3 theme switcher.
 *
 * Each theme is a seed colour; the CSS derives the full token palette from it
 * with `color-mix`, so adding a scheme does not mean duplicating dozens of
 * colours. The choice is written to <html data-theme data-mode> by the inline
 * script in app.html before first paint, which avoids a flash of the wrong
 * theme, and persisted to localStorage with a safe fallback when storage is
 * blocked.
 */
export const themes = [
  { id: "atlas", label: "Atlas Teal", seed: "#006A6A" },
  { id: "cobalt", label: "Cobalt Transit", seed: "#355CA8" },
  { id: "terracotta", label: "Terracotta Horizon", seed: "#904A3B" },
  { id: "pine", label: "Pine & Moss", seed: "#386A20" },
] as const;

export type ThemeId = (typeof themes)[number]["id"];

function isThemeId(value: string | undefined): value is ThemeId {
  return themes.some((item) => item.id === value);
}

function current(): { theme: ThemeId; mode: "light" | "dark" } {
  if (typeof document === "undefined") return { theme: "pine", mode: "light" };
  const root = document.documentElement;
  return {
    theme: isThemeId(root.dataset.theme) ? root.dataset.theme : "pine",
    mode: root.dataset.mode === "dark" ? "dark" : "light",
  };
}

// Shared by the dashboard switcher and the account menu so both stay in sync.
export const themeState = $state(current());

function apply() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = themeState.theme;
  root.dataset.mode = themeState.mode;
  try {
    localStorage.setItem("tripsplit-theme", themeState.theme);
    localStorage.setItem("tripsplit-mode", themeState.mode);
  } catch {
    // Storage can be unavailable in private browsing; theme still applies.
  }
  const surface = getComputedStyle(document.body).backgroundColor;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", surface || "#f4fbf9");
}

// Re-applies the current choice without changing it (used on mount).
export function applyTheme() {
  apply();
}

export function chooseTheme(id: string) {
  if (!isThemeId(id) || themeState.theme === id) return;
  themeState.theme = id;
  apply();
}

export function toggleMode() {
  themeState.mode = themeState.mode === "light" ? "dark" : "light";
  apply();
}