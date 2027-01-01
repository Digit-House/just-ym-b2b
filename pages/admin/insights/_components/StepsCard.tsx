import type { ShopInsightsT } from "@/graphql/insights";
import { stepDrops } from "@/lib/dashboard";
import { count } from "@/lib/insights";
import BarList from "./BarList";
import SectionCard from "./SectionCard";

const StepsCard = ({ steps, since }: { steps: ShopInsightsT["steps"]; since: string | null }) => (
  <SectionCard
    title="Steps to payment"
    help={`Everyone on the website, also without cookies. Tickets only, without the app.${since ? ` Counted since ${since}.` : ""}`}
  >
    {since ? (
      <BarList
        rows={stepDrops(steps.map(({ step, visits }) => ({ step, visitors: visits }))).map((s) => ({
          key: s.name,
          label: s.name,
          value: count(s.visitors),
          share: s.share,
          note: s.lost,
        }))}
      />
    ) : (
      <p className="text-sm text-gray-500">Nothing counted yet</p>
    )}
  </SectionCard>
);

export default StepsCard;
