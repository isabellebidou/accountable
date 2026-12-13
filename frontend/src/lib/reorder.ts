import { STAGES, STAGE_PROBABILITY, type Deal, type Stage } from "../types";

/** Deals of one stage in board order. */
export function column(deals: Deal[], stage: Stage): Deal[] {
  return deals
    .filter((d) => d.stage === stage)
    .sort((a, b) => a.position - b.position || a.id - b.id);
}

/**
 * Move a deal to a stage and a place in that column, counted without the deal itself
 * (the same meaning as `position` in the move API). Positions are renumbered with no gaps in
 * both columns. A new stage brings its usual probability. When nothing changes, the same
 * array comes back.
 */
export function moveDeal(
  deals: Deal[],
  id: number,
  stage: Stage,
  index: number,
): Deal[] {
  const deal = deals.find((d) => d.id === id);
  if (!deal) return deals;
  const target = column(deals, stage).filter((d) => d.id !== id);
  const at = Math.max(0, Math.min(index, target.length));
  if (
    deal.stage === stage &&
    column(deals, stage).findIndex((d) => d.id === id) === at
  )
    return deals;

  const moved: Deal =
    deal.stage === stage
      ? deal
      : { ...deal, stage, probability: STAGE_PROBABILITY[stage] };
  target.splice(at, 0, moved);

  const next = new Map<number, Deal>();
  const place = (list: Deal[]) =>
    list.forEach((d, position) => next.set(d.id, { ...d, position }));
  place(target);
  if (deal.stage !== stage)
    place(column(deals, deal.stage).filter((d) => d.id !== id));
  return deals.map((d) => next.get(d.id) ?? d);
}

/** Deal ids per stage, in board order. */
export function columnIds(deals: Deal[]): Record<Stage, number[]> {
  return Object.fromEntries(
    STAGES.map((s) => [s, column(deals, s).map((d) => d.id)]),
  ) as Record<Stage, number[]>;
}
