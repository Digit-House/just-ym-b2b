import type { ShopInsightsT } from "@/graphql/insights";
import { deviceName, leadName } from "@/lib/dashboard";
import { count } from "@/lib/insights";
import { formatPrice } from "@/lib/utils";
import BarList from "./BarList";
import SectionCard from "./SectionCard";

const share = (value: number, all: number[]) => value / Math.max(...all, 1);
const Empty = ({ text }: { text: string }) => <p className="text-sm text-gray-500">{text}</p>;

const AudienceCards = ({ data, lifetime }: { data: ShopInsightsT; lifetime: boolean }) => {
  const { devices, destinations, customers, leadTimes } = data;
  const { newCustomers, returningCustomers } = customers;
  const buyers = newCustomers + returningCustomers;
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <SectionCard title="Devices">
        {devices.length === 0 ? (
          <Empty text="No visits yet" />
        ) : (
          <BarList
            rows={devices.map((d) => ({
              key: d.device,
              label: deviceName(d.device),
              value: `${count(d.views)} views · ${count(d.orders)} orders`,
              share: share(d.views, devices.map((x) => x.views)),
            }))}
          />
        )}
      </SectionCard>
      <SectionCard
        title="New and returning customers"
        help={
          lifetime
            ? "Returning means they paid for more than one order."
            : "Returning means they had paid for an order before this period."
        }
      >
        {buyers === 0 ? (
          <Empty text="No paying customers yet" />
        ) : (
          <BarList
            rows={[
              { key: "new", label: "New", value: count(newCustomers), share: newCustomers / buyers },
              { key: "returning", label: "Returning", value: count(returningCustomers), share: returningCustomers / buyers },
            ]}
          />
        )}
      </SectionCard>
      <SectionCard title="Destinations" help="Where the sold tickets are.">
        {destinations.length === 0 ? (
          <Empty text="No tickets sold yet" />
        ) : (
          <BarList
            rows={destinations.map((d) => ({
              key: `${d.city}|${d.country}`,
              label: [d.city, d.country].filter(Boolean).join(", ") || "Unknown",
              value: `${count(d.tickets)} tickets · ${formatPrice(d.revenue)}`,
              share: share(d.tickets, destinations.map((x) => x.tickets)),
            }))}
          />
        )}
      </SectionCard>
      <SectionCard title="How far ahead people book" help="Days between ordering and the visit or check-in.">
        {leadTimes.every((l) => l.orders === 0) ? (
          <Empty text="No paid orders yet" />
        ) : (
          <BarList
            rows={leadTimes.map((l) => ({
              key: l.bucket,
              label: leadName(l.bucket),
              value: `${count(l.orders)} orders`,
              share: share(l.orders, leadTimes.map((x) => x.orders)),
            }))}
          />
        )}
      </SectionCard>
    </div>
  );
};

export default AudienceCards;
