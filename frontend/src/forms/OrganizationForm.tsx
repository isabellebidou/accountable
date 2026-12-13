import { useState, type FormEvent } from "react";
import type { Organization } from "../types";
import Field from "./Field";

interface Props {
  initial?: Organization;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onCancel: () => void;
}

export default function OrganizationForm({
  initial,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [website, setWebsite] = useState(initial?.website ?? "");
  const [industry, setIndustry] = useState(initial?.industry ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [nameError, setNameError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setNameError("Name is required.");
    setNameError("");
    setBusy(true);
    try {
      await onSubmit({ name, website, industry, notes });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {error && <p className="form-error">{error}</p>}
      <Field label="Name" error={nameError}>
        {(id) => (
          <input
            id={id}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-initial-focus
          />
        )}
      </Field>
      <Field label="Website">
        {(id) => (
          <input
            id={id}
            className="input"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        )}
      </Field>
      <Field label="Industry">
        {(id) => (
          <input
            id={id}
            className="input"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          />
        )}
      </Field>
      <Field label="Notes">
        {(id) => (
          <textarea
            id={id}
            className="textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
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
