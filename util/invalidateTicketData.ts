import type { QueryClient } from "@tanstack/react-query";

// The app caches every query forever (staleTime: Infinity), so each save or review action must mark what it touched as stale.
const BY_PRODUCT = ["ticket", "productContent", "supplierUpdates"];
const ALL = ["contentProducts", "contentReviewCounts", "supplierAttention", "supplierAttentionCount", "auditSaves", "auditSaveById", "auditArchives", "products", "contentRelatedProducts"];

/** Invalidate every ticket-related query (active ones refetch now, the rest on next use). Await it before navigating to a page that reads them. */
export const invalidateTicketData = (qc: QueryClient, productId?: string) =>
  Promise.all([
    ...BY_PRODUCT.map((k) => qc.invalidateQueries({ queryKey: productId ? [k, productId] : [k] })),
    ...ALL.map((k) => qc.invalidateQueries({ queryKey: [k] })),
  ]);
