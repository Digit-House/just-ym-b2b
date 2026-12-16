import assert from "node:assert/strict";
import { test } from "node:test";
import type { WorkerReply, WorkerRequest } from "../burmese.worker.ts";
import { burmeseEngine } from "../burmeseEngine.ts";
import { loadModel, transcribe } from "../burmeseModel.ts";
import { speech } from "./audio.ts";
import { fakeTarget, settle, setup } from "./fakes.ts";

/** Loads at once; answers a phrase only when the test says so. */
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((event: { data: WorkerReply }) => void) | null = null;
  terminated = false;

  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(request: WorkerRequest) {
    if (request.type === "load") queueMicrotask(() => this.answer(""));
  }
  answer(text: string) {
    this.onmessage?.({ data: { type: "done", text } });
  }
  terminate() {
    this.terminated = true;
  }
}
Object.assign(globalThis, { Worker: FakeWorker });

test("a phrase has 15 s from when the worker starts it, not from when it was sent", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  await loadModel(() => {});
  const worker = FakeWorker.all.at(-1)!;
  const first = transcribe(new Float32Array(1));
  const second = transcribe(new Float32Array(1));
  const third = transcribe(new Float32Array(1));
  t.mock.timers.tick(14_000);
  worker.answer("one");
  t.mock.timers.tick(14_000);
  worker.answer("two");
  assert.deepEqual([await first, await second, worker.terminated], ["one", "two", false]);
  t.mock.timers.tick(15_000);
  await assert.rejects(third, { code: "recognition" });
  assert.ok(worker.terminated);
});

test("an idle worker is kept", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  await loadModel(() => {});
  const worker = FakeWorker.all.at(-1)!;
  const phrase = transcribe(new Float32Array(1));
  worker.answer("one");
  await phrase;
  t.mock.timers.tick(600_000);
  assert.equal(worker.terminated, false);
  await loadModel(() => {});
  assert.equal(FakeWorker.all.at(-1), worker);
});

test("stop ends with an error when the worker hangs, and the next start gets a new worker", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let send = (_samples: Float32Array) => {};
  const engine = burmeseEngine({
    loadModel,
    transcribe,
    openMicrophone: async (onSamples) => {
      send = onSamples;
      return { stop: async () => {} };
    },
  });
  const { control, state } = setup({ my: engine });
  const field = fakeTarget("title");
  await control.start(field, "my");
  const hung = FakeWorker.all.at(-1)!;
  send(speech(1));
  const stopped = control.stop();
  await settle();
  t.mock.timers.tick(14_999);
  await settle();
  assert.equal(state().phase, "finishing");
  t.mock.timers.tick(1);
  await stopped;
  assert.deepEqual([state().phase, state().error?.code, hung.terminated], ["idle", "recognition", true]);

  await control.start(field, "my");
  const fresh = FakeWorker.all.at(-1)!;
  assert.notEqual(fresh, hung);
  send(speech(1));
  const finished = control.stop();
  await settle();
  fresh.answer("text");
  await finished;
  assert.deepEqual([field.text, state().error], ["text", null]);
});
