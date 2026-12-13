import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import EmptyState from "./EmptyState";

export interface LinkedItem {
  key: number;
  to: string;
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
}

interface Props {
  title: string;
  items: LinkedItem[];
  empty: string;
  action?: ReactNode;
}

/** A panel listing records that link to the one being viewed. */
export default function LinkedList({ title, items, empty, action }: Props) {
  return (
    <section className="panel">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <h2 style={{ margin: 0 }}>{title}</h2>
        {action}
      </div>
      {items.length === 0 ? (
        <EmptyState>{empty}</EmptyState>
      ) : (
        <ul className="linked">
          {items.map((i) => (
            <li key={i.key}>
              <Link to={i.to} className="linked-main">
                <b>{i.title}</b>
                {i.subtitle && <span className="muted">{i.subtitle}</span>}
              </Link>
              {i.right}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
