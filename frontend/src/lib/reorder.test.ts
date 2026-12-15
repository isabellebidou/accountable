import { WHO } from "../test/fixtures";
import type { Deal, Stage } from "../types";
import { column, moveDeal } from "./reorder";

function deal(id: number, stage: Stage, position: number): Deal {
  return {
    id,
    ...WHO,
    name: `D${id}`,
    organization_id: 1,
    organization_name: "Acme",
    contact_id: 1,
    contact_name: "Pat",
    stage,
    value: 100,
    probability: 10,
    close_date: null,
    position,
    late: false,
    needs_contact: false,
  };
}

// New: 1 2 3   Qualified: 4 5   Proposal: empty
const start = () => [
  deal(1, "New", 0),
  deal(2, "New", 1),
  deal(3, "New", 2),
  deal(4, "Qualified", 0),
  deal(5, "Qualified", 1),
];
const ids = (deals: Deal[], stage: Stage) =>
  column(deals, stage).map((d) => d.id);
const positions = (deals: Deal[], stage: Stage) =>
  column(deals, stage).map((d) => d.position);

test("to another column at the top, middle and bottom", () => {
  expect(ids(moveDeal(start(), 2, "Qualified", 0), "Qualified")).toEqual([
    2, 4, 5,
  ]);
  expect(ids(moveDeal(start(), 2, "Qualified", 1), "Qualified")).toEqual([
    4, 2, 5,
  ]);
  expect(ids(moveDeal(start(), 2, "Qualified", 2), "Qualified")).toEqual([
    4, 5, 2,
  ]);
});

test("the old column closes the gap and both are numbered from zero", () => {
  const moved = moveDeal(start(), 2, "Qualified", 1);
  expect(ids(moved, "New")).toEqual([1, 3]);
  expect(positions(moved, "New")).toEqual([0, 1]);
  expect(positions(moved, "Qualified")).toEqual([0, 1, 2]);
});

test("a new stage brings its usual probability", () => {
  const moved = moveDeal(start(), 1, "Qualified", 0);
  expect(moved.find((d) => d.id === 1)?.probability).toBe(25);
  expect(moved.find((d) => d.id === 1)?.stage).toBe("Qualified");
});

test("within a column, up and down", () => {
  expect(ids(moveDeal(start(), 3, "New", 0), "New")).toEqual([3, 1, 2]);
  expect(ids(moveDeal(start(), 1, "New", 2), "New")).toEqual([2, 3, 1]);
  expect(ids(moveDeal(start(), 1, "New", 1), "New")).toEqual([2, 1, 3]);
});

test("within a column the probability is left alone", () => {
  const list = start();
  list[2] = { ...list[2], probability: 33 };
  expect(moveDeal(list, 3, "New", 0).find((d) => d.id === 3)?.probability).toBe(
    33,
  );
});

test("into an empty column", () => {
  const moved = moveDeal(start(), 4, "Proposal", 0);
  expect(ids(moved, "Proposal")).toEqual([4]);
  expect(ids(moved, "Qualified")).toEqual([5]);
  expect(positions(moved, "Qualified")).toEqual([0]);
});

test("dropping where it already is changes nothing", () => {
  const list = start();
  expect(moveDeal(list, 2, "New", 1)).toBe(list);
  expect(moveDeal(list, 3, "New", 2)).toBe(list);
  expect(moveDeal(list, 3, "New", 9)).toBe(list); // past the end means the end
});

test("an index past the end puts the card last", () => {
  expect(ids(moveDeal(start(), 1, "Qualified", 99), "Qualified")).toEqual([
    4, 5, 1,
  ]);
});
