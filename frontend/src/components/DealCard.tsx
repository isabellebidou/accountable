import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "react-router-dom";
import { isLate, needsContact } from "../lib/flags";
import { formatDate } from "../lib/format";
import type { Deal } from "../types";
import Money from "./Money";
import Tag from "./Tag";

export function CardBody({ deal }: { deal: Deal }) {
  return (
    <>
      <Link to={`/deals/${deal.id}`} className="d-name">
        {deal.name}
      </Link>
      <div className="d-org">{deal.organization_name ?? "No organization"}</div>
      <div className="d-row">
        <Money value={deal.value} />
        <span className="mono muted">{deal.probability}%</span>
      </div>
      <div className="d-row d-foot">
        <span className="muted">{deal.contact_name ?? ""}</span>
        <span
          className={isLate(deal) ? "mono d-date late" : "mono d-date muted"}
        >
          {formatDate(deal.close_date) || "No date"}
        </span>
      </div>
      {(isLate(deal) || needsContact(deal)) && (
        <div className="d-tags">
          {isLate(deal) && <Tag>Late</Tag>}
          {needsContact(deal) && <Tag>Needs contact</Tag>}
        </div>
      )}
    </>
  );
}

export default function DealCard({ deal }: { deal: Deal }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: deal.id });
  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        setActivatorNodeRef(node); // keys pressed on the link inside the card must not start a drag
      }}
      className="deal-card"
      data-testid={`card-${deal.id}`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
      }}
      {...attributes}
      {...listeners}
    >
      <CardBody deal={deal} />
    </div>
  );
}
