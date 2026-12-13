import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useList, useSave } from "../api/hooks";
import Badge from "../components/Badge";
import DataTable, { type Col } from "../components/DataTable";
import DeleteFlow, { type DeleteTarget } from "../components/DeleteFlow";
import LoadError from "../components/LoadError";
import PageHeader from "../components/PageHeader";
import SidePanel from "../components/SidePanel";
import ContactForm from "../forms/ContactForm";
import { STATUSES, type Contact, type Organization } from "../types";

export const contactColumns: Col<Contact>[] = [
  {
    id: "name",
    header: "Name",
    value: (c) => c.name,
    render: (c) => (
      <Link className="row-name link" to={`/contacts/${c.id}`}>
        {c.name}
      </Link>
    ),
  },
  {
    id: "organization",
    header: "Organization",
    value: (c) => c.organization_name ?? "No organization",
    render: (c) =>
      c.organization_id ? (
        <Link className="link" to={`/organizations/${c.organization_id}`}>
          {c.organization_name}
        </Link>
      ) : (
        <span className="muted">No organization</span>
      ),
  },
  { id: "title", header: "Job title", value: (c) => c.job_title },
  { id: "email", header: "Email", value: (c) => c.email },
  {
    id: "status",
    header: "Status",
    value: (c) => c.status,
    render: (c) => <Badge value={c.status} />,
  },
];

export default function Contacts() {
  const navigate = useNavigate();
  const { data = [], isLoadingError } = useList<Contact>("contacts");
  const { data: organizations = [] } = useList<Organization>("organizations");
  const save = useSave<Contact>("contacts");
  const [status, setStatus] = useState("");
  const [panel, setPanel] = useState<{ record?: Contact } | null>(null);
  const [target, setTarget] = useState<DeleteTarget | null>(null);

  const shown = status ? data.filter((c) => c.status === status) : data;

  if (isLoadingError) return <LoadError what="the contacts" />;

  return (
    <>
      <PageHeader
        title="Contacts"
        subtitle="The people we deal with, from leads to customers."
      />
      <DataTable
        data={shown}
        columns={contactColumns}
        noun="contact"
        emptyMessage={
          status
            ? "No contacts with this status."
            : "No contacts yet. Add the first one."
        }
        filters={
          <select
            className="select"
            style={{ width: 180 }}
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        }
        onAdd={() => setPanel({})}
        onEdit={(record) => setPanel({ record })}
        onDelete={(c) => setTarget({ id: c.id, name: c.name })}
        onRowClick={(c) => navigate(`/contacts/${c.id}`)}
      />
      {panel && (
        <SidePanel
          title={panel.record ? "Edit contact" : "Add contact"}
          onClose={() => setPanel(null)}
        >
          <ContactForm
            initial={panel.record}
            organizations={organizations}
            onCancel={() => setPanel(null)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id: panel.record?.id, body });
              setPanel(null);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="contacts"
        kind="contact"
        target={target}
        onClose={() => setTarget(null)}
      />
    </>
  );
}
