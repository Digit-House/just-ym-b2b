import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMyBookingList } from "@/graphql/booking";
import { BOOKING_STATUS_ENUM } from "@/types/booking.type";
import type { BookingOpsGroup } from "@/lib/bookingOpsStatus";

const EVENT = "booking-ops-changed";

/** Call after any owner action on a booking so both sidebar counts refresh at once. */
export const notifyBookingOpsChanged = () => window.dispatchEvent(new Event(EVENT));

/** Bookings in one owner work list (total of a limit-1 list). Polls every 60 s; 0 when disabled or on error. */
export const useOpsGroupCount = (group: BookingOpsGroup, enabled: boolean) => {
  const { data, refetch } = useQuery({
    queryKey: ["opsGroupCount", group],
    queryFn: () =>
      getMyBookingList({
        page: 1,
        limit: 1,
        orderBy: { dir: "desc", field: "transactedTime" },
        status: BOOKING_STATUS_ENUM.PAID,
        search: null,
        opsGroup: group,
      }),
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  useEffect(() => {
    if (!enabled) return;
    const on = () => void refetch();
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [enabled, refetch]);
  return enabled ? data?.total ?? 0 : 0;
};
