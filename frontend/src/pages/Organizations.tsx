import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useList, useSave } from "../api/hooks";
import DataTable, { type Col } from "../components/DataTable";
import DeleteFlow, { type DeleteTarget } from "../components/DeleteFlow";
import LoadError from "../components/LoadError";
import PageHeader from "../components/PageHeader";
import SidePanel from "../components/SidePanel";
import OrganizationForm from "../forms/OrganizationForm";
import type { Organization } from "../types";

const columns: Col<Organization>[] = [
  {
    id: "name",
    header: "Name",
    value: (o) => o.name,
    render: (o) => (
      <Link className="row-name link" to={`/organizations/${o.id}`}>
        {o.name}
      </Link>
    ),
  },
  { id: "industry", header: "Industry", value: (o) => o.industry },
  { id: "website", header: "Website", value: (o) => o.website },
  {
    id: "contacts",
    header: "Contacts",
    value: (o) => o.contact_count,
    numeric: true,
    render: (o) => <span className="mono">{o.contact_count}</span>,
  },
  {
    id: "deals",
    header: "Open deals",
    value: (o) => o.open_deal_count,
    numeric: true,
    render: (o) => <span className="mono">{o.open_deal_count}</span>,
  },
];

export default function Organizations() {
  const navigate = useNavigate();
  const { data = [], isLoadingError } = useList<Organization>("organizations");
  const save = useSave<Organization>("organizations");
  const [panel, setPanel] = useState<{ record?: Organization } | null>(null);
  const [target, setTarget] = useState<DeleteTarget | null>(null);

  if (isLoadingError) return <LoadError what="the organizations" />;

  return (
    <>
      <PageHeader
        title="Organizations"
        subtitle="The companies we do business with."
      />
      <DataTable
        data={data}
        columns={columns}
        noun="organization"
        emptyMessage="No organizations yet. Add the first one."
        onAdd={() => setPanel({})}
        onEdit={(record) => setPanel({ record })}
        onDelete={(o) => setTarget({ id: o.id, name: o.name })}
        onRowClick={(o) => navigate(`/organizations/${o.id}`)}
      />
      {panel && (
        <SidePanel
          title={panel.record ? "Edit organization" : "Add organization"}
          onClose={() => setPanel(null)}
        >
          <OrganizationForm
            initial={panel.record}
            onCancel={() => setPanel(null)}
            onSubmit={async (body) => {
              await save.mutateAsync({ id: panel.record?.id, body });
              setPanel(null);
            }}
          />
        </SidePanel>
      )}
      <DeleteFlow
        resource="organizations"
        kind="organization"
        target={target}
        onClose={() => setTarget(null)}
      />
    </>
  );
}
