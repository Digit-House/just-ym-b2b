import assert from "node:assert/strict";
import { test } from "node:test";
import { countryName, deviceName, leadName, referrerName, stepDrops } from "../dashboard.ts";
import { fitView, mapPoints, minZoomFor } from "../geo.ts";
import { homePage } from "../home.ts";
import { byMonth, fullMonth } from "../insights.ts";
import {
  bangkokToday,
  dayCount,
  fromDayKey,
  LIFETIME_FROM,
  parsePeriod,
  pickDay,
  rangeError,
  reportRange,
  toDayKey,
} from "../period.ts";

const TODAY = "2027-01-15";
const parse = (query: string) => parsePeriod(new URLSearchParams(query), TODAY);
const last30 = { preset: "30d", from: "2026-12-17", to: TODAY };

test("today is the Bangkok day", () => {
  assert.equal(bangkokToday(new Date("2026-12-31T16:59:59Z")), "2026-12-31");
  assert.equal(bangkokToday(new Date("2026-12-31T17:00:00Z")), "2027-01-01");
});

test("the four buttons", () => {
  assert.deepEqual(parse(""), last30);
  assert.deepEqual(parse("period=30d"), last30);
  assert.deepEqual(parse("period=7d"), { preset: "7d", from: "2027-01-09", to: TODAY });
  assert.deepEqual(parse("period=month"), { preset: "month", from: "2027-01-01", to: TODAY });
  assert.deepEqual(parse("period=lifetime"), { preset: "lifetime", from: LIFETIME_FROM, to: TODAY });
});

test("the lifetime chart adds days up per month", () => {
  const day = (d: string, orders: number, amount: number) => ({ day: d, orders, amount });
  assert.deepEqual(byMonth([day("2026-12-30", 1, 0.1), day("2026-12-31", 2, 0.2), day("2027-01-01", 0, 5)]), [
    day("2026-12-01", 3, 0.3),
    day("2027-01-01", 0, 5),
  ]);
  assert.deepEqual(byMonth([]), []);
  assert.equal(fullMonth("2026-12-01"), "December 2026");
});

test("old ?days= links still work", () => {
  assert.equal(parse("days=7").preset, "7d");
  assert.equal(parse("days=30").preset, "30d");
  const ninety = parse("days=90");
  assert.equal(ninety.preset, "custom");
  assert.equal(dayCount(ninety.from, ninety.to), 90);
});

test("a custom range, up to 366 days and never after today", () => {
  assert.deepEqual(parse("from=2027-01-01&to=2027-01-01"), { preset: "custom", from: "2027-01-01", to: "2027-01-01" });
  assert.equal(parse("from=2026-01-15&to=2027-01-15").preset, "custom");
  assert.equal(dayCount("2026-01-15", "2027-01-15"), 366);
  assert.equal(rangeError("2026-01-14", "2027-01-15", TODAY), "Pick at most 366 days.");
  assert.equal(rangeError("2027-01-15", "2027-01-16", TODAY), "Days after today cannot be picked.");
});

test("invalid address values fall back to 30 days", () => {
  for (const query of [
    "from=2027-01-10&to=2027-01-01",
    "from=2027-01-01",
    "to=2027-01-01",
    "from=2027-02-30&to=2027-03-01",
    "from=2026-02-30&to=2026-03-01",
    "from=1/1/2027&to=2027-01-02",
    "from=2026-01-14&to=2027-01-15",
    "from=2027-01-01&to=2027-01-16&period=7d",
    "period=year",
    "days=14",
  ]) assert.deepEqual(parse(query), last30, query);
});

test("two clicks make a range in either order, a third starts over", () => {
  const one = pickDay({}, "2027-01-10");
  assert.deepEqual(one, { from: "2027-01-10" });
  assert.deepEqual(pickDay(one, "2027-01-12"), { from: "2027-01-10", to: "2027-01-12" });
  assert.deepEqual(pickDay(one, "2027-01-05"), { from: "2027-01-05", to: "2027-01-10" });
  assert.deepEqual(pickDay({ from: "2027-01-05", to: "2027-01-10" }, "2027-01-02"), { from: "2027-01-02" });
});

