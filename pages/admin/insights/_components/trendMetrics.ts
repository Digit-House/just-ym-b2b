import { formatPrice } from "@/lib/utils";
import { count, fullDay, fullMonth } from "@/lib/insights";

export type Metric<K extends string> = {
  label: string;
  series: { key: K; name: string; color: string }[];
  format: (n: number) => string;
};
export type Metrics<K extends string> = Record<string, Metric<K>>;
export type TrendDay<K extends string> = { day: string } & Record<K, number>;

const single = <K extends string>(label: string, key: K, format: (n: number) => string = count): Metric<K> => ({
  label,
  series: [{ key, name: label, color: "#4f46e5" }],
  format,
});

export const SHOP_METRICS: Metrics<"ticketRevenue" | "hotelRevenue" | "orders" | "views"> = {
  revenue: {
    label: "Revenue",
    series: [
      { key: "ticketRevenue", name: "Tickets", color: "#4f46e5" },
      { key: "hotelRevenue", name: "Hotels", color: "#d97706" },
    ],
    format: (n) => formatPrice(n),
  },
  orders: single("Orders", "orders"),
  views: single("Views", "views"),
};

export const SALES_METRICS: Metrics<"amount" | "orders"> = {
  sales: single("Sales", "amount", (n) => formatPrice(n)),
  orders: single("Orders", "orders"),
};

/** Total and busiest day or month in words, for readers who cannot see the bars. */
export const trendSummary = <K extends string>(daily: TrendDay<K>[], { label, series, format }: Metric<K>, monthly = false) => {
  const unit = monthly ? "month" : "day";
  const name = monthly ? fullMonth : fullDay;
  const totals = daily.map((d) => series.reduce((sum, s) => sum + d[s.key], 0));
  const total = totals.reduce((a, b) => a + b, 0);
  if (total === 0) return { total, text: `No ${label.toLowerCase()} in this period.` };
  const best = totals.indexOf(Math.max(...totals));
  return {
    total,
    text: `${label} over ${daily.length} ${daily.length === 1 ? unit : `${unit}s`}: ${format(total)} in total. Highest ${monthly ? "in" : "on"} ${name(daily[best].day)} with ${format(totals[best])}.`,
  };
};
