import type { Deal } from "../types";

// The server decides what counts as late, using its own idea of today. The browser only reads the result.
export const isLate = (deal: Pick<Deal, "late">) => deal.late;
export const needsContact = (deal: Pick<Deal, "needs_contact">) =>
  deal.needs_contact;
