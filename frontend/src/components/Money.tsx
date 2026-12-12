import { formatMoney } from "../lib/format";

export default function Money({ value }: { value: number }) {
  return <span className="mono">{formatMoney(value)}</span>;
}
