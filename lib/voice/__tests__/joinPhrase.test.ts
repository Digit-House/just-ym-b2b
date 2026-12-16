import assert from "node:assert/strict";
import { test } from "node:test";
import { joinPhrase } from "../joinPhrase.ts";

test("adds one space after text, in both languages", () => {
  assert.equal(joinPhrase("Open daily", "from nine"), " from nine");
  assert.equal(joinPhrase("မင်္ဂလာပါ", "ခင်ဗျာ"), " ခင်ဗျာ");
  assert.equal(joinPhrase("ပါသည်။", "ခင်ဗျာ"), " ခင်ဗျာ");
  assert.equal(joinPhrase("(closed)", "today"), " today");
});

test("adds nothing at the start, after whitespace or after an opening bracket", () => {
  for (const before of ["", "Open ", "line\n", "a\u00a0", "(", "Price [", "{", "“"]) {
    assert.equal(joinPhrase(before, "text"), "text", JSON.stringify(before));
  }
});
