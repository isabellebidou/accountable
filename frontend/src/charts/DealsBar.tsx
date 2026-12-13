import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthFigures } from "../types";
import {
  AXIS,
  GRID,
  VALUE_LABEL,
  monthName,
  monthYear,
  TOOLTIP,
} from "./shared";

export default function DealsBar({ months }: { months: MonthFigures[] }) {
  const data = months.map((m) => ({ ...m, name: monthName(m.month) }));
  return (
    <div
      role="img"
      aria-label="Bar chart of deals won by month"
      style={{ height: 230 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 22, right: 8, left: -18, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "var(--bar-hover)" }}
            formatter={(v) => [String(v), "Deals won"]}
            labelFormatter={(_l, items) =>
              monthYear(items?.[0]?.payload?.month ?? "")
            }
            {...TOOLTIP}
          />
          <Bar
            dataKey="deals"
            fill="var(--coral)"
            radius={[6, 6, 2, 2]}
            maxBarSize={34}
            isAnimationActive={false}
          >
            <LabelList dataKey="deals" position="top" style={VALUE_LABEL} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
