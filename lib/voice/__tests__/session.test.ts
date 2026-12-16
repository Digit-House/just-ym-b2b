import assert from "node:assert/strict";
import { test } from "node:test";
import { burmeseEngine } from "../burmeseEngine.ts";
import { VoiceError } from "../errors.ts";
import { SAMPLE_RATE } from "../segmenter.ts";
import { IDLE_STATE } from "../session.ts";
import { noise, pulsingNoise, speech } from "./audio.ts";
import { fakeTarget, settle, setup } from "./fakes.ts";

test("loads, listens, writes phrases with a space between them, then goes idle", async () => {
  const { control, my, state } = setup();
  const field = fakeTarget("title");
  const started = control.start(field, "my");
  assert.deepEqual([state().phase, state().lang, state().targetId], ["loading", "my", "title"]);
  my.runs[0].events.progress(0.5);
  assert.equal(state().progress, 0.5);
  my.runs[0].listen();
  await started;
  assert.equal(state().phase, "listening");
  assert.equal(state().progress, null);
  assert.ok(state().startedAt);

  my.runs[0].events.phrase("တစ်");
  my.runs[0].events.phrase("  ");
  my.runs[0].lastPhrase = "နှစ်";
  const stopped = control.stop();
  assert.equal(state().phase, "finishing");
  await stopped;
  assert.equal(field.text, "တစ် နှစ်");
  assert.deepEqual(state(), IDLE_STATE);
  assert.ok(my.runs[0].signal.aborted, "the engine is released");
});

test("a second start first writes the last phrase to the old field", async () => {
  const { control, my, en, state } = setup();
  const [a, b] = [fakeTarget("a"), fakeTarget("b")];
  void control.start(a, "my");
  my.runs[0].listen();
  await settle();
  my.runs[0].lastPhrase = "old";
  let release = () => {};
  my.runs[0].stopGate = new Promise((resolve) => (release = resolve));

  void control.start(b, "en");
  await settle();
  assert.deepEqual([state().phase, state().targetId, en.runs.length], ["finishing", "a", 0]);
  release();
  await settle();
  assert.deepEqual([state().phase, state().targetId, state().lang], ["loading", "b", "en"]);
  en.runs[0].listen();
  await settle();
  en.runs[0].events.phrase("new");
  my.runs[0].events.phrase("too late");
  assert.deepEqual([a.text, b.text], ["old", "new"]);
});

test("of several starts in a row only the last one runs, and stop drops a waiting one", async () => {
  const { control, my } = setup();
  void control.start(fakeTarget("a"), "my");
  my.runs[0].listen();
  await settle();
  void control.start(fakeTarget("b"), "my");
  void control.start(fakeTarget("c"), "my");
  await settle();
  assert.equal(my.runs.length, 2);
  my.runs[1].listen();
  await settle();
  void control.start(fakeTarget("d"), "my");
  await control.stop();
  await settle();
  assert.equal(my.runs.length, 2);
});

test("cancel drops a late result and releases at once", async () => {
  const { control, my, state } = setup();
  const field = fakeTarget("title");
  void control.start(field, "my");
  my.runs[0].listen();
  await settle();
  control.cancel();
  assert.ok(my.runs[0].signal.aborted);
  my.runs[0].events.phrase("late");
  my.runs[0].events.level(1);
  my.runs[0].events.lost("recognition");
  await settle();
  assert.equal(field.text, "");
  assert.deepEqual(state(), IDLE_STATE);
});

test("stop while loading releases the engine, also when it becomes ready later", async () => {
  const { control, my, state } = setup();
  void control.start(fakeTarget("title"), "my");
  await control.stop();
  assert.ok(my.runs[0].signal.aborted);
  my.runs[0].listen();
  await settle();
  assert.deepEqual(state(), IDLE_STATE);
});

test("a field that is gone cancels with target-gone", async () => {
  const { control, my, state } = setup();
  const field = fakeTarget("title");
  void control.start(field, "my");
  my.runs[0].listen();
  await settle();
  field.alive = false;
  my.runs[0].events.phrase("text");
  assert.equal(field.text, "");
  assert.equal(state().phase, "idle");
  assert.equal(state().error?.code, "target-gone");
  assert.equal(state().error?.targetId, "title");
  assert.ok(my.runs[0].signal.aborted);
});

test("a start that fails sets the error; cancel and the next start clear it", async () => {
  const { control, my, state } = setup();
  const started = control.start(fakeTarget("title"), "my");
  my.runs[0].fail(new VoiceError("mic-denied"));
  await started;
  assert.deepEqual([state().phase, state().error?.code], ["idle", "mic-denied"]);
  assert.match(state().error?.message ?? "", /Allow the microphone/);
  control.cancel();
  assert.equal(state().error, null);
});

