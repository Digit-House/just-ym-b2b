import type { ShopInsightsT } from "@/graphql/insights";
import { count } from "@/lib/insights";
import { formatPrice } from "@/lib/utils";
import SectionCard from "./SectionCard";

const ResellerCard = ({ resellers }: Pick<ShopInsightsT, "resellers">) => (
  <SectionCard title="Reseller sales" help="These are not part of the numbers above.">
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[
        ["Orders", count(resellers.orders)],
        ["Tickets", count(resellers.ticketsSold)],
        ["Sales", formatPrice(resellers.revenue)],
        ["Profit", formatPrice(resellers.profit)],
      ].map(([name, value]) => (
        <div key={name} className="min-w-0">
          <dt className="text-sm text-gray-500">{name}</dt>
          <dd className="break-words text-2xl font-bold tabular-nums text-gray-900">{value}</dd>
        </div>
      ))}
    </dl>
  </SectionCard>
);

export default ResellerCard;
