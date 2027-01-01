import type { PeriodT } from "@/lib/period";
import { warpGql } from "@/util";
import client from "./client";
import { GET_MY_SALES, GET_SHOP_INSIGHTS, GET_SHOP_TRAFFIC } from "./type-query/insights";

export type InsightsPeriodT = {
  views: number;
  orders: number;
  ticketOrders: number;
  hotelOrders: number;
  ticketsSold: number;
  revenue: number;
  ticketRevenue: number;
  hotelRevenue: number;
  profit: number;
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
  steps: { step: string; visits: number }[];
  stepsSince: string | null;
  current: InsightsPeriodT;
  previous: InsightsPeriodT;
  daily: InsightsDayT[];
  products: InsightsProductT[];
  topSearches: InsightsSearchT[];
  missedSearches: InsightsSearchT[];
  payments: InsightsPaymentT[];
  countries: { country: string; views: number; orders: number; revenue: number }[];
  places: InsightsPlaceT[];
  devices: { device: string; views: number; orders: number }[];
  destinations: { city: string; country: string; tickets: number; revenue: number }[];
  customers: { newCustomers: number; returningCustomers: number };
  leadTimes: { bucket: string; orders: number }[];
  resellers: { orders: number; ticketsSold: number; revenue: number; profit: number };
};

export type InsightsPlaceT = {
  country: string;
  city: string;
  lat: number | null;
  lng: number | null;
  views: number;
  orders: number;
  revenue: number;
};

type NamedVisitorsT = { name: string; visitors: number };

export type ShopTrafficT = {
  status: "OK" | "NOT_CONNECTED" | "FAILED";
  visitors: number;
  sessions: number;
  channels: NamedVisitorsT[];
  referrers: NamedVisitorsT[];
  steps: { step: string; visitors: number }[];
};

export type SalesPeriodT = {
  orders: number;
  ticketOrders: number;
  hotelOrders: number;
  ticketsSold: number;
  amount: number;
};

export type MySalesT = {
  from: string;
  to: string;
  current: SalesPeriodT;
  previous: SalesPeriodT;
  daily: { day: string; orders: number; amount: number }[];
  products: { productId: string; name: string; tickets: number; amount: number }[];
};

const run = async <T>(query: string, field: string, { preset, from, to }: PeriodT) => {
  const res = await client.query<Record<string, T>>({
    query: warpGql(query),
    // For the lifetime the API finds the first day itself.
    variables: preset === "lifetime" ? { lifetime: true } : { from, to },
    fetchPolicy: "no-cache",
  });
  return res.data![field];
};

export const getShopInsights = (period: PeriodT) => run<ShopInsightsT>(GET_SHOP_INSIGHTS, "shopInsights", period);
export const getShopTraffic = (period: PeriodT) => run<ShopTrafficT>(GET_SHOP_TRAFFIC, "shopTraffic", period);
export const getMySales = (period: PeriodT) => run<MySalesT>(GET_MY_SALES, "mySales", period);
