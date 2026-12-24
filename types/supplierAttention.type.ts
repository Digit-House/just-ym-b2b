export type SupplierAttentionKind = "NEW_PACKAGE" | "COST_ABOVE_PRICE" | "REMOVED_BY_SUPPLIER" | "NOTHING_TO_SELL";

export type SupplierAttentionTicketT = { name: string; cost: number; sell: number; net: number };

export type SupplierAttentionItemT = {
  id: string;
  kind: SupplierAttentionKind;
  /** Only the edit page query asks for dismissed problems. */
  dismissed?: boolean;
  optionId?: string | null;
  optionName?: string | null;
  since: string;
  tickets: SupplierAttentionTicketT[];
  /** NOTHING_TO_SELL only. */
  packageCount?: number | null;
  /** NOTHING_TO_SELL only: latest end date when every package has ended. */
  endedAt?: string | null;
};

export type SupplierAttentionProductT = {
  productId: string;
  name: string;
  image?: string | null;
  isPublished: boolean;
  since: string;
  items: SupplierAttentionItemT[];
};

export type SupplierAttentionPagedT = { total: number; data: SupplierAttentionProductT[] };
export type SupplierAttentionCountT = { products: number; items: number };
export type SupplierAttentionFilterT = {
  kind?: SupplierAttentionKind;
  search?: string;
  productId?: string;
  countryId?: string;
  cityId?: string;
};
