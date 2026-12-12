const COLORS: Record<string, { fill: string; dot: string }> = {
  New: { fill: "#cff7ea", dot: "#06d6a0" },
  Qualified: { fill: "#fff0cc", dot: "#ffc145" },
  Proposal: { fill: "#fde3da", dot: "#f78c6b" },
  Negotiation: { fill: "#d5ebf3", dot: "#118ab2" },
  Won: { fill: "#dbe4e7", dot: "#073b4c" },
  Lost: { fill: "#e9eef0", dot: "#8da2a9" },
  lead: { fill: "#fde3da", dot: "#f78c6b" },
  qualified: { fill: "#fff0cc", dot: "#ffc145" },
  customer: { fill: "#cff7ea", dot: "#06d6a0" },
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
