import { useState } from "react";
import { byMonth } from "@/lib/insights";
import SectionCard from "./SectionCard";
import SegmentedSwitch from "./SegmentedSwitch";
import TrendChart from "./TrendChart";
import { trendSummary, type Metrics, type TrendDay } from "./trendMetrics";

type Props<K extends string> = { daily: TrendDay<K>[]; metrics: Metrics<K>; monthly?: boolean };

const TrendCard = <K extends string>({ daily, metrics, monthly = false }: Props<K>) => {
  const rows = monthly ? byMonth(daily) : daily;
  const options = Object.entries(metrics).map(([value, m]) => ({ value, label: m.label }));
  const [choice, setChoice] = useState(options[0].value);
  const metric = metrics[choice];
  const { total, text } = trendSummary(rows, metric, monthly);
  const { series } = metric;

  return (
    <SectionCard
      title="Trend"
      action={<SegmentedSwitch label="Chart shows" options={options} value={choice} onChange={(value) => setChoice(value)} />}
    >
      {total === 0 ? (
        <p className="flex h-72 items-center justify-center text-sm text-gray-500">{text}</p>
      ) : (
        <figure aria-label={`${metric.label} per ${monthly ? "month" : "day"}`}>
          <figcaption className="sr-only">{text}</figcaption>
          <TrendChart daily={rows} metric={metric} monthly={monthly} />
        </figure>
      )}
      {/* Height kept for one-series metrics so the cards below do not move. */}
      <ul className="mt-3 flex min-h-5 justify-center gap-4 text-sm text-gray-600">
        {series.length > 1 &&
          series.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.name}
            </li>
          ))}
      </ul>
    </SectionCard>
  );
};

export default TrendCard;
