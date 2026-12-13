import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DataTable, { type Col } from "./DataTable";

interface Row {
  name: string;
  city: string;
  size: number;
  since: string | null;
}

const rows: Row[] = [
  { name: "Bravo", city: "Lisbon", size: 30, since: "2026-03-01" },
  { name: "alpha", city: "Oslo", size: 5, since: "2025-12-31" },
  { name: "Charlie", city: "Porto", size: 120, since: null },
];

const columns: Col<Row>[] = [
  { id: "name", header: "Name", value: (r) => r.name },
  { id: "city", header: "City", value: (r) => r.city },
  { id: "size", header: "Size", value: (r) => r.size, numeric: true },
  { id: "since", header: "Since", value: (r) => r.since },
];

function names() {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[0].textContent);
}

function setup() {
  render(
    <DataTable
      data={rows}
      columns={columns}
      noun="deal"
      emptyMessage="No deals yet. Add the first one."
    />,
  );
}

test("search matches any text column, ignoring case", async () => {
  setup();
  await userEvent.type(screen.getByLabelText("Search deals"), "LISB");
  expect(names()).toEqual(["Bravo"]);
  await userEvent.clear(screen.getByLabelText("Search deals"));
  await userEvent.type(screen.getByLabelText("Search deals"), "oslo");
  expect(names()).toEqual(["alpha"]);
});

test("sort by text in both directions", async () => {
  setup();
  const heading = screen.getByRole("button", { name: "Name" });
  await userEvent.click(heading);
  expect(names()).toEqual(["alpha", "Bravo", "Charlie"]);
  await userEvent.click(heading);
  expect(names()).toEqual(["Charlie", "Bravo", "alpha"]);
});

test("sort by number in both directions", async () => {
  setup();
  const heading = screen.getByRole("button", { name: "Size" });
  await userEvent.click(heading);
  const first = names();
  await userEvent.click(heading);
  const second = names();
  expect([...first].reverse()).toEqual(second);
  expect(new Set([first[0], second[0]])).toEqual(new Set(["alpha", "Charlie"]));
});

test("sort by date in both directions, empty dates last", async () => {
  setup();
  const heading = screen.getByRole("button", { name: "Since" });
  await userEvent.click(heading);
  expect(names()).toEqual(["alpha", "Bravo", "Charlie"]);
  await userEvent.click(heading);
  expect(names()).toEqual(["Bravo", "alpha", "Charlie"]);
});

test("empty result shows the empty message", async () => {
  render(
    <DataTable
      data={[]}
      columns={columns}
      noun="deal"
      emptyMessage="No deals yet. Add the first one."
    />,
  );
  expect(
    screen.getByText("No deals yet. Add the first one."),
  ).toBeInTheDocument();
});

test("a search with no match says so", async () => {
  setup();
  await userEvent.type(screen.getByLabelText("Search deals"), "zzz");
  expect(screen.getByText("Nothing matches your search.")).toBeInTheDocument();
});
