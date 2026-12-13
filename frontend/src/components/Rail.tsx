import { Building2, LayoutDashboard, Tag as TagIcon, User } from "lucide-react";
import { NavLink } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";

// The mockup's three-column board mark; lucide's Kanban draws thin bars that read as a glitch at this size.
function Board({
  size = 20,
  strokeWidth = 1.8,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="5" height="16" rx="1.5" />
      <rect x="10" y="4" width="5" height="10" rx="1.5" />
      <rect x="17" y="4" width="4" height="13" rx="1.5" />
    </svg>
  );
}

const ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: User },
  { to: "/deals", label: "Deals", icon: TagIcon },
  { to: "/pipeline", label: "Pipeline", icon: Board },
];

export default function Rail() {
  return (
    <aside className="rail">
      <div className="rail-inner">
        <div className="mark" aria-hidden="true">
          A
        </div>
        <nav className="nav" aria-label="Main">
          {ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              aria-label={label}
            >
              <Icon size={22} strokeWidth={1.8} />
            </NavLink>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </aside>
  );
}
