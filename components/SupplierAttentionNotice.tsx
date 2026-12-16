import { TriangleAlert } from "lucide-react";
import { useSupplierAttentionDismiss } from "@/hooks/useSupplierAttentionDismiss";
import { SupplierAttentionItemT } from "@/types/supplierAttention.type";
import { KIND_LABEL, fmtDate, fmtMoney } from "@/lib/supplierAttention";

const TEXT: Record<string, { title: (since: string) => string; next: string }> =
  {
    NEW_PACKAGE: {
      title: (s) =>
        `New package from the supplier since ${s}. It is not on sale yet.`,
      next: "Next step: set the sell price, then publish it. Or dismiss this if you do not want to sell it.",
    },
    COST_ABOVE_PRICE: {
      title: (s) =>
        `The supplier cost is above your price, so this package was unpublished on ${s}.`,
      next: "Next step: raise the price, then publish it.",
    },
    REMOVED_BY_SUPPLIER: {
      title: (s) =>
        `The supplier removed this package on ${s}. Customers can no longer buy it.`,
      next: "Next step: dismiss this when you have read it.",
    },
  };

const Item = ({
  item,
  packageName,
}: {
  item: SupplierAttentionItemT;
  packageName: string;
}) => {
  const { dismiss, pending } = useSupplierAttentionDismiss();
  const t = TEXT[item.kind];
  return (
    <li className="flex items-start gap-2">
      <TriangleAlert
        size={16}
        className="mt-0.5 shrink-0 text-red-700"
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-0.5 text-sm">
          <p className="break-words font-bold text-red-900">
            {t.title(fmtDate(item.since))}
          </p>
          {item.kind === "COST_ABOVE_PRICE" &&
            item.tickets.map((k, n) => (
              <p key={n} className="break-words text-red-800">
                {k.name}: cost {fmtMoney(k.cost)}, your price {fmtMoney(k.sell)}
                , net {fmtMoney(k.net)}
              </p>
            ))}
          <p className="break-words text-red-800">{t.next}</p>
        </div>
        <button
          type="button"
          disabled={pending}
          aria-label={`Dismiss: ${KIND_LABEL[item.kind]}, ${packageName}`}
          onClick={() => dismiss([item.id])}
          className="min-h-11 shrink-0 rounded-md border border-red-300 bg-white px-4 text-sm font-medium text-red-800 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:min-h-9"
        >
          {pending ? "Dismissing..." : "Dismiss"}
        </button>
      </div>
    </li>
  );
};

/** Full supplier problem and inline Dismiss for one package card. Sits outside the card header button. */
const SupplierAttentionNotice = ({
  items,
  packageName,
}: {
  items: SupplierAttentionItemT[];
  packageName: string;
}) => {
  const shown = items.filter((i) => i.kind in TEXT);
  if (!shown.length) return null;
  return (
    <ul
      aria-label={`Needs attention: ${packageName}`}
      className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4"
    >
      {shown.map((i) => (
        <Item key={i.id} item={i} packageName={packageName} />
      ))}
    </ul>
  );
};

export default SupplierAttentionNotice;
