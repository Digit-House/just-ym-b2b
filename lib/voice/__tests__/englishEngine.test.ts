import assert from "node:assert/strict";
import { test } from "node:test";
import { englishEngine, type SpeechRecognizer } from "../englishEngine.ts";
import { fakeTarget, settle, setup } from "./fakes.ts";

type Word = { text: string; final: boolean };

class FakeRecognizer implements SpeechRecognizer {
  lang = "";
  continuous = false;
  interimResults = false;
  onstart: SpeechRecognizer["onstart"] = null;
  onresult: SpeechRecognizer["onresult"] = null;
  onerror: SpeechRecognizer["onerror"] = null;
  onend: SpeechRecognizer["onend"] = null;
  aborted = false;
  onStop = () => this.onend?.();
  start() {}
  stop() {
    this.onStop();
  }
  abort() {
    this.aborted = true;
  }
  hear(...words: Word[]) {
    const results = words.map(({ text, final }) => Object.assign([{ transcript: text, confidence: 1 }], { isFinal: final }));
    this.onresult?.({ resultIndex: 0, results: results as unknown as SpeechRecognitionResultList }); // list type has item()
  }
}

function english() {
  const opened: FakeRecognizer[] = [];
  const start = englishEngine(() => {
    const recognizer = new FakeRecognizer();
    opened.push(recognizer);
    return recognizer;
  });
  return { opened, ...setup({ en: start }) };
}

test("writes final results only and shows the others as interim", async () => {
  const { opened, control, state } = english();
  const field = fakeTarget("title", "Gate");
  void control.start(field, "en");
  const [first] = opened;
  assert.deepEqual([first.lang, first.continuous, first.interimResults], ["en-US", true, true]);
  assert.equal(state().phase, "loading");
  first.onstart?.();
  await settle();
  first.hear({ text: "opens at", final: false });
  assert.deepEqual([field.text, state().interim], ["Gate", "opens at"]);
  first.hear({ text: "opens at nine", final: true }, { text: " and", final: false });
  assert.deepEqual([field.text, state().interim], ["Gate opens at nine", "and"]);
});

test("stop waits for the last final result", async () => {
  const { opened, control, state } = english();
  const field = fakeTarget("title");
  void control.start(field, "en");
  opened[0].onstart?.();
  await settle();
  opened[0].onStop = () => {
    opened[0].hear({ text: "last words", final: true });
    opened[0].onend?.();
  };
  await control.stop();
  assert.equal(field.text, "last words");
  assert.equal(state().phase, "idle");
});

test("starts again when the browser ends the session, and gives up when it keeps failing", async () => {
  const { opened, control, state } = english();
  void control.start(fakeTarget("title"), "en");
  opened[0].onstart?.();
  await settle();
  for (let round = 0; round < 10; round++) {
    opened.at(-1)!.onstart?.();
    opened.at(-1)!.hear({ text: "word", final: true });
    opened.at(-1)!.onend?.();
  }
  assert.equal(opened.length, 11);
  assert.equal(state().phase, "listening");

  for (let round = 0; round < 50; round++) opened.at(-1)!.onend?.();
  await settle();
  assert.ok(opened.length <= 17, `${opened.length} sessions`);
  assert.deepEqual([state().phase, state().error?.code], ["idle", "recognition"]);
});

test("a refused microphone ends at once, silence does not", async () => {
  const { opened, control, state } = english();
  void control.start(fakeTarget("title"), "en");
  opened[0].onerror?.({ error: "not-allowed" });
  opened[0].onend?.();
  await settle();
  assert.deepEqual([state().phase, state().error?.code, opened.length], ["idle", "mic-denied", 1]);

  void control.start(fakeTarget("title"), "en");
  opened[1].onstart?.();
  await settle();
  opened[1].onerror?.({ error: "no-speech" });
  opened[1].onend?.();
  assert.equal(opened.length, 3);
  assert.equal(state().phase, "listening");
  control.cancel();
  assert.ok(opened[2].aborted);
});

test("the engine itself rejects when it is aborted before the browser is listening", async () => {
  const abort = new AbortController();
  const recognizer = new FakeRecognizer();
  const ignore = () => {};
  const events = { progress: ignore, phrase: ignore, interim: ignore, level: ignore, speech: ignore, lost: ignore };
  const started = englishEngine(() => recognizer)(events, abort.signal);
  abort.abort();
  await assert.rejects(started, { name: "AbortError" });
  assert.ok(recognizer.aborted);
});

test("start settles when it is cancelled, stopped or replaced before the browser is listening", async () => {
  const { opened, control, my, state } = english();
  const cancelled = control.start(fakeTarget("title"), "en");
  control.cancel();
  await cancelled;
  const stopped = control.start(fakeTarget("title"), "en");
  await control.stop();
  await stopped;
  const replaced = control.start(fakeTarget("title"), "en");
  const switched = control.switchLang("my");
  await replaced;
  my.runs[0].listen();
  await switched;
  assert.ok(opened.every((recognizer) => recognizer.aborted));
  assert.deepEqual([opened.length, state().phase, state().lang], [3, "listening", "my"]);
});

test("a browser that never sends end after stop does not hang", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { opened, control, state } = english();
  void control.start(fakeTarget("title"), "en");
  opened[0].onstart?.();
  await settle();
  opened[0].onStop = () => {};
  const stopped = control.stop();
  t.mock.timers.tick(3_000);
  await stopped;
  assert.equal(state().phase, "idle");
  assert.ok(opened[0].aborted);
});
