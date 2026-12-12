export const INK = "#073B4C";
export const GRID = "#E3EAEC";
export const AXIS = { fontSize: 12, fill: INK, fontFamily: "'JetBrains Mono', monospace" } as const;
export const VALUE_LABEL = { fontSize: 12, fontWeight: 700, fill: INK, fontFamily: "'JetBrains Mono', monospace" } as const;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-07" to "Jul". */
export function monthName(key: string): string {
  return MONTHS[Number(key.slice(5, 7)) - 1];
}

/** "2026-07" to "Jul 2026". */
export function monthYear(key: string): string {
  return `${monthName(key)} ${key.slice(0, 4)}`;
}
