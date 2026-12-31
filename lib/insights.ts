export const PERIODS = [7, 30, 90] as const;
export type PeriodT = (typeof PERIODS)[number];

/** `?days=` from the URL; anything but an offered period falls back to 30. */
export const parseDays = (raw: string | null): PeriodT =>
  PERIODS.find((p) => String(p) === raw) ?? 30;

export type ChangeT =
  | { kind: "new" }
  | { kind: "same" }
  | { kind: "up" | "down"; percent: string };

/** Change against the period before. */
export const change = (current: number, previous: number): ChangeT => {
  if (current === previous) return { kind: "same" };
  if (previous === 0) return { kind: "new" };
  const size = (Math.abs(current - previous) / Math.abs(previous)) * 100;
  // A real difference must never read as "0%".
  const percent = size < 0.5 ? "<1%" : `${Math.round(size).toLocaleString("en-US")}%`;
  return { kind: current > previous ? "up" : "down", percent };
};

export type SortKeyT = "views" | "orders" | "conversion" | "revenue";
export type SortT = { key: SortKeyT; desc: boolean };
export const DEFAULT_SORT: SortT = { key: "revenue", desc: true };

/** Clicking the sorted column flips it; another column starts with the biggest first. */
export const nextSort = (sort: SortT, key: SortKeyT): SortT => ({
  key,
  desc: sort.key === key ? !sort.desc : true,
});

type ProductRow = { name: string; views: number; orders: number; revenue: number; conversion: number | null };

/** Rows without a value stay last in both directions; ties go to more views, then the name. */
export const sortProducts = <T extends ProductRow>(rows: T[], { key, desc }: SortT): T[] =>
  [...rows].sort((a, b) => {
    const x = a[key];
    const y = b[key];
    if (x !== y) {
      if (x === null) return 1;
      if (y === null) return -1;
      return desc ? y - x : x - y;
    }
    return b.views - a.views || a.name.localeCompare(b.name);
  });

export const viewedNotBought = (row: { views: number; orders: number }) =>
  row.views >= 50 && row.orders === 0;

export const DELETED_TICKET = "(deleted ticket)";

const PAYMENT_NAMES: Record<string, string> = {
  STRIPE: "Card (Stripe)",
  AYAPAY: "AYA Pay",
  UNKNOWN: "Unknown",
};

export const paymentName = (method: string) =>
  PAYMENT_NAMES[method] ??
  method
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

export const count = (n: number) => n.toLocaleString("en-US");

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
/** Axis labels: 12500 -> "12.5K". */
export const shortNumber = (n: number) => compact.format(n);

// The days are already Bangkok days, so format them in UTC to keep the browser zone from shifting them.
const dayFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (day: string) => format.format(new Date(`${day}T00:00:00Z`));
};
export const fullDay = dayFormat({ day: "numeric", month: "short", year: "numeric" });
export const shortDay = dayFormat({ day: "numeric", month: "short" });

/** An API older than this page rejects the query. Apollo puts a 400 reply's text in `bodyText`. */
export const isOutdatedServer = (error: unknown) => {
  if (!(error instanceof Error)) return false;
  const body = "bodyText" in error ? String(error.bodyText) : "";
  return `${error.message} ${body}`.includes("Cannot query field");
};

type InsightsActivity = {
  current: { views: number; orders: number };
  products: unknown[];
  topSearches: unknown[];
  missedSearches: unknown[];
  payments: unknown[];
};

export const hasNoData = (d: InsightsActivity) =>
  d.current.views === 0 &&
  d.current.orders === 0 &&
  [d.products, d.topSearches, d.missedSearches, d.payments].every((list) => list.length === 0);
