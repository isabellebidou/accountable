import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useList, useSave } from "../api/hooks";
import Badge from "../components/Badge";
import DataTable, { type Col } from "../components/DataTable";
import DeleteFlow, { type DeleteTarget } from "../components/DeleteFlow";
import LoadError from "../components/LoadError";
import Money from "../components/Money";
import PageHeader from "../components/PageHeader";
import SidePanel from "../components/SidePanel";
import Tag from "../components/Tag";
import DealForm from "../forms/DealForm";
import { formatDate } from "../lib/format";
import { isLate, needsContact } from "../lib/flags";
import type { Contact, Deal, Organization } from "../types";

export const dealColumns: Col<Deal>[] = [
  {
    id: "name",
    header: "Name",
    value: (d) => d.name,
    render: (d) => (
      <Link className="row-name link" to={`/deals/${d.id}`}>
        {d.name}
      </Link>
    ),
  },
  {
    id: "organization",
    header: "Organization",
    value: (d) => d.organization_name ?? "No organization",
    render: (d) =>
      d.organization_id ? (
        <Link className="link" to={`/organizations/${d.organization_id}`}>
          {d.organization_name}
        </Link>
      ) : (
        <span className="muted">No organization</span>
      ),
  },
  {
    id: "contact",
    header: "Main contact",
    value: (d) => d.contact_name ?? "Needs contact",
    render: (d) =>
      needsContact(d) ? (
        <Tag>Needs contact</Tag>
      ) : (
        <Link className="link" to={`/contacts/${d.contact_id}`}>
          {d.contact_name}
        </Link>
      ),
  },
  {
    id: "stage",
    header: "Stage",
    value: (d) => d.stage,
    render: (d) => <Badge value={d.stage} />,
  },
  {
    id: "value",
    header: "Value",
    value: (d) => d.value,
    numeric: true,
    render: (d) => <Money value={d.value} />,
  },
  {
    id: "probability",
    header: "Probability",
    value: (d) => d.probability,
    numeric: true,
    render: (d) => <span className="mono">{d.probability}%</span>,
  },
  {
    id: "close",
    header: "Close date",
    value: (d) => d.close_date,
    render: (d) =>
      isLate(d) ? (
        <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
          <span
            className="mono"
            style={{ color: "var(--raspberry-text)", fontWeight: 700 }}
          >
            {formatDate(d.close_date)}
          </span>
          <Tag>Late</Tag>
        </span>
      ) : (
        <span className="mono">{formatDate(d.close_date) || "Not set"}</span>
      ),
  },
];

export default function Deals() {
  const navigate = useNavigate();
  const { data = [], isLoadingError } = useList<Deal>("deals");
  const { data: organizations = [] } = useList<Organization>("organizations");
  const { data: contacts = [] } = useList<Contact>("contacts");
  const save = useSave<Deal>("deals");
  const [panel, setPanel] = useState<{ record?: Deal } | null>(null);
  const [target, setTarget] = useState<DeleteTarget | null>(null);

  if (isLoadingError) return <LoadError what="the deals" />;

  return (
    <>
      <PageHeader
        title="Deals"
        subtitle="Potential sales, with their stage, value and close date."
      />
      <DataTable
        data={data}
        columns={dealColumns}
        noun="deal"
        emptyMessage="No deals yet. Add the first one."
        onAdd={() => setPanel({})}
        onEdit={(record) => setPanel({ record })}
        onDelete={(d) => setTarget({ id: d.id, name: d.name })}
        onRowClick={(d) => navigate(`/deals/${d.id}`)}
      />
      {panel && (
        <SidePanel
          title={panel.record ? "Edit deal" : "Add deal"}
          onClose={() => setPanel(null)}
        >
          <DealForm
            initial={panel.record}
            organizations={organizations}
            contacts={contacts}
            onCancel={() => setPanel(null)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id: panel.record?.id, body });
              setPanel(null);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="deals"
        kind="deal"
        target={target}
        onClose={() => setTarget(null)}
      />
    </>
  );
}
