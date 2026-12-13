import { useEffect, useState } from "react";
import { plural } from "../lib/format";
import type { Impact } from "../types";
import Overlay from "./Overlay";

export type Kind = "organization" | "contact" | "deal" | "activity";

/** The sentences that say what a delete does to linked records. */
export function consequences(kind: Kind, impact: Impact | undefined): string[] {
  const n = (key: string) => Number(impact?.[key] ?? 0);
  if (kind === "organization") {
    const parts = [
      n("contacts") > 0 && plural(n("contacts"), "contact"),
      n("deals") > 0 && plural(n("deals"), "deal"),
    ].filter(Boolean);
    if (parts.length === 0) return ["No contacts or deals are linked to it."];
    return [
      `${parts.join(" and ")} will be kept but no longer belong to an organization.`,
    ];
  }
  if (kind === "contact") {
    const out: string[] = [];
    if (n("activities") > 0)
      out.push(
        `${plural(n("activities"), "activity", "activities")} will be deleted with it.`,
      );
    if (n("deals") > 0)
      out.push(
        `${plural(n("deals"), "deal")} will be kept with no main contact, and flagged "Needs contact" until a new one is assigned.`,
      );
    return out.length ? out : ["Nothing else is linked to it."];
  }
  if (kind === "deal") {
    return n("activities") > 0
      ? [
          `${plural(n("activities"), "activity", "activities")} will be deleted with it.`,
        ]
      : ["Nothing else is linked to it."];
  }
  return ["This entry will be deleted."];
}

interface Props {
  kind: Kind;
  name: string;
  impact: Impact | undefined;
  onConfirm: () => Promise<unknown>;
  onCancel: () => void;
}

export default function ConfirmDelete({
  kind,
  name,
  impact,
  onConfirm,
  onCancel,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete.");
      setBusy(false);
    }
  }

  return (
    <>
      <Overlay onClose={onCancel} />
      <section
        className="dialog"
        role="alertdialog"
        aria-label={`Delete ${kind}`}
      >
        <h2>Delete {kind === "activity" ? "this entry" : `"${name}"`}?</h2>
        {impact ? (
          consequences(kind, impact).map((t) => <p key={t}>{t}</p>)
        ) : (
          <p>Checking what is linked...</p>
        )}
        {error && <p className="form-error">{error}</p>}
        <div className="form-actions">
          <button className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="btn danger"
            onClick={confirm}
            disabled={busy || !impact}
          >
            Delete
          </button>
        </div>
      </section>
    </>
  );
}
