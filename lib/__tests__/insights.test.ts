import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_SORT,
  change,
  fullDay,
  hasNoData,
  isOutdatedServer,
  nextSort,
  parseDays,
  paymentName,
  shortDay,
  shortNumber,
  sortProducts,
  viewedNotBought,
} from "../insights.ts";

test("?days= keeps 7, 30 and 90 and turns everything else into 30", () => {
  assert.deepEqual(["7", "30", "90"].map(parseDays), [7, 30, 90]);
  for (const raw of [null, "", "14", "-7", "7.0", "abc", "900"]) assert.equal(parseDays(raw), 30);
});

test("change against the previous period", () => {
  assert.deepEqual(change(0, 0), { kind: "same" });
  assert.deepEqual(change(5, 5), { kind: "same" });
  assert.deepEqual(change(3, 0), { kind: "new" });
  assert.deepEqual(change(0, 4), { kind: "down", percent: "100%" });
  assert.deepEqual(change(28800, 4500), { kind: "up", percent: "540%" });
  assert.deepEqual(change(3, 4), { kind: "down", percent: "25%" });
  assert.deepEqual(change(1001, 1000), { kind: "up", percent: "<1%" });
});

const row = (name: string, views: number, revenue: number, conversion: number | null) => ({
  name,
  views,
  orders: 0,
  revenue,
  conversion,
});
const rows = [row("low", 5, 100, null), row("seen", 90, 0, 0), row("best", 40, 900, 5), row("tie", 10, 0, 2)];
const names = (list: typeof rows) => list.map((r) => r.name);

test("default order is revenue, then views", () => {
  assert.deepEqual(names(sortProducts(rows, DEFAULT_SORT)), ["best", "low", "seen", "tie"]);
});

test("a missing conversion stays last in both directions", () => {
  assert.deepEqual(names(sortProducts(rows, { key: "conversion", desc: true })), ["best", "tie", "seen", "low"]);
  assert.deepEqual(names(sortProducts(rows, { key: "conversion", desc: false })), ["seen", "tie", "best", "low"]);
});

test("the sorted column flips, another one starts biggest first", () => {
  assert.deepEqual(nextSort(DEFAULT_SORT, "revenue"), { key: "revenue", desc: false });
  assert.deepEqual(nextSort({ key: "revenue", desc: false }, "views"), { key: "views", desc: true });
});

test("viewed but not bought starts at 50 views", () => {
  assert.equal(viewedNotBought({ views: 50, orders: 0 }), true);
  assert.equal(viewedNotBought({ views: 49, orders: 0 }), false);
  assert.equal(viewedNotBought({ views: 500, orders: 1 }), false);
});

test("payment names", () => {
  assert.deepEqual(["STRIPE", "AYAPAY", "UNKNOWN", "KBZ_PAY"].map(paymentName), [
    "Card (Stripe)",
    "AYA Pay",
    "Unknown",
    "Kbz Pay",
  ]);
});

test("days and axis numbers", () => {
  assert.equal(fullDay("2026-12-25"), "25 Dec 2026");
  assert.equal(shortDay("2027-01-01"), "1 Jan");
  assert.equal(shortNumber(12500), "12.5K");
  assert.equal(shortNumber(900), "900");
});

test("an outdated API is recognised from the message or the 400 body", () => {
  const text = 'Cannot query field "shopInsights" on type "Query".';
  assert.equal(isOutdatedServer(new Error(text)), true);
  assert.equal(isOutdatedServer(Object.assign(new Error("status code 400"), { bodyText: text })), true);
  assert.equal(isOutdatedServer(new Error("Failed to fetch")), false);
  assert.equal(isOutdatedServer(null), false);
});

test("no data only when nothing at all happened", () => {
  const empty = {
    current: { views: 0, orders: 0 },
    products: [],
    topSearches: [],
    missedSearches: [],
    payments: [],
  };
  assert.equal(hasNoData(empty), true);
  assert.equal(hasNoData({ ...empty, current: { views: 1, orders: 0 } }), false);
  assert.equal(hasNoData({ ...empty, payments: [{}] }), false);
});
