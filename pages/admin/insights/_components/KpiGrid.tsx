import type { ShopInsightsT } from "@/graphql/insights";
import { formatPrice } from "@/lib/utils";
import { count } from "@/lib/insights";
import KpiCard from "./KpiCard";

const plural = (n: number, word: string) => `${count(n)} ${word}${n === 1 ? "" : "s"}`;

const KpiGrid = ({ data, lifetime }: { data: ShopInsightsT; lifetime: boolean }) => {
  const { current, previous } = data;
  const days = lifetime ? null : data.daily.length;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <KpiCard
        title="Revenue"
        value={formatPrice(current.revenue)}
        detail={`Tickets ${formatPrice(current.ticketRevenue)} · Hotels ${formatPrice(current.hotelRevenue)}`}
        current={current.revenue}
        previous={previous.revenue}
        days={days}
      />
      <KpiCard
        title="Profit"
        value={formatPrice(current.profit)}
        current={current.profit}
        previous={previous.profit}
        days={days}
      />
      <KpiCard
        title="Paid orders"
        value={count(current.orders)}
        detail={`${plural(current.ticketOrders, "ticket")} · ${plural(current.hotelOrders, "hotel")}`}
        current={current.orders}
        previous={previous.orders}
        days={days}
      />
      <KpiCard
        title="Tickets sold"
        value={count(current.ticketsSold)}
        current={current.ticketsSold}
        previous={previous.ticketsSold}
        days={days}
      />
      <KpiCard
        title="Ticket page views"
        value={count(current.views)}
        current={current.views}
        previous={previous.views}
        days={days}
      />
    </div>
  );
};

export default KpiGrid;
