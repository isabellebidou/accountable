import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { STAGE_DOT } from "../components/Badge";
import { funnelBars } from "../lib/funnel";
import { compactMoney } from "../lib/format";
import type { StageFigures } from "../types";
import { AXIS, VALUE_LABEL } from "./shared";

export default function Funnel({ items }: { items: StageFigures[] }) {
  const data = funnelBars(items);
  return (
    <div
      role="img"
      aria-label="Sales funnel: value at or past each stage, in US dollars"
      style={{ height: 230 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 24, right: 4, left: 4, bottom: 0 }}
          barCategoryGap={6}
        >
          <XAxis
            dataKey="stage"
            tick={{ ...AXIS, fontFamily: "'Instrument Sans', sans-serif" }}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis hide domain={[0, "dataMax"]} />
          <Bar dataKey="value" radius={[8, 8, 3, 3]} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.stage} fill={STAGE_DOT[d.stage]} />
            ))}
            <LabelList
              dataKey="value"
              position="top"
              formatter={(v) => compactMoney(Number(v))}
              style={VALUE_LABEL}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
