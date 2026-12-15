import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { isMissing } from "../api/client";
import { useList, useRecord, useSave } from "../api/hooks";
import DeleteFlow from "../components/DeleteFlow";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import LoadError from "../components/LoadError";
import LinkedList from "../components/LinkedList";
import Money from "../components/Money";
import PageHeader from "../components/PageHeader";
import RecordBy from "../components/RecordBy";
import SidePanel from "../components/SidePanel";
import OrganizationForm from "../forms/OrganizationForm";
import type { Contact, Deal, Organization } from "../types";

export default function OrganizationDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: org, error } = useRecord<Organization>("organizations", id);
  const { data: contacts = [] } = useList<Contact>("contacts");
  const { data: deals = [] } = useList<Deal>("deals");
  const save = useSave<Organization>("organizations");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isMissing(error))
    return <EmptyState>This organization no longer exists.</EmptyState>;
  if (!org) return error ? <LoadError what="this organization" /> : null;

  return (
    <div className="stack">
      <PageHeader
        title={org.name}
        back={
          <Link className="back" to="/organizations">
            <ArrowLeft size={15} /> Organizations
          </Link>
        }
        actions={
          <div className="header-actions">
            <button className="btn" onClick={() => setEditing(true)}>
              <Pencil size={15} /> Edit
            </button>
            <button className="btn" onClick={() => setDeleting(true)}>
              <Trash2 size={15} /> Delete
            </button>
          </div>
        }
      />
      <section className="panel">
        <dl className="facts">
          <div>
            <dt>Industry</dt>
            <dd>{org.industry || "Not set"}</dd>
          </div>
          <div>
            <dt>Website</dt>
            <dd>{org.website || "Not set"}</dd>
          </div>
          <div>
            <dt>Contacts</dt>
            <dd className="mono">{org.contact_count}</dd>
          </div>
          <div>
            <dt>Open deals</dt>
            <dd className="mono">{org.open_deal_count}</dd>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <dt>Notes</dt>
            <dd>{org.notes || "No notes."}</dd>
          </div>
        </dl>
        <RecordBy record={org} />
      </section>

      <div className="grid-2">
        <LinkedList
          title="Contacts"
          empty="No contacts yet."
          items={contacts
            .filter((c) => c.organization_id === id)
            .map((c) => ({
              key: c.id,
              to: `/contacts/${c.id}`,
              title: c.name,
              subtitle: c.job_title,
              right: <Badge value={c.status} />,
            }))}
        />
        <LinkedList
          title="Deals"
          empty="No deals yet."
          items={deals
            .filter((d) => d.organization_id === id)
            .map((d) => ({
              key: d.id,
              to: `/deals/${d.id}`,
              title: d.name,
              subtitle: <Badge value={d.stage} />,
              right: <Money value={d.value} />,
            }))}
        />
      </div>

      {editing && (
        <SidePanel title="Edit organization" onClose={() => setEditing(false)}>
          <OrganizationForm
            initial={org}
            onCancel={() => setEditing(false)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id, body });
              setEditing(false);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="organizations"
        kind="organization"
        target={deleting ? { id, name: org.name } : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/organizations")}
      />
    </div>
  );
}
