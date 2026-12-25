import { useState } from "react";
import type { InsightsDayT } from "@/graphql/insights";
import SectionCard from "./SectionCard";
import SegmentedSwitch from "./SegmentedSwitch";
import TrendChart from "./TrendChart";
import { METRICS, trendSummary, type MetricT } from "./trendMetrics";

const OPTIONS = (["revenue", "orders", "views"] as const).map((value) => ({ value, label: METRICS[value].label }));

const TrendCard = ({ daily }: { daily: InsightsDayT[] }) => {
  const [metric, setMetric] = useState<MetricT>("revenue");
  const { total, text } = trendSummary(daily, metric);
  const { series } = METRICS[metric];

  return (
    <SectionCard
      title="Trend"
      action={<SegmentedSwitch label="Chart shows" options={OPTIONS} value={metric} onChange={(value) => setMetric(value)} />}
    >
      {total === 0 ? (
        <p className="flex h-72 items-center justify-center text-sm text-gray-500">{text}</p>
      ) : (
        <figure aria-label={`${METRICS[metric].label} per day`}>
          <figcaption className="sr-only">{text}</figcaption>
          <TrendChart daily={daily} metric={metric} />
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
