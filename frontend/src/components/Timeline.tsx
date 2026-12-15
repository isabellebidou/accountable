import { Check, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMarkDone, useSave } from "../api/hooks";
import ActivityForm from "../forms/ActivityForm";
import { formatDate } from "../lib/format";
import type { Activity } from "../types";
import ActivityIcon, { typeLabel } from "./ActivityIcon";
import DeleteFlow from "./DeleteFlow";
import EmptyState from "./EmptyState";
import MarkDoneError from "./MarkDoneError";
import SidePanel from "./SidePanel";

interface Props {
  items: Activity[];
  today: string;
  /** Show the deal name on entries that belong to a deal (used on contact pages). */
  showDeal?: boolean;
}

export default function Timeline({ items, today, showDeal }: Props) {
  const save = useSave("activities");
  const markDone = useMarkDone();
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  if (items.length === 0)
    return <EmptyState>Nothing logged yet. Log the first activity.</EmptyState>;

  return (
    <>
      {markDone.isError && <MarkDoneError />}
      <ul className="timeline">
        {items.map((a) => {
          const label = typeLabel(a.type);
          const system = a.type === "stage_change";
          return (
            <li key={a.id}>
              <ActivityIcon type={a.type} />
              <div className="tl-text">
                <b>{a.description}</b>
                <span className="muted">
                  {label}
                  {showDeal && a.deal_id && (
                    <>
                      {" on "}
                      <Link className="link" to={`/deals/${a.deal_id}`}>
                        {a.deal_name}
                      </Link>
                    </>
                  )}
                </span>
                <span className="muted">Added by {a.created_by}</span>
                {a.follow_up_date && (
                  <span className={a.overdue ? "follow overdue" : "follow"}>
                    {a.done ? (
                      <>
                        <Check size={13} /> Follow-up done
                      </>
                    ) : a.overdue ? (
                      <>Follow-up overdue, {formatDate(a.follow_up_date)}</>
                    ) : (
                      <>Follow-up on {formatDate(a.follow_up_date)}</>
                    )}
                  </span>
                )}
              </div>
              <span className="mono muted tl-date">
                {formatDate(a.occurred_at)}
              </span>
              {!system && (
                <span className="tl-actions">
                  {a.follow_up_date && (
                    <button
                      className="btn small"
                      onClick={() =>
                        markDone.mutate({ id: a.id, done: !a.done })
                      }
                    >
                      {a.done ? "Reopen" : "Mark done"}
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    aria-label="Edit activity"
                    title="Edit"
                    onClick={() => setEditing(a)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-btn danger"
                    aria-label="Delete activity"
                    title="Delete"
                    onClick={() => setDeleting(a)}
                  >
                    <Trash2 size={15} />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {editing && (
        <SidePanel title="Edit activity" onClose={() => setEditing(null)}>
          <ActivityForm
            initial={editing}
            today={today}
            onCancel={() => setEditing(null)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id: editing.id, body });
              setEditing(null);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="activities"
        kind="activity"
        target={
          deleting ? { id: deleting.id, name: deleting.description } : null
        }
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
