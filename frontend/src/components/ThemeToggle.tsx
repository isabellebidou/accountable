import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState } from "react";

const STORAGE_KEY = "accountable-theme";

const savedTheme = () =>
  localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";

/** Switches between light and dark mode and remembers the choice. The device setting is never read. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState(savedTheme);
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  const Icon = dark ? Sun : Moon;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  return (
    <button
      type="button"
      className="theme-toggle"
      title={label}
      aria-label={label}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <Icon size={22} strokeWidth={1.8} />
    </button>
  );
}
