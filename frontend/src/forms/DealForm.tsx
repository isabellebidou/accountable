import { useState, type FormEvent } from "react";
import type { Contact, Deal, Organization, Stage } from "../types";
import { STAGES } from "../types";
import Field from "./Field";

interface Props {
  initial?: Deal;
  organizations: Organization[];
  contacts: Contact[];
  /** Adding from a pipeline column: the stage is set and cannot be changed here. */
  fixedStage?: Stage;
  defaultOrganizationId?: number | null;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onCancel: () => void;
}

/** One message per invalid field. */
function validate(fields: {
  name: string;
  organizationId: string;
  value: string;
  probability: string;
}) {
  const { name, organizationId, value, probability } = fields;
  const found: Record<string, string> = {};
  if (!name.trim()) found.name = "Name is required.";
  if (!organizationId) found.organization = "Choose an organization.";
  if (value.trim() === "") found.value = "Value is required.";
  else if (!(Number(value) >= 0)) found.value = "Value must be zero or more.";
  if (
    probability !== "" &&
    !(Number(probability) >= 0 && Number(probability) <= 100)
  )
    found.probability = "Probability must be between 0 and 100.";
  return found;
}

/** What the form shows when it opens: the deal being edited, or a blank one. */
function startingFields(
  initial?: Deal,
  defaultOrganizationId?: number | null,
  fixedStage?: Stage,
) {
  return {
    name: initial?.name ?? "",
    organizationId: String(
      initial?.organization_id ?? defaultOrganizationId ?? "",
    ),
    contactId: String(initial?.contact_id ?? ""),
    stage: initial?.stage ?? fixedStage ?? "New",
    value: initial ? String(initial.value) : "",
    probability: initial ? String(initial.probability) : "",
    closeDate: initial?.close_date ?? "",
  };
}

export default function DealForm({
  initial,
  organizations,
  contacts,
  fixedStage,
  defaultOrganizationId,
  onSubmit,
  onCancel,
}: Props) {
  const [start] = useState(() =>
    startingFields(initial, defaultOrganizationId, fixedStage),
  );
  const [name, setName] = useState(start.name);
  const [organizationId, setOrganizationId] = useState(start.organizationId);
  const [contactId, setContactId] = useState(start.contactId);
  const [stage, setStage] = useState<Stage>(start.stage);
  const [value, setValue] = useState(start.value);
  const [probability, setProbability] = useState(start.probability);
  const [closeDate, setCloseDate] = useState(start.closeDate);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const orgContacts = contacts.filter(
    (c) => String(c.organization_id) === organizationId,
  );

  function changeOrganization(next: string) {
    setOrganizationId(next);
    setContactId("");
  }

  // A new stage brings its own usual probability, so the old one is cleared from the form.
  function changeStage(next: Stage) {
    setStage(next);
    setProbability(
      initial && next === initial.stage ? String(initial.probability) : "",
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const found = validate({ name, organizationId, value, probability });
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSubmit({
        name,
        organization_id: Number(organizationId),
        contact_id: contactId ? Number(contactId) : null,
        stage,
        value: Number(value),
        probability: probability === "" ? null : Number(probability),
        close_date: closeDate || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {error && <p className="form-error">{error}</p>}
      <Field label="Name" error={errors.name}>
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
      <Field label="Organization" error={errors.organization}>
        {(id) => (
          <select
            id={id}
            className="select"
            value={organizationId}
            onChange={(e) => changeOrganization(e.target.value)}
          >
            <option value="">Choose an organization</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Main contact">
        {(id) => (
          <select
            id={id}
            className="select"
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
            disabled={!organizationId}
          >
            <option value="">No main contact</option>
            {orgContacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="form-row">
        <Field label="Stage">
          {(id) => (
            <select
              id={id}
              className="select"
              value={stage}
              disabled={Boolean(fixedStage)}
              onChange={(e) => changeStage(e.target.value as Stage)}
            >
              {STAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Value (USD)" error={errors.value}>
          {(id) => (
            <input
              id={id}
              className="input mono"
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </Field>
      </div>
      <div className="form-row">
        <Field label="Probability (%)" error={errors.probability}>
          {(id) => (
            <input
              id={id}
              className="input mono"
              inputMode="numeric"
              placeholder="Usual for the stage"
              value={probability}
              onChange={(e) => setProbability(e.target.value)}
            />
          )}
        </Field>
        <Field label="Close date">
          {(id) => (
            <input
              id={id}
              className="input"
              type="date"
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
            />
          )}
        </Field>
      </div>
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
