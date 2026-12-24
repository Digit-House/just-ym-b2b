import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/provider/UserProvider";
import { getProductAttentionItems } from "@/graphql/supplierAttention";
import { SupplierAttentionItemT } from "@/types/supplierAttention.type";

/** Owner only. [] while loading, for other roles, and when the query fails (older API): the edit page then shows nothing and no error. */
const useProductAttention = (productId?: string | null): SupplierAttentionItemT[] => {
  const { user } = useUser();
  const enabled = user?.type === "OWNER" && !!productId;
  const { data } = useQuery({
    queryKey: ["supplierAttention", "product", productId],
    queryFn: () => getProductAttentionItems(productId!),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return enabled ? data ?? [] : [];
};

export const isRemovedTicket = (i: SupplierAttentionItemT) => i.kind === "REMOVED_BY_SUPPLIER" && !i.optionId;

/** Open supplier problems of one ticket. A ticket the supplier removed stays in the list after a dismiss: it still cannot be published. */
export const useSupplierAttentionItems = (productId?: string | null) =>
  useProductAttention(productId).filter((i) => !i.dismissed || isRemovedTicket(i));

/** True while the supplier no longer has this ticket. The API refuses to publish it. */
export const useRemovedBySupplier = (productId?: string | null) => useProductAttention(productId).some(isRemovedTicket);
