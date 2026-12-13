import type { Stage, StageFigures } from "../types";

const ORDER: Stage[] = ["New", "Qualified", "Proposal", "Negotiation", "Won"];

/**
 * The funnel as bars, New to Won in that order. Lost is never part of it, and a stage the server
 * did not send is shown as zero so the chart always has five bars.
 */
export function funnelBars(items: StageFigures[]): StageFigures[] {
  return ORDER.map(
    (stage) =>
      items.find((i) => i.stage === stage) ?? { stage, value: 0, count: 0 },
  );
}
