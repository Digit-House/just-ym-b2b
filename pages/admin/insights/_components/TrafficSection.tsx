import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { getShopTraffic, type ShopTrafficT } from "@/graphql/insights";
import { referrerName, stepDrops } from "@/lib/dashboard";
import { count } from "@/lib/insights";
import type { PeriodT } from "@/lib/period";
import { useUser } from "@/provider/UserProvider";
import BarList from "./BarList";
import SectionCard from "./SectionCard";

const Named = ({ title, rows, label }: { title: string; rows: ShopTrafficT["channels"]; label?: (name: string) => string }) => (
  <div className="min-w-0">
    <h3 className="mb-3 text-sm font-bold text-gray-900">{title}</h3>
    {rows.length === 0 ? (
      <p className="text-sm text-gray-500">Nothing yet</p>
    ) : (
      <BarList
        rows={rows.map((r) => ({
          key: r.name,
          label: label ? label(r.name) : r.name,
          value: count(r.visitors),
          share: r.visitors / Math.max(...rows.map((x) => x.visitors), 1),
        }))}
      />
    )}
  </div>
);

const Numbers = ({ traffic }: { traffic: ShopTrafficT }) => (
  <div className="flex flex-col gap-6">
    <dl className="flex flex-wrap gap-x-10 gap-y-3">
      {[
        ["Visitors", traffic.visitors],
        ["Sessions", traffic.sessions],
      ].map(([name, value]) => (
        <div key={name}>
          <dt className="text-sm text-gray-500">{name}</dt>
          <dd className="text-3xl font-bold tabular-nums text-gray-900">{count(Number(value))}</dd>
        </div>
      ))}
    </dl>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Named title="How they arrived" rows={traffic.channels} />
      <Named title="Sites they came from" rows={traffic.referrers} label={referrerName} />
      <div className="min-w-0">
        <h3 className="mb-3 text-sm font-bold text-gray-900">Steps to payment</h3>
        <BarList
          rows={stepDrops(traffic.steps).map((s) => ({
            key: s.name,
            label: s.name,
            value: count(s.visitors),
            share: s.share,
            note: s.lost,
          }))}
        />
      </div>
    </div>
  </div>
);

/** Loaded on its own: a problem here never hides the rest of the page. */
const TrafficSection = ({ period }: { period: PeriodT }) => {
  const { user } = useUser();
  const { data, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ["shop-traffic", user?.id, period.from, period.to],
    queryFn: () => getShopTraffic(period),
    placeholderData: keepPreviousData,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const body = () => {
    if (data?.status === "OK") {
      return (
        <div aria-busy={isPlaceholderData} className={isPlaceholderData ? "opacity-50" : undefined}>
          <Numbers traffic={data} />
        </div>
      );
    }
    if (data?.status === "NOT_CONNECTED") return <p className="text-sm text-gray-600">Not connected yet.</p>;
    if (isFetching) {
      return (
        <div role="status" className="h-40 rounded-xl bg-gray-100 motion-safe:animate-pulse">
          <span className="sr-only">Loading website visitors</span>
        </div>
      );
    }
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-gray-600">Website visitors could not be loaded.</p>
        <Button className="h-11" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  };

  return (
    <SectionCard title="Website visitors" help="Only visitors who accepted analytics cookies.">
      {body()}
    </SectionCard>
  );
};

export default TrafficSection;
