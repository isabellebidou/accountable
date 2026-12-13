const COLORS: Record<string, { fill: string; dot: string }> = {
  New: { fill: "var(--badge-new)", dot: "var(--green)" },
  Qualified: { fill: "var(--badge-qualified)", dot: "var(--marigold)" },
  Proposal: { fill: "var(--badge-proposal)", dot: "var(--coral)" },
  Negotiation: { fill: "var(--badge-negotiation)", dot: "var(--cerulean)" },
  Won: { fill: "var(--badge-won)", dot: "var(--ink)" },
  Lost: { fill: "var(--badge-lost)", dot: "var(--grey)" },
  lead: { fill: "var(--badge-proposal)", dot: "var(--coral)" },
  qualified: { fill: "var(--badge-qualified)", dot: "var(--marigold)" },
  customer: { fill: "var(--badge-new)", dot: "var(--green)" },
};

export const STAGE_DOT: Record<string, string> = Object.fromEntries(
  Object.entries(COLORS).map(([k, v]) => [k, v.dot]),
);

export default function Badge({ value }: { value: string }) {
  const c = COLORS[value] ?? COLORS.Lost;
  const label = value.charAt(0).toUpperCase() + value.slice(1);
  return (
    <span className="badge" style={{ background: c.fill }}>
      <i style={{ background: c.dot }} />
      {label}
    </span>
  );
}
