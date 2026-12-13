import type { StageFigures } from "../types";
import { funnelBars } from "./funnel";

const f = (stage: StageFigures["stage"], value: number): StageFigures => ({
  stage,
  value,
  count: 1,
});

test("cumulative values come out in stage order", () => {
  const bars = funnelBars([
    f("Won", 100),
    f("New", 400),
    f("Negotiation", 200),
    f("Proposal", 300),
    f("Qualified", 350),
  ]);
  expect(bars.map((b) => b.stage)).toEqual([
    "New",
    "Qualified",
    "Proposal",
    "Negotiation",
    "Won",
  ]);
  expect(bars.map((b) => b.value)).toEqual([400, 350, 300, 200, 100]);
});

test("Lost is left out", () => {
  const bars = funnelBars([f("New", 10), f("Lost", 999)]);
  expect(bars.map((b) => b.stage)).not.toContain("Lost");
  expect(bars).toHaveLength(5);
});

test("a missing stage is shown as zero", () => {
  expect(funnelBars([]).every((b) => b.value === 0)).toBe(true);
});
