import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compactMoney, formatMoney } from "../lib/format";
import type { MonthFigures } from "../types";
import {
  AXIS,
  GRID,
  INK,
  VALUE_LABEL,
  monthName,
  monthYear,
  TOOLTIP,
} from "./shared";

export default function RevenueLine({ months }: { months: MonthFigures[] }) {
  const data = months.map((m) => ({ ...m, name: monthName(m.month) }));
  return (
    <div
      role="img"
      aria-label="Line chart of revenue won by month, in US dollars"
      style={{ height: 270, position: "relative" }}
    >
      <span className="axis-title mono">USD</span>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 26, right: 24, left: 4, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            width={56}
            tickFormatter={compactMoney}
          />
          <Tooltip
            formatter={(v) => [formatMoney(Number(v)), "Revenue won"]}
            labelFormatter={(_l, items) =>
              monthYear(items?.[0]?.payload?.month ?? "")
            }
            {...TOOLTIP}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke={INK}
            strokeWidth={3}
            fill="var(--area-fill)"
            fillOpacity={1}
            dot={{
              r: 5,
              fill: "var(--surface)",
              stroke: INK,
              strokeWidth: 2.5,
            }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="revenue"
              position="top"
              offset={10}
              formatter={(v) => compactMoney(Number(v))}
              style={VALUE_LABEL}
            />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
