import { useState, type FormEvent } from "react";
import type { Contact, Organization, Status } from "../types";
import { STATUSES } from "../types";
import Field from "./Field";

interface Props {
  initial?: Contact;
  organizations: Organization[];
  /** Pre-select an organization when adding from its page. */
  defaultOrganizationId?: number | null;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onCancel: () => void;
}

export default function ContactForm({
  initial,
  organizations,
  defaultOrganizationId,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(initial?.job_title ?? "");
  const [organizationId, setOrganizationId] = useState(
    String(initial?.organization_id ?? defaultOrganizationId ?? ""),
  );
  const [status, setStatus] = useState<Status>(initial?.status ?? "lead");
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
      await onSubmit({
        name,
        email,
        phone,
        job_title: jobTitle,
        status,
        organization_id: organizationId ? Number(organizationId) : null,
      });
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
      <div className="form-row">
        <Field label="Status">
          {(id) => (
            <select
              id={id}
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Organization">
          {(id) => (
            <select
              id={id}
              className="select"
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
            >
              <option value="">No organization</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field label="Job title">
        {(id) => (
          <input
            id={id}
            className="input"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
        )}
      </Field>
      <Field label="Email">
        {(id) => (
          <input
            id={id}
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Field label="Phone">
        {(id) => (
          <input
            id={id}
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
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
