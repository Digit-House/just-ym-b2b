import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import useMediaQuery from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import { fullDay } from "@/lib/insights";
import { fromDayKey, pickDay, rangeError, toDayKey, type DraftT, type PeriodT } from "@/lib/period";

type Props = { period: PeriodT; today: string; onApply: (from: string, to: string) => void };

const RangePicker = ({ period, today, onApply }: Props) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DraftT>({});
  const isWide = useMediaQuery("(min-width: 768px)");
  const end = draft.to ?? draft.from;
  const error = draft.from && end ? rangeError(draft.from, end, today) : null;
  const custom = period.preset === "custom";
  const last = fromDayKey(period.to);

  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) setDraft(period.preset === "lifetime" ? {} : { from: period.from, to: period.to });
  };
  const apply = () => {
    if (!draft.from || !end || error) return;
    onApply(draft.from, end);
    setOpen(false);
  };
  const hint = () => {
    if (error) return error;
    if (!draft.from) return "Pick a start day";
    if (!draft.to) return `${fullDay(draft.from)}: pick an end day, or apply for this one day`;
    return `${fullDay(draft.from)} – ${fullDay(draft.to)}`;
  };

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-label={custom ? `Custom range, ${fullDay(period.from)} to ${fullDay(period.to)}` : "Custom range"}
          className={cn("h-[54px] bg-white", custom && "border-indigo-600 text-indigo-700")}
        >
          <CalendarIcon aria-hidden />
          Custom range
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto max-w-[calc(100vw-1rem)] p-0" align="end" collisionPadding={8}>
        <Calendar
          mode="range"
          numberOfMonths={isWide ? 2 : 1}
          showOutsideDays={false}
          className="border-0 shadow-none"
          // The shared calendar leaves the days inside a range white on grey.
          classNames={{ range_middle: "rounded-none !bg-gray-200 !text-gray-900" }}
          today={fromDayKey(today)}
          defaultMonth={isWide ? new Date(last.getFullYear(), last.getMonth() - 1, 1) : last}
          endMonth={fromDayKey(today)}
          disabled={{ after: fromDayKey(today) }}
          selected={draft.from ? { from: fromDayKey(draft.from), to: fromDayKey(end!) } : undefined}
          onSelect={(_, day) => setDraft((d) => pickDay(d, toDayKey(day)))}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 p-3">
          <p role="status" className={cn("max-w-64 text-sm", error ? "text-red-700" : "text-gray-600")}>
            {hint()}
          </p>
          <Button className="h-11" disabled={!draft.from || !!error} onClick={apply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default RangePicker;
