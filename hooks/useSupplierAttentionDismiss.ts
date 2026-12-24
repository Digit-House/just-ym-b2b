import { useState } from "react";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setSupplierAttentionDismissed } from "@/graphql/supplierAttention";
import { notifySupplierAttentionChanged } from "@/hooks/useSupplierAttentionCount";
import { getErrMsg } from "@/util/initData";

/** Reloads the problem lists and the menu count. */
export const refreshSupplierAttention = (qc: QueryClient) => {
  void qc.invalidateQueries({ queryKey: ["supplierAttention"] });
  notifySupplierAttentionChanged();
};

/** Plain function, not a mutation hook: the Undo toast outlives the row that raised it. */
const apply = async (qc: QueryClient, ids: string[], dismissed: boolean): Promise<void> => {
  try {
    await setSupplierAttentionDismissed(ids, dismissed);
    refreshSupplierAttention(qc);
    if (dismissed) toast("Dismissed", { action: { label: "Undo", onClick: () => void apply(qc, ids, false) } });
    else toast.success("Restored");
  } catch (err) {
    refreshSupplierAttention(qc); // an earlier chunk may have gone through
    toast.error(getErrMsg(err as any, "message"));
  }
};

/** Dismiss the given item ids (calls of at most 100), then a toast with Undo. `pending` disables the button meanwhile. */
export const useSupplierAttentionDismiss = () => {
  const qc = useQueryClient();
  const [pending, setPending] = useState(false);
  const dismiss = async (ids: string[]) => {
    if (pending || !ids.length) return;
    setPending(true);
    try {
      await apply(qc, ids, true);
    } finally {
      setPending(false);
    }
  };
  return { dismiss, pending };
};
