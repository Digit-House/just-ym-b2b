import { cn } from "@/lib/utils";

type Props<T extends string | number> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

const SegmentedSwitch = <T extends string | number>({ label, options, value, onChange }: Props<T>) => (
  <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg border border-gray-200 bg-white p-1">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          "min-h-11 cursor-pointer whitespace-nowrap rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500",
          option.value === value ? "bg-indigo-600 text-white" : "text-gray-600 hover:bg-gray-100"
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default SegmentedSwitch;
