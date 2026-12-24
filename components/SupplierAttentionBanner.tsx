import { TriangleAlert } from "lucide-react";
import { isRemovedTicket, useSupplierAttentionItems } from "@/hooks/useSupplierAttentionItems";
import { useSupplierAttentionDismiss } from "@/hooks/useSupplierAttentionDismiss";
import { SupplierAttentionItemT } from "@/types/supplierAttention.type";
import { endedText, fmtDate, namesText, packageNames } from "@/lib/supplierAttention";

/** What happened and the next step, per problem group. A removed ticket and a removed package read differently, so they are separate groups. */
const GROUPS: { id: string; match: (i: SupplierAttentionItemT) => boolean; title: (items: SupplierAttentionItemT[], names: string) => string; next: string; noDismiss?: boolean }[] = [
  {
    id: "removed-ticket",
    match: isRemovedTicket,
    title: (it) => `The supplier no longer has this ticket (since ${fmtDate(it[0].since)}), so it cannot be published.`,
    next: "Next step: keep it unpublished. If the supplier has it again, press Refresh, then publish it.",
    noDismiss: true,
  },
  {
    id: "new",
    match: (i) => i.kind === "NEW_PACKAGE",
    title: (it, n) => `${it.length} new package${it.length === 1 ? "" : "s"} from the supplier ${it.length === 1 ? "has" : "have"} no sell price: ${n}`,
    next: "Next step: set the sell price, then publish it. Or dismiss this if you do not want to sell it.",
  },
  {
    id: "cost",
    match: (i) => i.kind === "COST_ABOVE_PRICE",
    title: (_, n) => `The supplier cost is above your price, so it was unpublished: ${n}`,
    next: "Next step: raise the price, then publish it.",
  },
  {
    id: "removed-package",
    match: (i) => i.kind === "REMOVED_BY_SUPPLIER" && !!i.optionId,
    title: (_, n) => `The supplier removed ${n}. Customers can no longer buy it.`,
    next: "Next step: dismiss this when you have read it.",
  },
  {
    id: "nothing",
    match: (i) => i.kind === "NOTHING_TO_SELL",
    title: (it) => endedText(it[0]) || "Customers cannot buy this ticket: no package is on sale now. Each one has ended, has not started, is unpublished or has no price.",
    next: "Next step: publish a package that has a price and current dates, or unpublish the ticket.",
  },
];

const Group = ({ g, items }: { g: (typeof GROUPS)[number]; items: SupplierAttentionItemT[] }) => {
  const { dismiss, pending } = useSupplierAttentionDismiss();
  return (
    <li className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0 space-y-0.5 text-sm">
        <p className="break-words font-medium text-red-900">{g.title(items, namesText(packageNames(items)))}</p>
        <p className="break-words text-red-800">{g.next}</p>
      </div>
      {!g.noDismiss && (
        <button
          type="button"
          disabled={pending}
          onClick={() => dismiss(items.map((i) => i.id))}
          className="min-h-11 shrink-0 rounded-md border border-red-300 bg-white px-4 text-sm font-medium text-red-800 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:min-h-9"
        >
          {pending ? "Dismissing..." : items.length > 1 ? `Dismiss all ${items.length}` : "Dismiss"}
        </button>
      )}
    </li>
  );
};

/** Owner-only banner above the ticket form. Renders nothing when there is nothing open or the query fails (older API). */
const SupplierAttentionBanner = ({ productId }: { productId?: string }) => {
  const items = useSupplierAttentionItems(productId);
  const groups = GROUPS.map((g) => ({ g, items: items.filter(g.match) })).filter((x) => x.items.length);
  if (!groups.length) return null;
  return (
    <section aria-label="Needs attention" className="mb-6 space-y-3 rounded-lg border border-red-200 bg-red-50 p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-red-900">
        <TriangleAlert size={16} aria-hidden="true" />
        Needs attention
      </h2>
      <ul className="space-y-3 divide-y divide-red-200 [&>li:not(:first-child)]:pt-3">
        {groups.map(({ g, items }) => (
          <Group key={g.id} g={g} items={items} />
        ))}
      </ul>
    </section>
  );
};

export default SupplierAttentionBanner;
