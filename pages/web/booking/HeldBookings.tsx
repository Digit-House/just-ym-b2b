import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { differenceInCalendarDays, format } from "date-fns";
import PageContainer from "@/components/PageContainer";
import PageHeader from "@/components/PageHeader";
import MascotLoader from "@/components/MascotLoader";
import NotFoundComponent from "@/components/NotFoundComponent";
import ButtonSpinner from "@/components/ButtonSpinner";
import { Button } from "@/components/ui/button";
import { fetchHeldBookings } from "@/graphql/booking";
import { formatPrice } from "@/lib/bookingFormat";
import { useUser } from "@/provider/UserProvider";
import HeldBookingActions from "./_component/HeldBookingActions";
import { OpsStatusChip, OpsStatusText } from "./_component/OpsStatus";
import { parseDay, venueToday } from "@/lib/ticketDate";
import type { MY_BOOKING_DATA_TYPE } from "@/types/booking.type";

const methodLabel = (m?: string | null) => {
  const v = (m ?? "").toUpperCase();
  if (v.includes("MMQR")) return "MMQR";
  if (v.includes("STRIPE") || v.includes("CARD")) return "Stripe";
  return m || "-";
};

/** Earliest visit day of the booking; null when no ticket has a date. */
const visitDay = (b: MY_BOOKING_DATA_TYPE) => {
  const days = (b.bookingTickets ?? []).filter((t) => t.visitDate).map((t) => parseDay(t.visitDate).getTime());
  return days.length ? new Date(Math.min(...days)) : null;
};
const visitIn = (d: Date) => {
  const n = differenceInCalendarDays(d, venueToday());
  return { urgent: n <= 3, text: n < 0 ? "date passed" : n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days` };
};

/** OWNER only: every PAID booking whose customer has no ticket yet, nearest visit date first. */
const HeldBookings = () => {
  const { user } = useUser();
  const isOwner = user?.type === "OWNER";
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isError, refetch } = useInfiniteQuery({
    initialPageParam: 1,
    queryKey: ["heldBookings"],
    queryFn: fetchHeldBookings,
    enabled: isOwner,
    gcTime: 0,
    staleTime: 0,
    getNextPageParam: (last) => last?.nextPage ?? undefined,
  });
  const rows = (data?.pages.flatMap((p) => p.data) ?? [])
    .map((b) => ({ b, visit: visitDay(b) }))
    .sort((x, y) => (x.visit?.getTime() ?? Infinity) - (y.visit?.getTime() ?? Infinity) || 0);

  const loaderRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!loaderRef.current) return;
    const o = new IntersectionObserver((e) => {
      if (e[0].isIntersecting && hasNextPage && !isFetchingNextPage) void fetchNextPage();
    });
    o.observe(loaderRef.current);
    return () => o.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <PageContainer>
      <PageHeader
        title="Held bookings"
        des="The customer paid but has no ticket yet. Nearest visit date first: act before it sells out."
      />
      {!isOwner ? (
        <NotFoundComponent message="Owner access only" />
      ) : isPending ? (
        <MascotLoader />
      ) : isError ? (
        <NotFoundComponent message="Could not load held bookings">
          <Button onClick={() => void refetch()}>Retry</Button>
        </NotFoundComponent>
      ) : rows.length === 0 ? (
        <NotFoundComponent message="No held bookings" description="Paid bookings that still need a ticket show up here." />
      ) : (
        <ul className="mt-6 grid gap-3">
          {rows.map(({ b, visit }) => (
            <li
              key={b.id}
              className="flex flex-col gap-3 rounded-lg border border-[#21212124] bg-white p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="grid gap-1 text-sm text-gray-600">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/cart/preview/${b.id}`} className="font-semibold text-indigo-600 hover:underline">
                    {b.transactionRefNumber}
                  </Link>
                  <OpsStatusChip status={b.opsStatus} />
                  {visit && (
                    <span className={visitIn(visit).urgent ? "font-semibold text-red-700" : ""}>
                      Visit {format(visit, "dd MMM yyyy")} · {visitIn(visit).text}
                    </span>
                  )}
                </div>
                <span className="text-base font-medium text-gray-900">{b.bookingTickets?.[0]?.productName ?? "-"}</span>
                <span>Customer: {b.customerName || b.guestName || b.email || "-"}</span>
                <span>
                  {formatPrice(b.transactedAmount, b.currencyCode)} · {methodLabel(b.paymentMethod)}
                  {b.heldAt ? ` · held ${format(new Date(b.heldAt), "dd MMM yyyy hh:mm a")}` : ""}
                </span>
                <OpsStatusText status={b.opsStatus} reason={b.statusReason} className="mt-1" />
              </div>
              <HeldBookingActions
                transactionId={b.id}
                status={b.opsStatus}
                reference={b.transactionRefNumber}
                amount={b.transactedAmount}
                currencyCode={b.currencyCode}
                paymentMethod={b.paymentMethod}
                onDone={() => void refetch()}
              />
            </li>
          ))}
        </ul>
      )}
      <div ref={loaderRef} className="h-10 text-center">
        {isFetchingNextPage && <ButtonSpinner />}
      </div>
    </PageContainer>
  );
};

export default HeldBookings;
