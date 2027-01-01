import { useState } from "react";
import type { ShopInsightsT } from "@/graphql/insights";
import { countryName } from "@/lib/dashboard";
import type { MapMetricT } from "@/lib/geo";
import { count } from "@/lib/insights";
import { formatPrice } from "@/lib/utils";
import BarList from "./BarList";
import PlacesMap from "./PlacesMap";
import SectionCard from "./SectionCard";
import SegmentedSwitch from "./SegmentedSwitch";

const OPTIONS: { value: MapMetricT; label: string }[] = [
  { value: "views", label: "Page views" },
  { value: "orders", label: "Orders" },
  { value: "revenue", label: "Sales" },
];
const TOP = 10;

const MapCard = ({ countries, places }: Pick<ShopInsightsT, "countries" | "places">) => {
  const [metric, setMetric] = useState<MapMetricT>("views");
  const format = metric === "revenue" ? formatPrice : count;
  const top = countries
    .filter((c) => c[metric] > 0)
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, TOP);
  const located = places.length > 0 || countries.some((c) => c.country !== "");

  return (
    <SectionCard
      title="Where customers are"
      action={
        located && <SegmentedSwitch label="Map shows" options={OPTIONS} value={metric} onChange={(value) => setMetric(value)} />
      }
    >
      {!located ? (
        <p className="text-sm text-gray-500">
          No location data for this period. Location is collected from now on, so older visits and orders have none.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <PlacesMap places={places} metric={metric} />
          </div>
          <div className="min-w-0">
            <h3 className="mb-3 text-sm font-bold text-gray-900">Top countries</h3>
            {top.length === 0 ? (
              <p className="text-sm text-gray-500">Nothing for this measure in this period</p>
            ) : (
              <BarList
                rows={top.map((c) => ({
                  key: c.country,
                  label: countryName(c.country),
                  value: format(c[metric]),
                  share: c[metric] / top[0][metric],
                }))}
              />
            )}
          </div>
        </div>
      )}
    </SectionCard>
  );
};

export default MapCard;
