import { useReducedMotion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fullDay, fullMonth, shortDay, shortMonth, shortNumber } from "@/lib/insights";
import type { Metric, TrendDay } from "./trendMetrics";

type Props<K extends string> = { daily: TrendDay<K>[]; metric: Metric<K>; monthly: boolean };

const TrendChart = <K extends string>({ daily, metric, monthly }: Props<K>) => {
  const reduced = useReducedMotion();
  const { label, series, format } = metric;
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={daily} title={`${label} per ${monthly ? "month" : "day"}`} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#f3f4f6" />
          <XAxis
            dataKey="day"
            tickFormatter={monthly ? shortMonth : shortDay}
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
            labelFormatter={(day) => (monthly ? fullMonth : fullDay)(String(day))}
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
