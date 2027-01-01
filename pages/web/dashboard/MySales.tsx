import { keepPreviousData, useQuery } from "@tanstack/react-query";
import EmptyState from "@/components/EmptyState";
import PageContainer from "@/components/PageContainer";
import { getMySales, type MySalesT } from "@/graphql/insights";
import { count } from "@/lib/insights";
import { formatPrice } from "@/lib/utils";
import { useUser } from "@/provider/UserProvider";
import InsightsError from "@/pages/admin/insights/_components/InsightsError";
import InsightsSkeleton from "@/pages/admin/insights/_components/InsightsSkeleton";
import KpiCard from "@/pages/admin/insights/_components/KpiCard";
import SectionCard from "@/pages/admin/insights/_components/SectionCard";
import TrendCard from "@/pages/admin/insights/_components/TrendCard";
import { SALES_METRICS } from "@/pages/admin/insights/_components/trendMetrics";
import DashboardHeader from "./_components/DashboardHeader";
import { usePeriod } from "./_components/usePeriod";

const Sales = ({ data, lifetime }: { data: MySalesT; lifetime: boolean }) => {
  const { current, previous } = data;
  const days = lifetime ? null : data.daily.length;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard title="Sales" value={formatPrice(current.amount)} current={current.amount} previous={previous.amount} days={days} />
        <KpiCard
          title="Paid orders"
          value={count(current.orders)}
          detail={`Tickets ${count(current.ticketOrders)} · Hotels ${count(current.hotelOrders)}`}
          current={current.orders}
          previous={previous.orders}
          days={days}
        />
        <KpiCard title="Tickets sold" value={count(current.ticketsSold)} current={current.ticketsSold} previous={previous.ticketsSold} days={days} />
      </div>
      {current.orders === 0 && data.products.length === 0 ? (
        <EmptyState
          className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm"
          title="No sales in this period"
          description="Your paid bookings appear here. Try a longer period."
        />
      ) : (
        <>
          <TrendCard daily={data.daily} metrics={SALES_METRICS} monthly={lifetime} />
          <SectionCard title="Best selling tickets">
            {data.products.length === 0 ? (
              <p className="text-sm text-gray-500">No tickets sold in this period</p>
            ) : (
              <ol className="divide-y divide-gray-100">
                {data.products.map((p) => (
                  <li key={p.productId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm">
                    <span className="min-w-0 flex-1 basis-40 text-gray-900 [overflow-wrap:anywhere]">{p.name}</span>
                    <span className="tabular-nums text-gray-600">
                      {count(p.tickets)} {p.tickets === 1 ? "ticket" : "tickets"} · {formatPrice(p.amount)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
};

const MySales = () => {
  const { user } = useUser();
  const state = usePeriod();
  const { preset, from, to } = state.period;
  // Keyed by user and days: a late answer lands in its own entry and never replaces newer numbers.
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ["my-sales", user?.id, from, to],
    queryFn: async () => ({ sales: await getMySales(state.period), lifetime: preset === "lifetime" }),
    placeholderData: keepPreviousData,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const body = () => {
    if (data) {
      return (
        <div aria-busy={isPlaceholderData} className={isPlaceholderData ? "opacity-50" : undefined}>
          <Sales data={data.sales} lifetime={data.lifetime} />
        </div>
      );
    }
    if (error) return <InsightsError error={error} retrying={isFetching} onRetry={() => refetch()} />;
    return <InsightsSkeleton />;
  };

  return (
    <PageContainer>
      <DashboardHeader subtitle="Your own sales." selfSale firstDay={data?.lifetime ? data.sales.from : undefined} {...state} />
      {body()}
    </PageContainer>
  );
};

export default MySales;
