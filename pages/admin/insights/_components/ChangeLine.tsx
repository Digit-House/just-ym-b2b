import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { change } from "@/lib/insights";

type Props = { current: number; previous: number; days: number };

const ChangeLine = ({ current, previous, days }: Props) => {
  const result = change(current, previous);
  const look = {
    new: { Icon: ArrowUp, color: "text-green-700", text: "New" },
    up: { Icon: ArrowUp, color: "text-green-700", text: "" },
    down: { Icon: ArrowDown, color: "text-red-700", text: "" },
    same: { Icon: Minus, color: "text-gray-500", text: "No change" },
  }[result.kind];

  return (
    <p className="flex flex-wrap items-center gap-x-1 text-sm">
      <span className={`inline-flex items-center gap-1 font-semibold ${look.color}`}>
        <look.Icon aria-hidden className="size-4" />
        {"percent" in result ? (
          <>
            <span className="sr-only">{result.kind === "up" ? "Up" : "Down"}</span>
            {result.percent}
          </>
        ) : (
          look.text
        )}
      </span>
      <span className="text-gray-500">{days === 1 ? "vs the day before" : `vs previous ${days} days`}</span>
    </p>
  );
};

export default ChangeLine;
