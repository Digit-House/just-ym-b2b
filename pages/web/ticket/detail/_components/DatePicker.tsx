import { useState } from "react";
import { addYears, eachDayOfInterval, endOfMonth, isBefore, startOfMonth } from "date-fns";
import { labelDayButton } from "react-day-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { TicketDayStatus } from "@/types/product.type";

const STATUS_TEXT: Record<TicketDayStatus, string> = {
  CLOSED: "Closed",
  SOLD_OUT: "Sold out",
};

type Props = {
  pickedDate: Date;
  onSelect: (date: Date) => void;
  firstDay: Date;
  statusOf: (date: Date) => TicketDayStatus | null;
  loadMonth: (date: Date) => void;
  isLoading: (month: Date) => boolean;
};

const DatePicker = ({ pickedDate, onSelect, firstDay, statusOf, loadMonth, isLoading }: Props) => {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date>(pickedDate);

  const showMonth = (date: Date) => {
    setMonth(date);
    loadMonth(date);
  };
  // Days before firstDay are off anyway, so they are not marked.
  const pickableStatus = (date: Date) => (isBefore(date, firstDay) ? null : statusOf(date));

  const shown = new Set(
    eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) }).map(pickableStatus)
  );
  const loading = isLoading(month);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) showMonth(pickedDate);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          className="flex flex-col p-3 items-center justify-center border-0 cursor-pointer hover:bg-gray-200/50  transition-all duration-300 rounded-2xl"
        >
          <CalendarIcon className="w-5 h-5 text-indigo-700" />
          <span className="text-sm text-indigo-700 text-nowrap">See More</span>
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0">
        <div aria-busy={loading} className={loading ? "opacity-70" : ""}>
          <Calendar
            mode="single"
            selected={pickedDate}
            month={month}
            onMonthChange={showMonth}
            captionLayout="dropdown"
            // Without an end month the dropdown stops at 31 December of this year.
            startMonth={startOfMonth(firstDay)}
            endMonth={addYears(firstDay, 1)}
            disabled={[{ before: firstDay }, (date) => statusOf(date) !== null]}
            modifiers={{
              past: { before: firstDay },
              closed: (date) => pickableStatus(date) === "CLOSED",
            }}
            // The shared calendar strikes through every disabled day; here that means "Sold out" only.
            modifiersClassNames={{
              past: "!no-underline",
              closed: "!no-underline [&_button]:bg-gray-100",
            }}
            labels={{
              labelDayButton: (date, modifiers, options, dateLib) => {
                const label = labelDayButton(date, modifiers, options, dateLib);
                const status = pickableStatus(date);
                return status ? `${label}, ${STATUS_TEXT[status]}` : label;
              },
            }}
            onSelect={(date) => {
              if (!date || statusOf(date)) return;
              onSelect(date);
              setOpen(false);
            }}
          />
        </div>
        {(shown.has("SOLD_OUT") || shown.has("CLOSED")) && (
          <div className="flex gap-3 px-3 py-2 text-xs text-gray-500">
            {shown.has("SOLD_OUT") && <span className="line-through">{STATUS_TEXT.SOLD_OUT}</span>}
            {shown.has("CLOSED") && (
              <span className="rounded bg-gray-100 px-1">{STATUS_TEXT.CLOSED}</span>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default DatePicker;
