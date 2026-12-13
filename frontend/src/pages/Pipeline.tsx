import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  getFirstCollision,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api/client";
import { useList, useSave } from "../api/hooks";
import { STAGE_DOT } from "../components/Badge";
import DealCard, { CardBody } from "../components/DealCard";
import LoadError from "../components/LoadError";
import Money from "../components/Money";
import PageHeader from "../components/PageHeader";
import SidePanel from "../components/SidePanel";
import DealForm from "../forms/DealForm";
import { columnIds, moveDeal } from "../lib/reorder";
import { openTotals, stageTotals } from "../lib/totals";
import {
  OPEN_STAGES,
  STAGES,
  type Contact,
  type Deal,
  type Organization,
  type Stage,
} from "../types";

const TINT: Record<Stage, string> = {
  New: "var(--column-new)",
  Qualified: "var(--column-qualified)",
  Proposal: "var(--column-proposal)",
  Negotiation: "var(--column-negotiation)",
  Won: "var(--column-won)",
  Lost: "var(--column-lost)",
};

type Columns = Record<Stage, number[]>;
const colId = (stage: Stage) => `col:${stage}`;

function Column({
  stage,
  deals,
  ids,
  onAdd,
}: {
  stage: Stage;
  deals: Deal[];
  ids: number[];
  onAdd: () => void;
}) {
  const { setNodeRef } = useDroppable({ id: colId(stage) });
  const byId = new Map(deals.map((d) => [d.id, d]));
  const totals = stageTotals(deals, stage);
  const open = OPEN_STAGES.includes(stage);
  return (
    <section
      className="board-col"
      style={{ background: TINT[stage] }}
      aria-label={`${stage} column`}
    >
      <header>
        <div className="col-title">
          <i style={{ background: STAGE_DOT[stage] }} />
          <b>{stage}</b>
          <span className="muted col-count">{totals.count}</span>
        </div>
        <div className="col-figures">
          <span>
            <span className="muted">Value </span>
            <Money value={totals.value} />
          </span>
          {open && (
            <span>
              <span className="muted">Expected </span>
              <Money value={totals.expected} />
            </span>
          )}
        </div>
      </header>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className="col-cards"
          data-testid={`column-${stage}`}
        >
          {ids.map((id) => {
            const deal = byId.get(id);
            return deal ? <DealCard key={id} deal={deal} /> : null;
          })}
        </div>
      </SortableContext>
      <button className="add-deal" onClick={onAdd}>
        <Plus size={15} /> Add deal
      </button>
    </section>
  );
}

