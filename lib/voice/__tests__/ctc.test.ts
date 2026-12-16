import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeIds, tokensById } from "../ctc.ts";

const tokens = tokensById({ "<blank>": 0, "<unk>": 1, က: 2, ခ: 3 });

test("repeated frames are one token", () => {
  assert.equal(decodeIds([2, 2, 2, 3, 3], tokens), "ကခ");
});

test("a blank between two equal ids keeps both", () => {
  assert.equal(decodeIds([0, 2, 0, 2, 0], tokens), "ကက");
});

test("unknown is dropped but still separates", () => {
  assert.equal(decodeIds([1, 2, 1, 1, 2, 3], tokens), "ကကခ");
});

test("reads the int64 ids the model returns, and silence is empty text", () => {
  assert.equal(decodeIds(BigInt64Array.from([0n, 3n, 3n, 0n]), tokens), "ခ");
  assert.equal(decodeIds([0, 0, 0], tokens), "");
});
