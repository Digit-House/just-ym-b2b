import { format, parseISO } from "date-fns";

const PLAIN_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_OFFSET = 420; // Thailand, minutes east of UTC; used when a product has no timezoneOffset
const SG_OFFSET = 480; // legacy blockedDate instants are midnight Singapore

export const isPlainDay = (v: unknown): v is string => typeof v === "string" && PLAIN_DAY.test(v);

// Local-midnight Date carrying the UTC calendar fields of an instant.
const utcDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** Closed calendar day as a local-midnight Date. Accepts "2026-12-31" or the old instant "2026-12-30T16:00:00.000Z". */
export const closedDay = (s: string): Date =>
  isPlainDay(s) ? parseISO(s) : utcDay(Date.parse(s) + SG_OFFSET * 60000);

/** Today's calendar day at the venue, as a local-midnight Date. */
export const venueToday = (offsetMin?: number | null): Date =>
  utcDay(Date.now() + (offsetMin ?? DEFAULT_OFFSET) * 60000);

/** Instant shown as the venue's wall clock (redeem dates are stored at venue midnight / 23:59). Empty or invalid gives "". */
export const formatVenueDate = (s: string | null | undefined, offsetMin?: number | null, pattern = "dd MMM yyyy"): string => {
  const t = s ? Date.parse(s) : NaN;
  if (Number.isNaN(t)) return "";
  const v = new Date(t + (offsetMin ?? DEFAULT_OFFSET) * 60000);
  return format(new Date(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate(), v.getUTCHours(), v.getUTCMinutes()), pattern);
};

/** Plain YYYY-MM-DD shows as that calendar day in any timezone; real timestamps stay in device time. */
export const parseDay = (v: string | Date): Date => (isPlainDay(v) ? parseISO(v) : v instanceof Date ? v : parseISO(v));
