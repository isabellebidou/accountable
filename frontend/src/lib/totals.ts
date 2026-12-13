import { OPEN_STAGES, type Deal, type Stage } from "../types";

export interface Totals {
  count: number;
  value: number;
  /** Value times probability. Only meaningful for open stages. */
  expected: number;
}

const ZERO: Totals = { count: 0, value: 0, expected: 0 };

function sum(deals: Deal[]): Totals {
  return deals.reduce(
    (t, d) => ({
      count: t.count + 1,
      value: t.value + d.value,
      expected: t.expected + (d.value * d.probability) / 100,
    }),
    ZERO,
  );
}

export function stageTotals(deals: Deal[], stage: Stage): Totals {
  return sum(deals.filter((d) => d.stage === stage));
}

/** Open pipeline: only New, Qualified, Proposal and Negotiation count. */
export function openTotals(deals: Deal[]): Totals {
  return sum(deals.filter((d) => OPEN_STAGES.includes(d.stage)));
}
