import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { isMissing } from "../api/client";
import { useList, useRecord, useSave } from "../api/hooks";
import Badge from "../components/Badge";
import ActivitySection from "../components/ActivitySection";
import DeleteFlow from "../components/DeleteFlow";
import EmptyState from "../components/EmptyState";
import LoadError from "../components/LoadError";
import LinkedList from "../components/LinkedList";
import Money from "../components/Money";
import PageHeader from "../components/PageHeader";
import RecordBy from "../components/RecordBy";
import SidePanel from "../components/SidePanel";
import ContactForm from "../forms/ContactForm";
import { formatDate } from "../lib/format";
import type { Contact, Deal, Organization } from "../types";

export default function ContactDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: contact, error } = useRecord<Contact>("contacts", id);
  const { data: deals = [] } = useList<Deal>("deals");
  const { data: organizations = [] } = useList<Organization>("organizations");
  const save = useSave<Contact>("contacts");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isMissing(error))
    return <EmptyState>This contact no longer exists.</EmptyState>;
  if (!contact) return error ? <LoadError what="this contact" /> : null;
  const mine = deals.filter((d) => d.contact_id === id);

  return (
    <div className="stack">
      <PageHeader
        title={contact.name}
        subtitle={contact.job_title ?? undefined}
        back={
          <Link className="back" to="/contacts">
            <ArrowLeft size={15} /> Contacts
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
            <dt>Status</dt>
            <dd>
              <Badge value={contact.status} />
            </dd>
          </div>
          <div>
            <dt>Organization</dt>
            <dd>
              {contact.organization_id ? (
                <Link
                  className="link"
                  to={`/organizations/${contact.organization_id}`}
                >
                  {contact.organization_name}
                </Link>
              ) : (
                "No organization"
              )}
            </dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{contact.email || "Not set"}</dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{contact.phone || "Not set"}</dd>
          </div>
        </dl>
        <RecordBy record={contact} />
      </section>

      <LinkedList
        title="Deals"
        empty="This contact is not the main contact on any deal."
        items={mine.map((d) => ({
          key: d.id,
          to: `/deals/${d.id}`,
          title: d.name,
          subtitle: `${d.stage}${d.close_date ? `, closes ${formatDate(d.close_date)}` : ""}`,
          right: <Money value={d.value} />,
        }))}
      />

      <ActivitySection resource="contacts" id={id} />

      {editing && (
        <SidePanel title="Edit contact" onClose={() => setEditing(false)}>
          <ContactForm
            initial={contact}
            organizations={organizations}
            onCancel={() => setEditing(false)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id, body });
              setEditing(false);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="contacts"
        kind="contact"
        target={deleting ? { id, name: contact.name } : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/contacts")}
      />
    </div>
  );
}
