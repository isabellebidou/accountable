import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { STAGE_DOT } from "../components/Badge";
import Money from "../components/Money";
import { compactMoney, formatMoney } from "../lib/format";
import type { StageFigures } from "../types";
import { INK, TOOLTIP } from "./shared";

export default function PipelineDonut({
  stages,
  total,
}: {
  stages: StageFigures[];
  total: number;
}) {
  const data = stages.filter((s) => s.value > 0);
  return (
    <>
      <div
        role="img"
        aria-label="Donut chart of open pipeline value by stage"
        style={{ height: 190, position: "relative" }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="stage"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((s) => (
                <Cell key={s.stage} fill={STAGE_DOT[s.stage]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v, name) => [formatMoney(Number(v)), String(name)]}
              {...TOOLTIP}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-centre">
          <b className="mono" style={{ color: INK }}>
            {compactMoney(total)}
          </b>
          <span>open, USD</span>
        </div>
      </div>
      <ul className="legend">
        {stages.map((s) => (
          <li key={s.stage}>
            <i style={{ background: STAGE_DOT[s.stage] }} />
            <span>{s.stage}</span>
            <Money value={s.value} />
          </li>
        ))}
      </ul>
    </>
  );
}
