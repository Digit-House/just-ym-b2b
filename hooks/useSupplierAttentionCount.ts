import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSupplierAttentionCount } from "@/graphql/supplierAttention";

const EVENT = "supplier-attention-changed";

/** Call after a dismiss or a ticket save so the sidebar count refreshes at once. */
export const notifySupplierAttentionChanged = () => window.dispatchEvent(new Event(EVENT));

/** Tickets with an open supplier problem. Polls every 60 s; 0 when disabled or on error (e.g. an older API). */
export const useSupplierAttentionCount = (enabled: boolean) => {
  const { data, refetch } = useQuery({
    queryKey: ["supplierAttentionCount"],
    queryFn: getSupplierAttentionCount,
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  useEffect(() => {
    if (!enabled) return;
    const on = () => void refetch();
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [enabled, refetch]);
  return enabled ? data?.products ?? 0 : 0;
};
