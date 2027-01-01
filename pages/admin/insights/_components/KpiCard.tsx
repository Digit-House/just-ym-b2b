import { cn } from "@/lib/utils";
import ChangeLine from "./ChangeLine";

type Props = {
  title: string;
  value: string;
  detail?: string;
  current: number;
  previous: number;
  /** Length of the period before it; null when there is nothing to compare with. */
  days: number | null;
};

const KpiCard = ({ title, value, detail, current, previous, days }: Props) => (
  <div
    className={cn(
      "flex min-w-0 flex-col gap-1 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm",
      days !== null && "min-h-[148px]"
    )}
  >
    <p className="text-sm font-medium text-gray-500">{title}</p>
    <p className="break-words text-3xl font-bold tabular-nums text-gray-900">{value}</p>
    {detail && <p className="text-sm text-gray-600">{detail}</p>}
    {days !== null && (
      <div className="mt-auto pt-1">
        <ChangeLine current={current} previous={previous} days={days} />
      </div>
    )}
  </div>
);

export default KpiCard;
