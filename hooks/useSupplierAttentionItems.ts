import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/provider/UserProvider";
import { getSupplierAttention } from "@/graphql/supplierAttention";

/** Open supplier problems of one ticket (owner only). [] while loading, for other roles, and when the query fails (older API): the edit page then shows nothing and no error. */
export const useSupplierAttentionItems = (productId?: string | null) => {
  const { user } = useUser();
  const enabled = user?.type === "OWNER" && !!productId;
  const { data } = useQuery({
    queryKey: ["supplierAttention", "product", productId],
    queryFn: () => getSupplierAttention({ productId: productId! }, { page: 1, limit: 1 }),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return enabled ? data?.data?.[0]?.items ?? [] : [];
};
