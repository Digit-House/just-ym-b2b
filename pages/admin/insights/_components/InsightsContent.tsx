import EmptyState from "@/components/EmptyState";
import type { ShopInsightsT } from "@/graphql/insights";
import { hasNoData } from "@/lib/insights";
import AudienceCards from "./AudienceCards";
import KpiGrid from "./KpiGrid";
import MapCard from "./MapCard";
import ResellerCard from "./ResellerCard";
import PaymentsCard from "./PaymentsCard";
import SearchCard from "./SearchCard";
import StepsCard from "./StepsCard";
import TicketsCard from "./TicketsCard";
import TrendCard from "./TrendCard";
import { SHOP_METRICS } from "./trendMetrics";

const InsightsContent = ({ data, lifetime }: { data: ShopInsightsT; lifetime: boolean }) => (
  <div className="flex flex-col gap-4">
    <KpiGrid data={data} lifetime={lifetime} />
    <ResellerCard resellers={data.resellers} />
    {hasNoData(data) ? (
      <EmptyState
        className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm"
        title="Nothing to show yet"
        description="Views, orders, searches and payments appear here once customers use the website or app."
      />
    ) : (
      <>
        <TrendCard daily={data.daily} metrics={SHOP_METRICS} monthly={lifetime} />
        <StepsCard steps={data.steps} since={data.stepsSince} />
        <TicketsCard products={data.products} />
        <MapCard countries={data.countries} places={data.places} />
        <AudienceCards data={data} lifetime={lifetime} />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <SearchCard title="Top searches" empty="No searches yet" rows={data.topSearches} />
          <SearchCard
            title="Searched, not found"
            help="Customers looked for these and nothing on sale matched. Consider adding them."
            empty="No searches without a result"
            rows={data.missedSearches}
            missed
          />
        </div>
        <PaymentsCard payments={data.payments} />
      </>
    )}
  </div>
);

export default InsightsContent;
