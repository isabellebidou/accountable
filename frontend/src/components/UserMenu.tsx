import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useEmail } from "../auth/AuthGate";
import { supabase } from "../auth/supabase";
import { initials } from "../lib/initials";
import { applyTheme, followDevice, savedTheme, THEMES } from "../lib/theme";
import type { Theme } from "../lib/theme";

const LABELS: Record<Theme, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

/** The person's initials, with the theme choice and sign out under them. */
export default function UserMenu() {
  const email = useEmail();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(savedTheme);

  useEffect(() => {
    applyTheme(theme);
    return theme === "system"
      ? followDevice(() => applyTheme(theme))
      : undefined;
  }, [theme]);

  useEffect(() => {
    const clickAway = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", clickAway);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", clickAway);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <div className="user-menu" ref={box}>
      <button
        type="button"
        className="avatar"
        aria-label={email}
        title={email}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {initials(email)}
      </button>
      {open && (
        <div className="menu panel" role="menu">
          <p className="muted">{email}</p>
          {THEMES.map((choice) => (
            <button
              key={choice}
              type="button"
              role="menuitemradio"
              aria-checked={theme === choice}
              onClick={() => setTheme(choice)}
            >
              {LABELS[choice]}
              {theme === choice && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
          <hr />
          <button
            type="button"
            role="menuitem"
            onClick={() => supabase.auth.signOut({ scope: "local" })}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
