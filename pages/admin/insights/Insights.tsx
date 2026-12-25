import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import PageContainer from "@/components/PageContainer";
import PageHeader from "@/components/PageHeader";
import { getShopInsights } from "@/graphql/insights";
import { PERIODS, fullDay, parseDays } from "@/lib/insights";
import InsightsContent from "./_components/InsightsContent";
import InsightsError from "./_components/InsightsError";
import InsightsSkeleton from "./_components/InsightsSkeleton";
import SegmentedSwitch from "./_components/SegmentedSwitch";

const OPTIONS = PERIODS.map((value) => ({ value, label: `${value} days` }));

const Insights = () => {
  const [params, setParams] = useSearchParams();
  const days = parseDays(params.get("days"));
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ["shop-insights", days],
    queryFn: () => getShopInsights(days),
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
      <div className="flex flex-col gap-x-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageHeader title="Insights" des="How the website and app are doing. Reseller orders are not included." />
        </div>
        <div className="mb-5 flex flex-col items-start gap-2 sm:items-end">
          <SegmentedSwitch
            label="Period"
            options={OPTIONS}
            value={days}
            onChange={(value) => setParams({ days: String(value) }, { replace: true })}
          />
          <p className="min-h-5 text-sm text-gray-500">
            {data && `${fullDay(data.from)} – ${fullDay(data.to)}`}
          </p>
        </div>
      </div>

      {body()}
    </PageContainer>
  );
};

export default Insights;
