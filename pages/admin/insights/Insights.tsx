import { keepPreviousData, useQuery } from "@tanstack/react-query";
import PageContainer from "@/components/PageContainer";
import { getShopInsights } from "@/graphql/insights";
import { useUser } from "@/provider/UserProvider";
import DashboardHeader from "@/pages/web/dashboard/_components/DashboardHeader";
import { usePeriod } from "@/pages/web/dashboard/_components/usePeriod";
import InsightsContent from "./_components/InsightsContent";
import InsightsError from "./_components/InsightsError";
import InsightsSkeleton from "./_components/InsightsSkeleton";
import TrafficSection from "./_components/TrafficSection";

const Insights = () => {
  const { user } = useUser();
  const state = usePeriod();
  const { from, to } = state.period;
  // Keyed by user and days: a late answer lands in its own entry and never replaces newer numbers.
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ["shop-insights", user?.id, from, to],
    queryFn: () => getShopInsights({ from, to }),
    placeholderData: keepPreviousData,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const body = () => {
    if (data) {
      return (
        <div aria-busy={isPlaceholderData} className={isPlaceholderData ? "opacity-50" : undefined}>
          <InsightsContent data={data} />
        </div>
      );
    }
    if (error) return <InsightsError error={error} retrying={isFetching} onRetry={() => refetch()} />;
    return <InsightsSkeleton />;
  };

  return (
    <PageContainer>
      <DashboardHeader
        subtitle="How the website and app are doing. Reseller sales have their own card."
        selfSale={false}
        {...state}
      />
      <div className="flex flex-col gap-4">
        {body()}
        <TrafficSection from={from} to={to} />
      </div>
    </PageContainer>
  );
};

export default Insights;
