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
import Money from "../components/Money";
import PageHeader from "../components/PageHeader";
import RecordBy from "../components/RecordBy";
import SidePanel from "../components/SidePanel";
import Tag from "../components/Tag";
import DealForm from "../forms/DealForm";
import { isLate, needsContact } from "../lib/flags";
import { formatDate } from "../lib/format";
import type { Contact, Deal, Organization } from "../types";

export default function DealDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: deal, error } = useRecord<Deal>("deals", id);
  const { data: organizations = [] } = useList<Organization>("organizations");
  const { data: contacts = [] } = useList<Contact>("contacts");
  const save = useSave<Deal>("deals");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isMissing(error))
    return <EmptyState>This deal no longer exists.</EmptyState>;
  if (!deal) return error ? <LoadError what="this deal" /> : null;

  return (
    <div className="stack">
      <PageHeader
        title={deal.name}
        back={
          <Link className="back" to="/deals">
            <ArrowLeft size={15} /> Deals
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
            <dt>Stage</dt>
            <dd>
              <Badge value={deal.stage} />
            </dd>
          </div>
          <div>
            <dt>Value</dt>
            <dd>
              <Money value={deal.value} />
            </dd>
          </div>
          <div>
            <dt>Probability</dt>
            <dd className="mono">{deal.probability}%</dd>
          </div>
          <div>
            <dt>Close date</dt>
            <dd style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span
                className="mono"
                style={
                  isLate(deal)
                    ? { color: "var(--raspberry-text)", fontWeight: 700 }
                    : undefined
                }
              >
                {formatDate(deal.close_date) || "Not set"}
              </span>
              {isLate(deal) && <Tag>Late</Tag>}
            </dd>
          </div>
          <div>
            <dt>Organization</dt>
            <dd>
              {deal.organization_id ? (
                <Link
                  className="link"
                  to={`/organizations/${deal.organization_id}`}
                >
                  {deal.organization_name}
                </Link>
              ) : (
                "No organization"
              )}
            </dd>
          </div>
          <div>
            <dt>Main contact</dt>
            <dd>
              {needsContact(deal) ? (
                <Tag>Needs contact</Tag>
              ) : (
                <Link className="link" to={`/contacts/${deal.contact_id}`}>
                  {deal.contact_name}
                </Link>
              )}
            </dd>
          </div>
        </dl>
        <RecordBy record={deal} />
      </section>

      <ActivitySection resource="deals" id={id} />

      {editing && (
        <SidePanel title="Edit deal" onClose={() => setEditing(false)}>
          <DealForm
            initial={deal}
            organizations={organizations}
            contacts={contacts}
            onCancel={() => setEditing(false)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id, body });
              setEditing(false);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="deals"
        kind="deal"
        target={deleting ? { id, name: deal.name } : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/deals")}
      />
    </div>
  );
}
