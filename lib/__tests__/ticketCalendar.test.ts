import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blockedKeys,
  dayStatus,
  firstOpenDay,
  initialRange,
  monthKeysBetween,
  stripStart,
} from "../ticketCalendar.ts";

const d = (day: number, month = 2) => new Date(2027, month, day);

test("first range is this and the next month, never a third", () => {
  const months = (day: Date) => monthKeysBetween(day, initialRange(day).to);
  assert.deepEqual(initialRange(d(10)).from, d(10));
  assert.deepEqual(months(d(1)), ["2027-03", "2027-04"]);
  assert.deepEqual(months(d(10)), ["2027-03", "2027-04"]);
  assert.deepEqual(months(d(31, 0)), ["2027-01", "2027-02"]);
});

test("starts the strip on the pick, but never runs into a month not loaded", () => {
  assert.deepEqual(stripStart(d(10), d(10)), d(10));
  assert.deepEqual(stripStart(d(10), d(29)), d(29));
  assert.deepEqual(stripStart(d(10), d(28, 3)), d(24, 3));
  assert.deepEqual(stripStart(d(10), d(12, 5)), d(12, 5));
  assert.deepEqual(stripStart(d(10), d(30, 5)), d(24, 5));
});

test("blockedDate wins over the API and works without it", () => {
  const blocked = blockedKeys([{ date: "2027-03-10" }, { date: "2027-03-12T16:00:00.000Z" }, { date: "bad" }]);
  const days = new Map([
    ["2027-03-10", "SOLD_OUT" as const],
    ["2027-03-11", "SOLD_OUT" as const],
  ]);
  assert.equal(dayStatus(d(10), blocked, days), "CLOSED");
  assert.equal(dayStatus(d(10), blocked, new Map()), "CLOSED");
  assert.equal(dayStatus(d(13), blocked, new Map()), "CLOSED");
  assert.equal(dayStatus(d(11), blocked, days), "SOLD_OUT");
  assert.equal(dayStatus(d(12), blocked, days), null);
  assert.equal(blockedKeys(null).size, 0);
});

test("finds the first day with no status, or none", () => {
  const from12 = (day: Date) => (day < d(12) ? ("CLOSED" as const) : null);
  assert.deepEqual(firstOpenDay(d(10), d(20), from12), d(12));
  assert.equal(firstOpenDay(d(10), d(11), from12), null);
});
