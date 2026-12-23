import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isValid,
  min,
  startOfDay,
  subDays,
} from "date-fns";
import type { TicketDayStatus } from "@/types/product.type";
import { closedDay } from "./ticketDate.ts";

// Same rules as the customer website (just-ym-hotel-ticket, src/lib/ticketCalendar.ts).

export const STRIP_DAYS = 7;

export const dayKey = (date: Date): string => format(date, "yyyy-MM-dd");
export const monthKey = (date: Date): string => format(date, "yyyy-MM");

export const blockedKeys = (blocked: { date: string }[] | null | undefined): Set<string> =>
  new Set((blocked ?? []).map((item) => closedDay(item.date)).filter(isValid).map(dayKey));

/** What loads by itself: firstDay to the end of the next month. Later months load when picked in the calendar. */
export const initialRange = (firstDay: Date) => ({
  from: firstDay,
  to: endOfMonth(addMonths(firstDay, 1)),
});

/** The strip starts on the pick, or earlier when it would run into a month nobody asked for. */
export const stripStart = (firstDay: Date, pick: Date): Date => {
  const { to } = initialRange(firstDay);
  const lastLoaded = pick > to ? endOfMonth(pick) : to;
  return min([pick, startOfDay(subDays(lastLoaded, STRIP_DAYS - 1))]);
};

export const monthKeysBetween = (from: Date, to: Date): string[] => [
  ...new Set(eachDayOfInterval({ start: from, end: to }).map(monthKey)),
];

/** The product's own closed days win over (and survive without) the API. */
export const dayStatus = (
  date: Date,
  blocked: ReadonlySet<string>,
  days: ReadonlyMap<string, TicketDayStatus>
): TicketDayStatus | null => {
  const key = dayKey(date);
  return blocked.has(key) ? "CLOSED" : days.get(key) ?? null;
};

export const firstOpenDay = (
  from: Date,
  to: Date,
  statusOf: (date: Date) => TicketDayStatus | null
): Date | null =>
  eachDayOfInterval({ start: from, end: to }).find((day) => statusOf(day) === null) ?? null;
