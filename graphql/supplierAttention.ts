import { warpGql } from "@/util";
import client from "./client";
import {
  SupplierAttentionCountT,
  SupplierAttentionFilterT,
  SupplierAttentionPagedT,
} from "@/types/supplierAttention.type";

const LIST = `
query SupplierAttention($filter: SupplierAttentionFilterInput, $page: PageInput) {
  supplierAttention(filter: $filter, page: $page) {
    total
    data {
      productId name image isPublished since
      items { id kind optionId optionName since tickets { name cost sell net } packageCount endedAt }
    }
  }
}
`;
const COUNT = `query SupplierAttentionCount { supplierAttentionCount { products items } }`;
const DISMISS = `mutation SetSupplierAttentionDismissed($ids: [ID!]!, $dismissed: Boolean!) {
  setSupplierAttentionDismissed(ids: $ids, dismissed: $dismissed) { products items }
}`;

/** The API accepts 1 to 100 ids per call. */
export const DISMISS_CHUNK = 100;

const query = async <T>(q: string, variables: Record<string, unknown> = {}) =>
  ((await client.query({ query: warpGql(q), variables, fetchPolicy: "no-cache" })) as any).data as T;

/** Owner only. */
export const getSupplierAttention = async (filter: SupplierAttentionFilterT, page: { page: number; limit: number }) =>
  (await query<{ supplierAttention: SupplierAttentionPagedT }>(LIST, { filter, page })).supplierAttention;

/** Owner only. */
export const getSupplierAttentionCount = async () =>
  (await query<{ supplierAttentionCount: SupplierAttentionCountT }>(COUNT)).supplierAttentionCount;

/** Owner only. Sends the ids in calls of at most 100; stops at the first failure. */
export const setSupplierAttentionDismissed = async (ids: string[], dismissed: boolean) => {
  for (let i = 0; i < ids.length; i += DISMISS_CHUNK) {
    await client.mutate({ mutation: warpGql(DISMISS), variables: { ids: ids.slice(i, i + DISMISS_CHUNK), dismissed } });
  }
};
