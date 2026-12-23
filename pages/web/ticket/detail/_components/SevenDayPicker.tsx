import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, format, isBefore, isSameDay } from "date-fns";
import { ProductInfoT } from "@/types/product.type";
import { venueToday } from "@/lib/ticketDate";
import { dayKey, STRIP_DAYS, stripStart } from "@/lib/ticketCalendar";
import { useTicketCalendar } from "../useTicketCalendar";
import DatePicker from "./DatePicker";

type SevenDayPickerProps = {
  pickedDate: Date;
  setPickedDate: (date: Date) => void;
  product: ProductInfoT;
  /** The picked date has no package on sale: its pill shows "Sold out". */
  soldOut: boolean;
};

/** 7-day strip plus the "See More" calendar. Closed and sold-out days are disabled in both. */
const SevenDayPicker = ({
  pickedDate,
  setPickedDate,
  product,
  soldOut,
}: SevenDayPickerProps) => {
  const firstDay = useMemo(
    () =>
      addDays(
        venueToday(product.timezoneOffset),
        product.productOptions[0]?.advanceBooking?.day ?? 0
      ),
    [product]
  );
  const { ready, firstOpen, statusOf, loadMonth, isLoading } = useTicketCalendar({
    productId: product.id,
    firstDay,
    blockedDate: product.blockedDate,
  });

  const [selectedDate, setSelectedDate] = useState<Date>(firstDay);
  const autoPick = useRef<Date | null>(null);
  const agentPicked = useRef(false);

  const dayList = useMemo(
    () => Array.from({ length: STRIP_DAYS }, (_, i) => addDays(selectedDate, i)),
    [selectedDate]
  );

  // Open on the first bookable day of this and the next month, or on the first
  // day when none is open. Later months load only when the agent goes there in
  // the calendar. A late calendar answer may still move this automatic pick,
  // never a date the agent picked.
  useEffect(() => {
    if (!ready || agentPicked.current) return;
    const next = firstOpen ?? firstDay;
    const previous = autoPick.current;
    if (previous && (statusOf(previous) === null || isSameDay(previous, next))) return;
    autoPick.current = next;
    setSelectedDate(stripStart(firstDay, next));
    setPickedDate(next);
  }, [ready, firstOpen, firstDay, statusOf]);

  const pickByAgent = (date: Date) => {
    agentPicked.current = true;
    setPickedDate(date);
  };

  // Only re-center the 7-day window when the picked date falls outside
  // the currently visible days; otherwise keep the window in place.
  const handleCalendarPick = (date: Date) => {
    loadMonth(date);
    if (!dayList.some((d) => isSameDay(d, date))) setSelectedDate(stripStart(firstDay, date));
    pickByAgent(date);
  };

  return (
    <div className="w-full">
      <h5 className="mb-3">Select Date</h5>
      {!ready ? (
        <div className="flex overflow-hidden gap-2 sm:gap-3 pb-2" aria-busy="true">
          {dayList.map((d) => (
            <div
              key={dayKey(d)}
              className="flex-shrink-0 w-16 sm:w-20 h-[98px] sm:h-[114px] rounded-2xl bg-gray-100 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="flex overflow-x-auto gap-2 sm:gap-3 pb-2 scrollbar-hide">
          {dayList.map((d) => {
            const isSelected = isSameDay(pickedDate, d);
            const status = statusOf(d);
            const isDisable = status !== null || isBefore(d, firstDay);
            // The picked day also says so when its packages turn out sold out.
            const label = status ?? (isSelected && soldOut ? "SOLD_OUT" : null);

            return (
              <button
                key={dayKey(d)}
                disabled={isDisable}
                className={`flex-shrink-0 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 w-16 sm:w-20 py-3 sm:py-4 rounded-2xl text-xs sm:text-sm ${
                  isSelected
                    ? "bg-[#F0EBF8] border border-[#673AB7]"
                    : isDisable
                    ? "text-[#21212140]/25"
                    : "text-gray-600"
                } ${isDisable ? "cursor-not-allowed" : ""}`}
                onClick={() => pickByAgent(d)}
              >
                <span className="font-medium">{format(d, "EEE")}</span>
                <span>{format(d, "MMM d")}</span>
                <span
                  className={`px-2 py-0.5 rounded-2xl text-xs whitespace-nowrap ${
                    isDisable || label ? "bg-[#21212114]" : "bg-[#C4E9C7]"
                  }`}
                >
                  {label === "SOLD_OUT" ? "Sold out" : label === "CLOSED" ? "Closed" : format(d, "yyyy")}
                </span>
              </button>
            );
          })}
          <div className="flex-shrink-0">
            <DatePicker
              pickedDate={pickedDate}
              firstDay={firstDay}
              statusOf={statusOf}
              loadMonth={loadMonth}
              isLoading={isLoading}
              onSelect={handleCalendarPick}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default SevenDayPicker;

// import { useEffect, useState } from "react";
// import { addDays, format, isBefore, isSameDay } from "date-fns";
// import { ProductInfoT } from "@/types/product.type";
// import DatePicker from "./DatePicker";

// type SevenDayPickerProps = {
//   pickedDate: Date;
//   setPickedDate: (date: Date) => void;
//   product: ProductInfoT | null;
// };

// const SevenDayPicker = ({
//   pickedDate,
//   setPickedDate,
//   product,
// }: SevenDayPickerProps) => {
//   const today = new Date();
//   const todayLocal = new Date(
//   today.getFullYear(),
//   today.getMonth(),
//   today.getDate()
// );
//   // const tomorrow = addDays(today, 1);
//   const [selectedDate, setSelectedDate] = useState<Date>(today);
//   const [dayList, setDayList] = useState<Date[]>([]);
//   const [blockedDate, setBlockedDate] = useState<Date[]>([]);

//   useEffect(() => {
//     const days = Array.from({ length: 7 }, (_, i) => addDays(selectedDate, i));
//     setDayList(days);
//   }, [selectedDate]);

//   useEffect(() => {
//     if (!product) return;
//     const normalized =
//       product.blockedDate?.map((item) => {
//         const d = new Date(item.date); // UTC date
//         // convert to local day (remove timezone)
//         return new Date(d.getFullYear(), d.getMonth(), d.getDate());
//       }) ?? [];

//     setBlockedDate(normalized);
//   }, [product]);

//   useEffect(() => {
//     if (!product) return;
//     let selectDay = today;
//     if (product.productOptions[0]?.advanceBooking?.day) {
//       selectDay = addDays(
//         selectedDate,
//         product.productOptions[0]?.advanceBooking?.day
//       );
//     } else {
//       selectDay = today;
//     }
//     setSelectedDate(selectDay);
//     setPickedDate(selectDay);
//   }, [product]);

//   return (
//     <div className="w-full">
//       <h5 className="mb-3">Select Date</h5>
//       <div className="flex overflow-x-auto gap-2 sm:gap-3 pb-2 scrollbar-hide">
//         {dayList.map((d, i) => {
//           const isSelected =
//             pickedDate &&
//             format(pickedDate, "yyyy-MM-dd") === format(d, "yyyy-MM-dd");

//           const isDisable = blockedDate.some((b) => isSameDay(b, d)) || isBefore(d,todayLocal) || isSameDay(d,todayLocal);
//           return (
//             <button
//               key={i}
//               className={`flex-shrink-0 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 w-16 sm:w-20 py-3 sm:py-4 rounded-2xl text-xs sm:text-sm ${
//                 isSelected
//                   ? "bg-[#F0EBF8] border border-[#673AB7]"
//                   : isDisable
//                   ? "text-[#21212166]"
//                   : "text-gray-600"
//               }`}
//               disabled={isDisable}
//               onClick={() => setPickedDate(d)}
//             >
//               <span className="font-medium">{format(d, "EEE")}</span>
//               <span>{format(d, "MMM d")}</span>
//               <span
//                 className={`px-2 py-0.5 rounded-2xl text-xs ${
//                   isDisable ? "bg-[#21212108]/30" : "bg-[#C4E9C7]"
//                 }`}
//               >
//                 {format(d, "yyyy")}
//               </span>
//             </button>
//           );
//         })}
//         <div className="flex-shrink-0">
//           <DatePicker
//             selectedDate={selectedDate}
//             setSelectedDate={setSelectedDate}
//             ticketDetail={product}
//             setPickedDate={setPickedDate}
//           />
//         </div>
//       </div>
//     </div>
//   );
// };

// export default SevenDayPicker;



// <div className="w-full ">
    //   <h5 className="mb-3">Select Date</h5>
    //   <div className="grid grid-cols-8 w-full gap-5 ">
    //     {dayList.map((d, i) => {
    //       const isSelected =
    //         pickedDate &&
    //         format(pickedDate, "yyyy-MM-dd") === format(d, "yyyy-MM-dd");

    //       const isDisable = blockedDate.some((b) => isSameDay(b, d));
    //       return (
    //         <button
    //           key={i}
    //           className={`w-full h-full col-span-1 flex flex-col items-center justify-center text-center gap-3 py-4 rounded-2xl text-sm ${
    //             isSelected
    //               ? "bg-[#F0EBF8] border border-[#673AB7] "
    //               : isDisable
    //               ? " text-[#21212140]/25"
    //               : " text-gray-600"
    //           }`}
    //           onClick={() => setPickedDate(d)}
    //         >
    //           <span>{format(d, "EEE")}</span>
    //           <span>{format(d, "MMM d")}</span>
    //           <span
    //             className={`px-3 py-0.5 rounded-2xl   ${
    //               isDisable ? "bg-[#21212108]/30" : " bg-[#C4E9C7]"
    //             }`}
    //           >
    //             {format(d, "yyyy")}
    //           </span>
    //         </button>
    //       );
    //     })}
    //     <DatePicker
    //       selectedDate={selectedDate}
    //       setSelectedDate={setSelectedDate}
    //       ticketDetail={product}
    //       setPickedDate={setPickedDate}
    //     />
    //   </div>
    // </div>