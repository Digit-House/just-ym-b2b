import { TriangleAlert } from "lucide-react";
import { SupplierAttentionItemT } from "@/types/supplierAttention.type";
import { KIND_LABEL } from "@/lib/supplierAttention";

/** Mark on a package with open supplier items. Separate from the review AttentionBadge counts. Tooltip on hover and focus. */
const SupplierAttentionMark = ({ items }: { items: SupplierAttentionItemT[] }) => {
  if (!items.length) return null;
  const text = [...new Set(items.map((i) => KIND_LABEL[i.kind]))].join(", ");
  return (
    <span className="group relative inline-flex">
      <span
        tabIndex={0}
        aria-label={`Needs attention: ${text}`}
        className="flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <TriangleAlert className="h-3 w-3" aria-hidden="true" />
        <span className="hidden sm:inline">Needs attention</span>
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-40 mt-1 hidden w-44 rounded-md sm:w-56 bg-gray-900 p-2 text-left text-xs font-normal text-white shadow-lg group-focus-within:block group-hover:block"
      >
        {text}
      </span>
    </span>
  );
};

export default SupplierAttentionMark;
