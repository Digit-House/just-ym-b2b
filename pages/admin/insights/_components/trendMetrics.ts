import type { InsightsDayT } from "@/graphql/insights";
import { formatPrice } from "@/lib/utils";
import { count, fullDay } from "@/lib/insights";

export type MetricT = "revenue" | "orders" | "views";

type Series = { key: Exclude<keyof InsightsDayT, "day">; name: string; color: string };

export const METRICS: Record<MetricT, { label: string; series: Series[]; format: (n: number) => string }> = {
  revenue: {
    label: "Revenue",
    series: [
      { key: "ticketRevenue", name: "Tickets", color: "#4f46e5" },
      { key: "hotelRevenue", name: "Hotels", color: "#d97706" },
    ],
    format: (n) => formatPrice(n),
  },
  orders: { label: "Orders", series: [{ key: "orders", name: "Orders", color: "#4f46e5" }], format: count },
  views: { label: "Views", series: [{ key: "views", name: "Views", color: "#4f46e5" }], format: count },
};

/** Total and busiest day in words, for readers who cannot see the bars. */
export const trendSummary = (daily: InsightsDayT[], metric: MetricT) => {
  const { label, series, format } = METRICS[metric];
  const totals = daily.map((d) => series.reduce((sum, s) => sum + d[s.key], 0));
  const total = totals.reduce((a, b) => a + b, 0);
  if (total === 0) return { total, text: `No ${label.toLowerCase()} in this period.` };
  const best = totals.indexOf(Math.max(...totals));
  return {
    total,
    text: `${label} over ${daily.length} days: ${format(total)} in total. Highest on ${fullDay(daily[best].day)} with ${format(totals[best])}.`,
  };
};
