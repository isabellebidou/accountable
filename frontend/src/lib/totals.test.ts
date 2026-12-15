import { WHO } from "../test/fixtures";
import type { Deal, Stage } from "../types";
import { moveDeal } from "./reorder";
import { openTotals, stageTotals } from "./totals";

let n = 0;
function deal(
  stage: Stage,
  value: number,
  probability: number,
  position = 0,
): Deal {
  n += 1;
  return {
    id: n,
    ...WHO,
    name: `D${n}`,
    organization_id: 1,
    organization_name: "Acme",
    contact_id: 1,
    contact_name: "Pat",
    stage,
    value,
    probability,
    close_date: null,
    position,
    late: false,
    needs_contact: false,
  };
}

const deals = () => [
  deal("New", 1000, 10),
  deal("Qualified", 2000, 25),
  deal("Proposal", 4000, 50),
  deal("Negotiation", 8000, 75),
  deal("Won", 16000, 100),
  deal("Lost", 32000, 0),
];

test("open value and expected revenue count only New to Negotiation", () => {
  const t = openTotals(deals());
  expect(t.count).toBe(4);
  expect(t.value).toBe(15000);
  expect(t.expected).toBe(100 + 500 + 2000 + 6000);
});

test("won and lost columns have their own value", () => {
  expect(stageTotals(deals(), "Won").value).toBe(16000);
  expect(stageTotals(deals(), "Lost").value).toBe(32000);
});

test("empty columns give zero", () => {
  expect(stageTotals([], "New")).toEqual({ count: 0, value: 0, expected: 0 });
  expect(openTotals([])).toEqual({ count: 0, value: 0, expected: 0 });
});

test("totals change after a card moves", () => {
  const list = deals();
  const before = openTotals(list);
  const won = moveDeal(list, list[3].id, "Won", 0); // Negotiation, 8000 -> Won
  const after = openTotals(won);
  expect(after.value).toBe(before.value - 8000);
  expect(after.expected).toBe(before.expected - 6000);
  expect(stageTotals(won, "Won").value).toBe(24000);
  expect(stageTotals(won, "Negotiation")).toEqual({
    count: 0,
    value: 0,
    expected: 0,
  });
  // New to Qualified: same open value, expected revenue rises as the probability goes 10 to 25
  const up = moveDeal(list, list[0].id, "Qualified", 0);
  expect(openTotals(up).value).toBe(before.value);
  expect(openTotals(up).expected).toBe(before.expected + 150);
});
