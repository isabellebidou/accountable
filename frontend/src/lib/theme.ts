export type Theme = "light" | "dark" | "system";
export const THEMES: Theme[] = ["light", "dark", "system"];

const STORAGE_KEY = "accountable-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

const deviceIsDark = () => window.matchMedia(DARK_QUERY).matches;

/** The saved choice. Light when nothing, or something unknown, is saved. */
export function savedTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  return THEMES.find((theme) => theme === saved) ?? "light";
}

/** Show the choice on the page and remember it. */
export function applyTheme(theme: Theme): void {
  const dark = theme === "dark" || (theme === "system" && deviceIsDark());
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  localStorage.setItem(STORAGE_KEY, theme);
}

/** Call back when the device switches between light and dark. Returns a way to stop. */
export function followDevice(onChange: () => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
