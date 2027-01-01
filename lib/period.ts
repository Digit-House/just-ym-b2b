// All days are YYYY-MM-DD Bangkok days (UTC+7, no daylight saving); day math runs in UTC so no zone can shift them.
export const MAX_DAYS = 366;
const DAY_MS = 86_400_000;

export const PRESETS = ["7d", "30d", "month", "lifetime"] as const;
export type PresetT = (typeof PRESETS)[number];
export type PeriodT = { preset: PresetT | "custom"; from: string; to: string };

/** Before the shop opened: the API answers with the real first day, the CSV export uses this one. */
export const LIFETIME_FROM = "2020-01-01";

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const bangkokToday = (now: Date = new Date()) => isoDay(now.getTime() + 7 * 3_600_000);
export const addDays = (day: string, n: number) => isoDay(dayMs(day) + n * DAY_MS);
/** Both ends count. */
export const dayCount = (from: string, to: string) => Math.round((dayMs(to) - dayMs(from)) / DAY_MS) + 1;

const isDay = (raw: string | null): raw is string =>
  !!raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(dayMs(raw)) && isoDay(dayMs(raw)) === raw;

export const rangeError = (from: string, to: string, today: string): string | null => {
  if (from > to) return "The start day must not be after the end day.";
  if (to > today) return "Days after today cannot be picked.";
  if (dayCount(from, to) > MAX_DAYS) return `Pick at most ${MAX_DAYS} days.`;
  return null;
};

const FIRST_DAY: Record<PresetT, (today: string) => string> = {
  "7d": (today) => addDays(today, -6),
  "30d": (today) => addDays(today, -29),
  month: (today) => `${today.slice(0, 7)}-01`,
  lifetime: () => LIFETIME_FROM,
};
export const presetRange = (preset: PresetT, today: string): PeriodT => ({ preset, from: FIRST_DAY[preset](today), to: today });

/** The period in the address; anything invalid falls back to the last 30 days. */
export const parsePeriod = (params: URLSearchParams, today: string): PeriodT => {
  const from = params.get("from");
  const to = params.get("to");
  if (from !== null || to !== null) {
    if (isDay(from) && isDay(to) && !rangeError(from, to, today)) return { preset: "custom", from, to };
    return presetRange("30d", today);
  }
  const preset = PRESETS.find((p) => p === params.get("period"));
  if (preset) return presetRange(preset, today);
  // Old links used ?days=; 90 has no button any more, so it shows as a custom range.
  const days = params.get("days");
  if (days === "7") return presetRange("7d", today);
  if (days === "90") return { preset: "custom", from: addDays(today, -89), to: today };
  return presetRange("30d", today);
};

export type DraftT = { from?: string; to?: string };

/** Range picking: the first click starts a range, the second ends it (in either order), the third starts over. */
export const pickDay = ({ from, to }: DraftT, day: string): DraftT => {
  if (!from || to) return { from: day };
  return day < from ? { from: day, to: from } : { from, to: day };
};

// The calendar works in local dates: carry the picked year, month and day over unchanged.
const pad = (n: number) => String(n).padStart(2, "0");
export const toDayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const fromDayKey = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Instants that cover whole Bangkok days, for the CSV export. */
export const reportRange = ({ from, to }: { from: string; to: string }) => ({
  fromDate: new Date(`${from}T00:00:00+07:00`).toISOString(),
  toDate: new Date(`${to}T23:59:59.999+07:00`).toISOString(),
});
