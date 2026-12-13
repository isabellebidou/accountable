import { useState, type FormEvent } from "react";
import type { Activity } from "../types";
import Field from "./Field";

type Parent = { contact_id: number } | { deal_id: number };

interface Props {
  initial?: Activity;
  /** Where a new entry goes. An edited entry stays on the record it already belongs to. */
  parent?: Parent;
  /** Pre-filled date for a new entry, as YYYY-MM-DD. */
  today: string;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onCancel: () => void;
}

export default function ActivityForm({
  initial,
  parent,
  today,
  onSubmit,
  onCancel,
}: Props) {
  const [type, setType] = useState(initial?.type ?? "note");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [occurredAt, setOccurredAt] = useState(initial?.occurred_at ?? today);
  const [followUp, setFollowUp] = useState(initial?.follow_up_date ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const found: Record<string, string> = {};
    if (!description.trim()) found.description = "Description is required.";
    if (!occurredAt) found.date = "Date is required.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSubmit({
        type,
        description,
        occurred_at: occurredAt,
        follow_up_date: followUp || null,
        done: Boolean(initial?.done) && followUp === initial?.follow_up_date, // a new date is a new task
        contact_id: null,
        deal_id: null,
        ...(initial
          ? { contact_id: initial.contact_id, deal_id: initial.deal_id }
          : parent),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {error && <p className="form-error">{error}</p>}
      <div className="form-row">
        <Field label="Type">
          {(id) => (
            <select
              id={id}
              className="select"
              value={type}
              onChange={(e) => setType(e.target.value as Activity["type"])}
            >
              <option value="note">Note</option>
              <option value="call">Call</option>
              <option value="email">Email</option>
            </select>
          )}
        </Field>
        <Field label="Date" error={errors.date}>
          {(id) => (
            <input
              id={id}
              className="input"
              type="date"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
            />
          )}
        </Field>
      </div>
      <Field label="Description" error={errors.description}>
        {(id) => (
          <textarea
            id={id}
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            data-initial-focus
          />
        )}
      </Field>
      <Field label="Follow-up date">
        {(id) => (
          <input
            id={id}
            className="input"
            type="date"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
          />
        )}
      </Field>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={busy}>
          Save
        </button>
      </div>
    </form>
  );
}
