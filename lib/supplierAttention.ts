import { SupplierAttentionItemT, SupplierAttentionKind } from "@/types/supplierAttention.type";

export const KIND_LABEL: Record<SupplierAttentionKind, string> = {
  NEW_PACKAGE: "New package, no price",
  COST_ABOVE_PRICE: "Supplier cost above your price",
  REMOVED_BY_SUPPLIER: "Removed by supplier",
  NOTHING_TO_SELL: "Nothing left to sell",
};

export const KIND_ORDER = Object.keys(KIND_LABEL) as SupplierAttentionKind[];

/** "4 Dec 2026" */
export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

/** Baht, as in the Discord alerts: "฿1,200" */
export const fmtMoney = (n: number) => `฿${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** "All 11 packages ended on 31 Oct 2026", or "" when the API gave no counts. */
export const endedText = (i: SupplierAttentionItemT) =>
  i.packageCount && i.endedAt
    ? `All ${i.packageCount} package${i.packageCount === 1 ? "" : "s"} ended on ${fmtDate(i.endedAt)}`
    : "";

/** Unique package names of the items, in order. */
export const packageNames = (items: SupplierAttentionItemT[]) => [
  ...new Set(items.map((i) => i.optionName).filter((n): n is string => !!n)),
];

/** First `max` names, then "and N more". */
export const namesText = (names: string[], max = 3) =>
  names.length <= max ? names.join(", ") : `${names.slice(0, max).join(", ")} and ${names.length - max} more`;
