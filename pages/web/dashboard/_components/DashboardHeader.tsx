import PageHeader from "@/components/PageHeader";
import { fullDay } from "@/lib/insights";
import { dayCount, type PeriodT, type PresetT } from "@/lib/period";
import SegmentedSwitch from "@/pages/admin/insights/_components/SegmentedSwitch";
import ExportButton from "./ExportButton";
import RangePicker from "./RangePicker";
import type { PeriodState } from "./usePeriod";

const OPTIONS: { value: PresetT | "custom"; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "lifetime", label: "Lifetime" },
];

const described = ({ preset, from, to }: PeriodT, firstDay?: string) => {
  if (preset === "lifetime") {
    return firstDay ? `${fullDay(firstDay)} – ${fullDay(to)}. Everything since the first order.` : "Everything since the first order.";
  }
  const days = dayCount(from, to);
  const compared = days === 1 ? "the day before" : `the ${days} days before`;
  return `${fullDay(from)} – ${fullDay(to)}. Compared with ${compared}.`;
};

/** `firstDay`: where the lifetime starts, once the API has answered. */
type Props = PeriodState & { subtitle: string; selfSale: boolean; firstDay?: string };

const DashboardHeader = ({ subtitle, selfSale, firstDay, period, today, setPreset, setRange }: Props) => (
  <div className="mb-5">
    <PageHeader title="Dashboard" des={subtitle} />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedSwitch
          label="Period"
          options={OPTIONS}
          value={period.preset}
          onChange={(value) => value !== "custom" && setPreset(value)}
        />
        <RangePicker period={period} today={today} onApply={setRange} />
      </div>
      <ExportButton from={period.from} to={period.to} selfSale={selfSale} />
    </div>
    <p className="mt-2 text-sm text-gray-500">{described(period, firstDay)}</p>
  </div>
);

export default DashboardHeader;
