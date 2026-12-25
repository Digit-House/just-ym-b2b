import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format } from "date-fns";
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
import { HeldLowCreditChip, HeldRefundRunningChip } from "./_component/ManualBookingChips";

const methodLabel = (m?: string | null) => {
  const v = (m ?? "").toUpperCase();
  if (v.includes("MMQR")) return "MMQR";
  if (v.includes("STRIPE") || v.includes("CARD")) return "Stripe";
  return m || "-";
};

/** OWNER only: PAID bookings held because supplier credit was too low. Resume or refund each one. */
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
  const rows = data?.pages.flatMap((p) => p.data) ?? [];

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
        des="Paid bookings the supplier did not confirm: our credit was low, or no confirmation in time. Check the credit, then Resume, or Refund."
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
        <NotFoundComponent message="No held bookings" description="Bookings held for low supplier credit show up here." />
      ) : (
        <ul className="mt-6 grid gap-3">
          {rows.map((b) => (
            <li
              key={b.id}
              className="flex flex-col gap-3 rounded-lg border border-[#21212124] bg-white p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="grid gap-1 text-sm text-gray-600">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/cart/preview/${b.id}`} className="font-semibold text-indigo-600 hover:underline">
                    {b.transactionRefNumber}
                  </Link>
                  {b.holdReason === "REFUNDING" ? <HeldRefundRunningChip /> : <HeldLowCreditChip />}
                </div>
                <span className="text-base font-medium text-gray-900">{b.bookingTickets?.[0]?.productName ?? "-"}</span>
                <span>Customer: {b.customerName || b.guestName || b.email || "-"}</span>
                <span>
                  {formatPrice(b.transactedAmount, b.currencyCode)} · {methodLabel(b.paymentMethod)}
                  {b.heldAt ? ` · held ${format(new Date(b.heldAt), "dd MMM yyyy hh:mm a")}` : ""}
                </span>
              </div>
              <HeldBookingActions
                transactionId={b.id}
                reference={b.transactionRefNumber}
                amount={b.transactedAmount}
                currencyCode={b.currencyCode}
                holdReason={b.holdReason}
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
