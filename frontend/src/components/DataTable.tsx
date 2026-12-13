import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type RowData,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import EmptyState from "./EmptyState";

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: { text: sortFn_text, basic: sortFn_basic },
  filterFns: { includesString: filterFn_includesString },
});

export interface Col<T> {
  id: string;
  header: string;
  /** The value used to sort and search. Null sorts last. */
  value: (row: T) => string | number | null;
  /** What to show in the cell. Defaults to the value. */
  render?: (row: T) => ReactNode;
  numeric?: boolean;
  /** Set to false to leave this column out of the search. */
  search?: boolean;
}

interface Props<T> {
  data: T[];
  columns: Col<T>[];
  /** Singular name used in the add button and labels, such as "organization". */
  noun: string;
  emptyMessage: string;
  onAdd?: () => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onRowClick?: (row: T) => void;
  /** Extra controls next to the search box, such as a status filter. */
  filters?: ReactNode;
}

export default function DataTable<T extends RowData>({
  data,
  columns,
  noun,
  emptyMessage,
  onAdd,
  onEdit,
  onDelete,
  onRowClick,
  filters,
}: Props<T>) {
  const [query, setQuery] = useState("");

  const defs = useMemo(() => {
    const helper = createColumnHelper<typeof features, T>();
    return columns.map((c) =>
      helper.accessor((row: T) => c.value(row) ?? undefined, {
        id: c.id,
        header: c.header,
        cell: (ctx) =>
          c.render
            ? c.render(ctx.row.original as T)
            : String(ctx.getValue() ?? ""),
        sortFn: c.numeric ? "basic" : "text",
        sortUndefined: "last",
      }),
    );
  }, [columns]);

  const table = useTable({
    features,
    // The table sees rows as plain RowData; the callbacks below cast them back to T.
    columns: defs as unknown as ColumnDef<typeof features, RowData>[],
    data: data as RowData[],
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) =>
      columns.find((c) => c.id === column.id)?.search !== false,
  });

  const numeric = new Set(columns.filter((c) => c.numeric).map((c) => c.id));
  const rows = table.getRowModel().rows;
  const hasActions = Boolean(onEdit || onDelete);

  return (
    <section className="panel">
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            className="input"
            type="search"
            placeholder={`Search ${noun}s`}
            aria-label={`Search ${noun}s`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              table.setGlobalFilter(e.target.value.trim());
            }}
          />
        </div>
        {filters}
        <div style={{ flex: 1 }} />
        {onAdd && (
          <button className="btn primary" onClick={onAdd}>
            <Plus size={16} /> Add {noun}
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState>
          {data.length === 0 ? emptyMessage : "Nothing matches your search."}
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((h) => {
                    const dir = h.column.getIsSorted();
                    return (
                      <th
                        key={h.id}
                        className={numeric.has(h.column.id) ? "num" : undefined}
                        aria-sort={
                          dir === "asc"
                            ? "ascending"
                            : dir === "desc"
                              ? "descending"
                              : "none"
                        }
                      >
                        <button onClick={h.column.getToggleSortingHandler()}>
                          <table.FlexRender header={h} />
                          {dir === "asc" && <ArrowUp size={13} />}
                          {dir === "desc" && <ArrowDown size={13} />}
                        </button>
                      </th>
                    );
                  })}
                  {hasActions && <th />}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={(e) => {
                    // links and buttons inside the row do their own thing
                    if (!(e.target as HTMLElement).closest("a, button"))
                      onRowClick?.(row.original as T);
                  }}
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={
                        numeric.has(cell.column.id) ? "num" : undefined
                      }
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                  {hasActions && (
                    <td
                      className="actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {onEdit && (
                        <button
                          className="icon-btn"
                          aria-label={`Edit ${noun}`}
                          title="Edit"
                          onClick={() => onEdit(row.original as T)}
                        >
                          <Pencil size={16} />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          className="icon-btn danger"
                          aria-label={`Delete ${noun}`}
                          title="Delete"
                          onClick={() => onDelete(row.original as T)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
