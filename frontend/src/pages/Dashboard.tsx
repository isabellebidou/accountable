import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useDashboard, useMarkDone } from "../api/hooks";
import ActivityIcon from "../components/ActivityIcon";
import Badge from "../components/Badge";
import LoadError from "../components/LoadError";
import MarkDoneError from "../components/MarkDoneError";
import Money from "../components/Money";
import DealsBar from "../charts/DealsBar";
import Funnel from "../charts/Funnel";
import PipelineDonut from "../charts/PipelineDonut";
import RevenueLine from "../charts/RevenueLine";
import {
  daysBetween,
  formatLongDate,
  formatMoney,
  formatShortDate,
  plural,
} from "../lib/format";
import type { FeedItem } from "../types";

function Tile({
  title,
  figure,
  note,
  color,
  light,
}: {
  title: string;
  figure: string;
  note: string;
  color: string;
  light?: boolean;
}) {
  return (
    <section
      className="tile"
      style={{
        background: color,
        color: light ? "var(--on-strong)" : "var(--on-accent)",
      }}
    >
      <b>{title}</b>
      <span className="tile-figure mono">{figure}</span>
      <span>{note}</span>
    </section>
  );
}

function Panel({
  title,
  sub,
  children,
  className,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className ?? ""}`}>
      <h2>{title}</h2>
      {sub && <p className="sub">{sub}</p>}
      {children}
    </section>
  );
}

const recordLink = (r: FeedItem["record"]) =>
  r.kind === "deal" ? `/deals/${r.id}` : `/contacts/${r.id}`;

function dueLabel(item: FeedItem, today: string): string {
  const days = daysBetween(item.follow_up_date!, today);
  if (item.overdue) return `${plural(days, "day")} overdue`;
  return days === 0 ? "Today" : formatShortDate(item.follow_up_date);
}

export default function Dashboard() {
  const { data, error } = useDashboard();
  const markDone = useMarkDone();
  if (!data) return error ? <LoadError what="the dashboard" /> : null;
  const today = data.today;

  return (
    <div className="stack">
      <header className="page-header hello">
        <div>
          <h1>Here is how sales are going.</h1>
          <p className="sub">{formatLongDate(today)}</p>
        </div>
      </header>

      <div className="tiles">
        <Tile
          title="Revenue won"
          figure={formatMoney(data.revenue_won)}
          note="Last 6 months"
          color="var(--green)"
        />
        <Tile
          title="Open pipeline"
          figure={formatMoney(data.open_pipeline)}
          note={plural(data.open_deals, "open deal")}
          color="var(--marigold)"
        />
        <Tile
          title="Expected revenue"
          figure={formatMoney(data.expected_revenue)}
          note="Value times probability"
          color="var(--coral)"
        />
        <Tile
          title="Deals won"
          figure={String(data.deals_won)}
          note="Last 6 months"
          color="var(--cerulean-tile)"
          light
        />
      </div>

      <div className="dash-row wide-left">
        <Panel title="Revenue won by month" sub="Last 6 months, by close date">
          <RevenueLine months={data.months} />
        </Panel>
        <Panel title="Open pipeline" sub="By stage">
          <PipelineDonut stages={data.by_stage} total={data.open_pipeline} />
        </Panel>
      </div>

      <div className="dash-row thirds">
        <Panel title="Deals won by month" sub="Last 6 months">
          <DealsBar months={data.months} />
        </Panel>
        <Panel title="Sales funnel" sub="Value at or past each stage">
          <Funnel items={data.funnel} />
          <p className="note">
            Value of deals at or past each stage, in USD. Lost deals are left
            out.
          </p>
        </Panel>
        <Panel title="Follow-ups" sub="Overdue first" className="scroll-panel">
          {markDone.isError && <MarkDoneError />}
          {data.follow_ups.length === 0 ? (
            <p className="empty">No follow-ups waiting.</p>
          ) : (
            <ul className="feed">
              {data.follow_ups.map((f) => (
                <li key={f.id}>
                  <button
                    className="done-btn"
                    aria-label="Mark done"
                    title="Mark done"
                    onClick={() => markDone.mutate({ id: f.id, done: true })}
                  >
                    <Check size={14} />
                  </button>
                  <div className="feed-text">
                    <b>{f.description}</b>
                    <Link className="link" to={recordLink(f.record)}>
                      {f.record.name}
                    </Link>
                  </div>
                  <span
                    className={
                      f.overdue ? "mono feed-date late" : "mono feed-date"
                    }
                  >
                    {dueLabel(f, today)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="dash-row wide-left">
        <Panel
          title="Recent activity"
          sub="Latest across all deals and contacts"
        >
          {data.recent_activity.length === 0 ? (
            <p className="empty">Nothing logged yet.</p>
          ) : (
            <ul className="feed">
              {data.recent_activity.map((a) => (
                <li key={a.id}>
                  <ActivityIcon type={a.type} />
                  <div className="feed-text">
                    <b>{a.description}</b>
                    <Link className="link" to={recordLink(a.record)}>
                      {a.record.name}
                    </Link>
                  </div>
                  <span className="mono feed-date">
                    {a.occurred_at === today
                      ? "Today"
                      : formatShortDate(a.occurred_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {data.needs_contact.length > 0 && (
          <Panel
            title="Needs contact"
            sub="Assign a main contact"
            className="needs-contact"
          >
            <ul className="feed">
              {data.needs_contact.map((d) => (
                <li key={d.id}>
                  <div className="feed-text">
                    <Link className="link" to={`/deals/${d.id}`}>
                      <b>{d.name}</b>
                    </Link>
                    <span className="muted">
                      {d.organization_name ?? "No organization"}{" "}
                      <Badge value={d.stage} />
                    </span>
                  </div>
                  <Money value={d.value} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}
