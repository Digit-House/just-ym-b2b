import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import type { SortKeyT, SortT } from "@/lib/insights";

type Props = {
  label: string;
  column: SortKeyT;
  sort: SortT;
  onSort: (column: SortKeyT) => void;
};

const SortHeader = ({ label, column, sort, onSort }: Props) => {
  const active = sort.key === column;
  const direction = sort.desc ? "descending" : "ascending";
  const SortedIcon = sort.desc ? ArrowDown : ArrowUp;
  const Icon = active ? SortedIcon : ArrowUpDown;
  return (
    <TableHead className="text-right" aria-sort={active ? direction : "none"}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-1 font-medium text-gray-600 outline-none hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        {label}
        <Icon aria-hidden className={active ? "size-4 text-indigo-600" : "size-4 text-gray-400"} />
      </button>
    </TableHead>
  );
};

export default SortHeader;