export default function Pipeline() {
  const qc = useQueryClient();
  const { data: deals = [], isLoadingError } = useList<Deal>("deals");
  const { data: organizations = [] } = useList<Organization>("organizations");
  const { data: contacts = [] } = useList<Contact>("contacts");
  const save = useSave<Deal>("deals");
  const [dragging, setDragging] = useState<{
    id: number;
    columns: Columns;
  } | null>(null);
  const [adding, setAdding] = useState<Stage | "any" | null>(null);
  const [error, setError] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // The board changes at once, then the server confirms. On failure the old list comes back.
  const move = useMutation({
    mutationFn: ({
      id,
      stage,
      index,
    }: {
      id: number;
      stage: Stage;
      index: number;
    }) => api.post(`/api/deals/${id}/move`, { stage, position: index }),
    onMutate: async ({ id, stage, index }) => {
      const previous = qc.getQueryData<Deal[]>(["deals"]);
      if (previous)
        qc.setQueryData(["deals"], moveDeal(previous, id, stage, index));
      await qc.cancelQueries({ queryKey: ["deals"] }); // an older refetch must not undo the move
      setError("");
      return { previous };
    },
    onError: (e, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(["deals"], ctx.previous);
      setError(
        `The deal could not be moved. ${e instanceof Error ? e.message : ""}`.trim(),
      );
    },
    onSettled: () => qc.invalidateQueries(),
  });

  // Stable arrays: a new array on every render makes the sortable lists re-measure forever.
  const boardColumns = useMemo(() => columnIds(deals), [deals]);
  const columns = dragging?.columns ?? boardColumns;
  // From dnd-kit's multiple-containers recipe. The pointer decides what is hovered, and right after a card
  // changes column the layout shifts, so the last hover is kept for one frame to stop it flipping back.
  const lastOverId = useRef<string | number | null>(null);
  const justChangedColumn = useRef(false);
  useEffect(() => {
    requestAnimationFrame(() => (justChangedColumn.current = false));
  }, [columns]);
  const detectCollisions: CollisionDetection = useCallback(
    (args) => {
      // A keyboard drag has no pointer, so go by where the card is.
      if (!args.pointerCoordinates) return closestCorners(args);
      // With a mouse or finger only the pointer counts. In the gap between two columns nothing changes, which avoids a flip-flop.
      let overId = getFirstCollision(pointerWithin(args), "id");
      if (overId !== null && overId !== undefined) {
        const stage =
          typeof overId === "string" && overId.startsWith("col:")
            ? (overId.slice(4) as Stage)
            : undefined;
        if (stage && columns[stage].length > 0) {
          // over a column: use the card in it that is closest
          overId =
            closestCenter({
              ...args,
              droppableContainers: args.droppableContainers.filter((c) =>
                columns[stage].includes(Number(c.id)),
              ),
            })[0]?.id ?? overId;
        }
        lastOverId.current = overId;
        return [{ id: overId }];
      }
      if (justChangedColumn.current && dragging)
        lastOverId.current = dragging.id;
      return lastOverId.current !== null ? [{ id: lastOverId.current }] : [];
    },
    [columns, dragging],
  );

  const stageOf = (cols: Columns, id: number | string) =>
    typeof id === "string" && id.startsWith("col:")
      ? (id.slice(4) as Stage)
      : STAGES.find((s) => cols[s].includes(Number(id)));

  function onDragStart(e: DragStartEvent) {
    lastOverId.current = null; // the last drag's target must not carry over
    setDragging({ id: Number(e.active.id), columns: boardColumns });
  }

  // While dragging over another column, the card shows up there so the gap opens in the right place.
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const activeId = Number(active.id);
    // Work from the latest state, and return it untouched when the card is already in place.
    setDragging((prev) => {
      if (!prev) return prev;
      const cols = prev.columns;
      const from = stageOf(cols, activeId);
      const to = stageOf(cols, over.id);
      if (!from || !to || from === to) return prev;
      justChangedColumn.current = true;
      const overIndex = cols[to].indexOf(Number(over.id));
      const at = overIndex >= 0 ? overIndex : cols[to].length;
      return {
        id: prev.id,
        columns: {
          ...cols,
          [from]: cols[from].filter((i) => i !== activeId),
          [to]: [...cols[to].slice(0, at), activeId, ...cols[to].slice(at)],
        },
      };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!dragging) return;
    let cols = dragging.columns;
    const stage = stageOf(cols, active.id);
    if (over && stage) {
      const from = cols[stage].indexOf(Number(active.id));
      const to = cols[stage].indexOf(Number(over.id));
      if (to >= 0 && from !== to) {
        const list = [...cols[stage]];
        list.splice(from, 1);
        list.splice(to, 0, Number(active.id));
        cols = { ...cols, [stage]: list };
      }
    }
    setDragging(null);
    const finalStage = stage && stageOf(cols, active.id);
    if (!finalStage) return;
    const index = cols[finalStage].indexOf(Number(active.id));
    const current = deals.find((d) => d.id === Number(active.id));
    const original = boardColumns[finalStage].indexOf(Number(active.id));
    if (current && (current.stage !== finalStage || original !== index)) {
      move.mutate({ id: current.id, stage: finalStage, index });
    }
  }

  if (isLoadingError) return <LoadError what="the pipeline" />;

  const open = openTotals(deals);
  const activeDeal = dragging
    ? deals.find((d) => d.id === dragging.id)
    : undefined;

  return (
    <>
      <PageHeader
        title="Pipeline"
        subtitle="Drag a deal to change its stage or its place in a column."
        actions={
          <div className="board-head">
            <div className="board-totals">
              <div>
                <span className="muted">Open value</span>
                <Money value={open.value} />
              </div>
              <div>
                <span className="muted">Expected revenue</span>
                <Money value={open.expected} />
              </div>
            </div>
            <button className="btn primary" onClick={() => setAdding("any")}>
              <Plus size={16} /> Add deal
            </button>
          </div>
        }
      />
      {open.value > 0 && (
        <div
          className="split-strip"
          role="img"
          aria-label="Open value by stage"
        >
          {OPEN_STAGES.map((s) => {
            const v = stageTotals(deals, s).value;
            return v > 0 ? (
              <span
                key={s}
                style={{ flex: v, background: STAGE_DOT[s] }}
                title={`${s}`}
              />
            ) : null;
          })}
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={detectCollisions}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
      >
        <div className="board">
          {STAGES.map((stage) => (
            <Column
              key={stage}
              stage={stage}
              deals={deals}
              ids={columns[stage]}
              onAdd={() => setAdding(stage)}
            />
          ))}
        </div>
        <DragOverlay>
          {activeDeal ? (
            <div className="deal-card overlay-card">
              <CardBody deal={activeDeal} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      {adding && (
        <SidePanel
          title={adding === "any" ? "Add deal" : `Add deal to ${adding}`}
          onClose={() => setAdding(null)}
        >
          <DealForm
            organizations={organizations}
            contacts={contacts}
            fixedStage={adding === "any" ? undefined : adding}
            onCancel={() => setAdding(null)}
            onSubmit={async (body) => {
              await save.mutateAsync({ body });
              setAdding(null);
            }}
          />
        </SidePanel>
      )}
    </>
  );
}
