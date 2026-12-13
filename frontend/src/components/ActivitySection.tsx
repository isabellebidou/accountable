import { Plus } from "lucide-react";
import { useState } from "react";
import { useSave, useTimeline, useToday } from "../api/hooks";
import ActivityForm from "../forms/ActivityForm";
import LoadError from "./LoadError";
import SidePanel from "./SidePanel";
import Timeline from "./Timeline";

interface Props {
  resource: "contacts" | "deals";
  id: number;
}

/** The timeline panel of a contact or deal page, with the button that logs a new activity. */
export default function ActivitySection({ resource, id }: Props) {
  const { data = [], isLoadingError } = useTimeline(resource, id);
  const save = useSave("activities");
  const today = useToday();
  const [adding, setAdding] = useState(false);
  const parent = resource === "contacts" ? { contact_id: id } : { deal_id: id };

  return (
    <section className="panel">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        <h2 style={{ margin: 0 }}>Timeline</h2>
        <button className="btn primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> Log activity
        </button>
      </div>
      {isLoadingError ? (
        <LoadError what="the timeline" />
      ) : (
        <Timeline
          items={data}
          today={today}
          showDeal={resource === "contacts"}
        />
      )}
      {adding && (
        <SidePanel title="Log activity" onClose={() => setAdding(false)}>
          <ActivityForm
            parent={parent}
            today={today}
            onCancel={() => setAdding(false)}
            onSubmit={async (body) => {
              await save.mutateAsync({ body });
              setAdding(false);
            }}
          />
        </SidePanel>
      )}
    </section>
  );
}
