export const INK = "#073B4C";
export const GRID = "#E3EAEC";
export const AXIS = {
  fontSize: 12,
  fill: INK,
  fontFamily: "'JetBrains Mono', monospace",
} as const;
export const VALUE_LABEL = {
  fontSize: 12,
  fontWeight: 700,
  fill: INK,
  fontFamily: "'JetBrains Mono', monospace",
} as const;

/** One look for every chart tooltip. The z-index keeps it above the donut's centre label; the item color stays Midnight because a stage color (Marigold) is unreadable as text. */
export const TOOLTIP = {
  contentStyle: {
    borderRadius: 10,
    border: 0,
    boxShadow: "0 4px 16px rgba(7,59,76,.18)",
    color: INK,
  },
  itemStyle: { color: INK },
  wrapperStyle: { zIndex: 10 },
} as const;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-07" to "Jul". */
export function monthName(key: string): string {
  return MONTHS[Number(key.slice(5, 7)) - 1];
}

/** "2026-07" to "Jul 2026". */
export function monthYear(key: string): string {
  return `${monthName(key)} ${key.slice(0, 4)}`;
}
