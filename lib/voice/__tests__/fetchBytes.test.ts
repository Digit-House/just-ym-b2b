import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { fetchBytes } from "../fetchBytes.ts";

const body = (...chunks: number[]) =>
  new ReadableStream({
    start(controller) {
      for (const length of chunks) controller.enqueue(new Uint8Array(length).fill(length));
      controller.close();
    },
  });
const page = () => new Response("<!doctype html>", { headers: { "content-type": "text/html; charset=utf-8" } });

function answerWith(t: TestContext, ...answers: (() => Response)[]) {
  const caches: (RequestCache | undefined)[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    caches.push(init.cache);
    return answers[Math.min(caches.length, answers.length) - 1]();
  });
  return caches;
}

test("joins the stream and reports progress up to 1", async (t) => {
  answerWith(t, () => new Response(body(1, 3, 4)));
  const progress: number[] = [];
  const bytes = await fetchBytes("/file", { size: 8, onProgress: (fraction) => progress.push(fraction) });
  assert.deepEqual([...bytes], [1, 3, 3, 3, 4, 4, 4, 4]);
  assert.deepEqual(progress, [0.125, 0.5, 1]);
});

test("refuses a web page or a short file", async (t) => {
  answerWith(t, page);
  await assert.rejects(fetchBytes("/file"), { code: "model-load" });
  answerWith(t, () => new Response(body(7)));
  await assert.rejects(fetchBytes("/file", { size: 8 }), { code: "model-load" });
});

test("a wrong answer from the browser cache is replaced by a fresh one", async (t) => {
  const caches = answerWith(t, page, () => new Response(body(2)));
  assert.equal((await fetchBytes("/file")).length, 2);
  assert.deepEqual(caches, ["default", "reload"]);
});

test("a broken connection is a network error, with no second try", async (t) => {
  const caches = answerWith(t, () => {
    throw new TypeError("Failed to fetch");
  });
  await assert.rejects(fetchBytes("/file"), { code: "network" });
  assert.equal(caches.length, 1);
});
