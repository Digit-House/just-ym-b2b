import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { endOfMonth, parseISO, startOfMonth } from "date-fns";
import { getTicketCalendar } from "@/graphql/product";
import {
  blockedKeys,
  dayKey,
  dayStatus,
  firstOpenDay,
  initialRange,
  monthKey,
  monthKeysBetween,
} from "@/lib/ticketCalendar";
import { BlockedDateT, TicketDayStatus } from "@/types/product.type";

const READY_TIMEOUT_MS = 2000;

type State = {
  key: string;
  ready: boolean;
  days: ReadonlyMap<string, TicketDayStatus>;
  loading: ReadonlySet<string>;
};

const emptyState = (key: string): State => ({
  key,
  ready: false,
  days: new Map(),
  loading: new Set(),
});

type Args = {
  productId: string;
  firstDay: Date;
  blockedDate: BlockedDateT[] | null | undefined;
};

/**
 * Which visit days of a ticket are closed or sold out. Any failure leaves a day
 * with no status (clickable), except the product's own `blockedDate`.
 */
export const useTicketCalendar = ({ productId, firstDay, blockedDate }: Args) => {
  const firstKey = dayKey(firstDay);
  const key = `${productId}|${firstKey}`;
  const [stored, setStored] = useState(() => emptyState(key));
  const state = useMemo(() => (stored.key === key ? stored : emptyState(key)), [stored, key]);

  // `asked` holds months loaded or in flight. A new object per product and first
  // day, so answers for an old one are recognised and dropped.
  const sessionRef = useRef({ key: "", asked: new Set<string>() });
  const session = useCallback(() => {
    if (sessionRef.current.key !== key) sessionRef.current = { key, asked: new Set() };
    return sessionRef.current;
  }, [key]);

  const update = useCallback(
    (change: (prev: State) => State) =>
      setStored((prev) => change(prev.key === key ? prev : emptyState(key))),
    [key]
  );

  const request = useCallback(
    async (from: Date, to: Date, isInitial = false) => {
      const current = session();
      const months = monthKeysBetween(from, to);
      months.forEach((month) => current.asked.add(month));
      update((prev) => ({ ...prev, loading: new Set([...prev.loading, ...months]) }));

      let days: [string, TicketDayStatus][] = [];
      let complete = false;
      try {
        const calendar = await getTicketCalendar(productId, dayKey(from), dayKey(to));
        days = calendar.unavailableDays.map((d) => [d.date, d.status]);
        complete = calendar.isComplete;
      } catch (err) {
        // No toast: without the calendar every day stays clickable, as before.
        console.error("getTicketCalendar error:", err);
      }

      if (sessionRef.current !== current) return;
      if (!complete) months.forEach((month) => current.asked.delete(month));
      update((prev) => ({
        ...prev,
        ready: prev.ready || isInitial,
        days: new Map([...prev.days, ...days]),
        loading: new Set([...prev.loading].filter((month) => !months.includes(month))),
      }));
    },
    [productId, session, update]
  );

  useEffect(() => {
    const { from, to } = initialRange(parseISO(firstKey));
    // Already asked: StrictMode ran this effect a second time.
    if (!session().asked.has(monthKey(from))) request(from, to, true);
  }, [firstKey, session, request]);

  useEffect(() => {
    const timer = setTimeout(() => update((prev) => ({ ...prev, ready: true })), READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [update]);

  const loadMonth = useCallback(
    (date: Date) => {
      if (session().asked.has(monthKey(date))) return;
      request(startOfMonth(date), endOfMonth(date));
    },
    [session, request]
  );

  const blocked = useMemo(() => blockedKeys(blockedDate), [blockedDate]);
  const statusOf = useCallback(
    (date: Date) => dayStatus(date, blocked, state.days),
    [blocked, state.days]
  );

  const { from, to } = initialRange(parseISO(firstKey));

  return {
    ready: state.ready,
    /** Null: nothing open in the first range. */
    firstOpen: firstOpenDay(from, to, statusOf),
    statusOf,
    loadMonth,
    isLoading: (month: Date) => state.loading.has(monthKey(month)),
  };
};
