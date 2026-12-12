import { Building2, Kanban, LayoutDashboard, Tag as TagIcon, User } from "lucide-react";
import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: User },
  { to: "/deals", label: "Deals", icon: TagIcon },
  { to: "/pipeline", label: "Pipeline", icon: Kanban },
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
            <NavLink key={to} to={to} end={end} title={label} aria-label={label}>
              <Icon size={22} strokeWidth={1.8} />
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
}