test("a picked day is never shifted by the browser zone", () => {
  const before = process.env.TZ;
  for (const zone of ["Pacific/Auckland", "America/Los_Angeles", "Asia/Bangkok"]) {
    process.env.TZ = zone;
    assert.equal(toDayKey(new Date(2027, 0, 1)), "2027-01-01", zone);
    assert.equal(toDayKey(fromDayKey("2026-03-29")), "2026-03-29", zone);
  }
  if (before === undefined) delete process.env.TZ;
  else process.env.TZ = before;
});

test("the CSV covers whole Bangkok days", () => {
  assert.deepEqual(reportRange({ from: "2027-01-01", to: "2027-01-31" }), {
    fromDate: "2026-12-31T17:00:00.000Z",
    toDate: "2027-01-31T16:59:59.999Z",
  });
});

test("each user type gets its page", () => {
  assert.equal(homePage("OWNER"), "owner");
  assert.equal(homePage("RESELLER"), "reseller");
  assert.equal(homePage("CONTENT_EDITOR"), "editor");
  for (const type of ["USER", "ADMIN", "MANAGER", null, undefined]) assert.equal(homePage(type), "none");
});

test("drop between steps", () => {
  const steps = stepDrops([
    { step: "VISIT", visitors: 1000 },
    { step: "VIEW_TICKET", visitors: 250 },
    { step: "ADD_TO_CART", visitors: 250 },
    { step: "CHECKOUT", visitors: 0 },
    { step: "PAYMENT", visitors: 0 },
    { step: "PAID", visitors: 2 },
  ]);
  assert.deepEqual(steps.map((s) => s.lost), [null, "750 left here (75%)", null, "250 left here (100%)", null, null]);
  assert.deepEqual(steps.map((s) => s.share), [1, 0.25, 0.25, 0, 0, 0.002]);
  assert.equal(steps[1].name, "Viewed a ticket");
  assert.deepEqual(stepDrops([]), []);
});

const place = (city: string, lat: number | null, lng: number | null, views: number, orders = 0) => ({
  city,
  lat,
  lng,
  views,
  orders,
  revenue: 0,
});

test("only places with a position and a value are drawn, sized by the metric", () => {
  const places = [place("small", 1, 1, 25), place("none", null, null, 999), place("half", 1, null, 999), place("big", 2, 2, 100, 1)];
  const views = mapPoints(places, "views");
  assert.deepEqual(views.map((p) => [p.place.city, p.radius]), [["big", 24], ["small", 15]]);
  assert.deepEqual(mapPoints(places, "orders").map((p) => p.place.city), ["big"]);
  assert.deepEqual(mapPoints(places, "revenue"), []);
});

test("the map fits its points and never repeats the world", () => {
  const min = minZoomFor(1024, 360);
  assert.equal(min, 2);
  assert.deepEqual(fitView([], 1024, 360), { center: [20, 0], zoom: 2 });
  const one = fitView([{ lat: 13.75, lng: 100.5 }], 1024, 360);
  assert.equal(one.zoom, 8);
  assert.ok(Math.abs(one.center[0] - 13.75) < 1e-6 && Math.abs(one.center[1] - 100.5) < 1e-6);
  const wide = fitView([{ lat: 60, lng: -170 }, { lat: -40, lng: 170 }], 1024, 360);
  assert.equal(wide.zoom, 2);
});

test("plain names", () => {
  assert.deepEqual(["TH", "MM", "", "??"].map(countryName), ["Thailand", "Myanmar (Burma)", "Unknown", "??"]);
  assert.equal(deviceName("app"), "Mobile app");
  assert.equal(deviceName("unknown"), "Unknown");
  assert.equal(leadName("DAYS_31_PLUS"), "31 days or more");
  assert.equal(referrerName("$direct"), "Typed in or bookmarked");
  assert.equal(referrerName("google.com"), "google.com");
});
