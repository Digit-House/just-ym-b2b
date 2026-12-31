import { warpGql } from "@/util";
import client from "./client";
import { GET_SHOP_INSIGHTS } from "./type-query/insights";

export type InsightsPeriodT = {
  views: number;
  orders: number;
  ticketOrders: number;
  hotelOrders: number;
  ticketsSold: number;
  revenue: number;
  ticketRevenue: number;
  hotelRevenue: number;
};

export type InsightsDayT = {
  day: string;
  views: number;
  orders: number;
  ticketRevenue: number;
  hotelRevenue: number;
};

export type InsightsProductT = {
  productId: string;
  name: string;
  views: number;
  orders: number;
  revenue: number;
  conversion: number | null;
};

export type InsightsSearchT = { term: string; searches: number; noResult: number };

export type InsightsPaymentT = {
  method: string;
  started: number;
  paid: number;
  notPaid: number;
  successRate: number | null;
};

export type ShopInsightsT = {
  from: string;
  to: string;
  current: InsightsPeriodT;
  previous: InsightsPeriodT;
  daily: InsightsDayT[];
  products: InsightsProductT[];
  topSearches: InsightsSearchT[];
  missedSearches: InsightsSearchT[];
  payments: InsightsPaymentT[];
};

export const getShopInsights = async (days: number) => {
  const res: any = await client.query({
    query: warpGql(GET_SHOP_INSIGHTS),
    variables: { days },
    fetchPolicy: "no-cache",
  });
  return res.data.shopInsights as ShopInsightsT;
};
