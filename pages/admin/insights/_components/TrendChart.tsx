import { useReducedMotion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { InsightsDayT } from "@/graphql/insights";
import { fullDay, shortDay, shortNumber } from "@/lib/insights";
import { METRICS, type MetricT } from "./trendMetrics";

type Props = { daily: InsightsDayT[]; metric: MetricT };

const TrendChart = ({ daily, metric }: Props) => {
  const reduced = useReducedMotion();
  const { label, series, format } = METRICS[metric];
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={daily} title={`${label} per day`} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#f3f4f6" />
          <XAxis
            dataKey="day"
            tickFormatter={shortDay}
            minTickGap={24}
            tickLine={false}
            axisLine={{ stroke: "#e5e7eb" }}
            tick={{ fontSize: 12, fill: "#6b7280" }}
          />
          <YAxis
            width={44}
            allowDecimals={false}
            tickFormatter={shortNumber}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "#6b7280" }}
          />
          <Tooltip
            cursor={{ fill: "#eef2ff" }}
            labelFormatter={(day) => fullDay(String(day))}
            formatter={(value) => format(Number(value))}
            contentStyle={{ borderRadius: 8, borderColor: "#e5e7eb", fontSize: 13 }}
          />
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} stackId="day" isAnimationActive={!reduced} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;