test("when listening breaks off, the heard words are written before the error", async () => {
  const { control, my, state } = setup();
  const field = fakeTarget("title");
  void control.start(field, "my");
  my.runs[0].listen();
  await settle();
  my.runs[0].lastPhrase = "heard";
  my.runs[0].events.lost("mic-missing");
  await settle();
  assert.equal(field.text, "heard");
  assert.deepEqual([state().phase, state().error?.code], ["idle", "mic-missing"]);
});

test("switchLang keeps the field; the same language changes nothing", async () => {
  const { control, my, en, state } = setup();
  void control.start(fakeTarget("title"), "my");
  my.runs[0].listen();
  await settle();
  await control.switchLang("my");
  assert.equal(my.runs.length, 1);
  void control.switchLang("en");
  await settle();
  assert.deepEqual([state().targetId, state().lang, en.runs.length], ["title", "en", 1]);
});

test("stops by itself 20 s after the last speech", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { control, my, state } = setup();
  void control.start(fakeTarget("title"), "my");
  my.runs[0].listen();
  await settle();
  t.mock.timers.tick(19_000);
  my.runs[0].events.speech(1);
  t.mock.timers.tick(19_000);
  assert.equal(state().phase, "listening");
  t.mock.timers.tick(1_000);
  await settle();
  assert.deepEqual(state(), IDLE_STATE);
});

/** The real Burmese engine with a fake microphone and recogniser. */
function burmese(transcribe: (samples: Float32Array) => Promise<string>) {
  const mic = { send: (_samples: Float32Array) => {}, open: 0 };
  const engine = burmeseEngine({
    loadModel: async () => {},
    transcribe,
    openMicrophone: async (onSamples, _onLost, signal) => {
      mic.send = onSamples;
      mic.open++;
      signal.addEventListener("abort", () => mic.open--);
      return { stop: async () => {} };
    },
  });
  return { mic, ...setup({ my: engine }) };
}

test("Burmese: phrases are written in spoken order and an open phrase is flushed by stop", async () => {
  const answers = ["one", "two", "three"];
  const { control, mic, state } = burmese(async () => {
    await settle();
    return answers.shift()!;
  });
  const field = fakeTarget("title");
  await control.start(field, "my");
  mic.send(speech(1));
  assert.ok(state().level > 0);
  mic.send(noise(1, 0.001));
  assert.equal(state().level, 0);
  mic.send(speech(1));
  mic.send(noise(1, 0.001));
  mic.send(speech(1));
  assert.equal(mic.open, 1);
  await control.stop();
  assert.equal(field.text, "one two three");
  assert.equal(mic.open, 0);
});

test("start settles on cancel even when the engine cannot answer, as with an open permission prompt", async () => {
  const { control, state } = setup({ my: () => new Promise(() => {}) });
  const started = control.start(fakeTarget("title"), "my");
  control.cancel();
  await started;
  assert.deepEqual(state(), IDLE_STATE);
});

/** Plays audio second by second, with the clock running along. Returns the second in which listening ended. */
async function play(audio: Float32Array, mic: { send(samples: Float32Array): void }, tick: () => void, isOn: () => boolean) {
  const seconds = audio.length / SAMPLE_RATE;
  for (let second = 0; second < seconds; second++) {
    mic.send(audio.slice(second * SAMPLE_RATE, (second + 1) * SAMPLE_RATE));
    tick();
    await settle();
    if (!isOn()) return second + 1;
  }
  return null;
}

test("Burmese: noise that sounds like speech but gives no text stops after 60 s", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { control, mic, state } = burmese(async () => "");
  await control.start(fakeTarget("title"), "my");
  const ended = await play(pulsingNoise(120), mic, () => t.mock.timers.tick(1_000), () => state().phase === "listening");
  assert.ok(ended !== null && ended >= 60 && ended <= 65, `ended after ${ended} s`);
  assert.deepEqual(state(), IDLE_STATE);
  assert.equal(mic.open, 0);
});

test("Burmese: long speech without a pause keeps going as long as it gives text", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { control, mic, state } = burmese(async () => "word");
  const field = fakeTarget("title");
  await control.start(field, "my");
  const ended = await play(speech(200), mic, () => t.mock.timers.tick(1_000), () => state().phase === "listening");
  assert.equal(ended, null);
  assert.ok(field.text.split(" ").length >= 9, field.text);
});

test("Burmese: cancel during recognition writes nothing, a failed phrase ends with an error", async () => {
  let answer: { resolve(text: string): void; reject(error: Error): void } | undefined;
  const { control, mic, state } = burmese(() => new Promise((resolve, reject) => (answer = { resolve, reject })));
  const field = fakeTarget("title");
  const speakOnce = async () => {
    await control.start(field, "my");
    mic.send(speech(1));
    mic.send(noise(1, 0.001));
    await settle();
  };
  await speakOnce();
  control.cancel();
  answer!.resolve("late");
  await settle();
  assert.equal(field.text, "");
  await speakOnce();
  answer!.reject(new Error("runtime"));
  await settle();
  assert.deepEqual([state().phase, state().error?.code, mic.open], ["idle", "recognition", 0]);
});
