import { afterEach } from "node:test";
import { createDictationControl, IDLE_STATE, type Engine, type EngineEvents, type StartEngine } from "../session.ts";
import type { DictationState, VoiceTarget } from "../types.ts";

export function fakeTarget(id: string, text = "") {
  const target = {
    id,
    text,
    alive: true,
    before: () => target.text,
    insert: (added: string) => void (target.text += added),
    isAlive: () => target.alive,
  };
  return target satisfies VoiceTarget;
}

export interface FakeRun {
  events: EngineEvents;
  signal: AbortSignal;
  listen(): void;
  fail(error: unknown): void;
  /** Text the engine still hands over when it is stopped. */
  lastPhrase: string;
  /** Set it to hold stop() until it resolves. */
  stopGate: Promise<void>;
}

/** An engine driven by the test. */
export function fakeEngine() {
  const runs: FakeRun[] = [];
  const start: StartEngine = (events, signal) =>
    new Promise<Engine>((resolve, reject) => {
      const run: FakeRun = {
        events,
        signal,
        lastPhrase: "",
        stopGate: Promise.resolve(),
        listen: () =>
          resolve({
            async stop() {
              await run.stopGate;
              events.phrase(run.lastPhrase);
            },
          }),
        fail: reject,
      };
      runs.push(run);
    });
  return { runs, start };
}

const controls: { cancel(): void }[] = [];

// A session that is still listening holds the process open until its auto-stop.
afterEach(() => {
  for (const control of controls.splice(0)) control.cancel();
});

export function setup(engines: Partial<{ en: StartEngine; my: StartEngine }> = {}) {
  const en = fakeEngine();
  const my = fakeEngine();
  let state: DictationState = IDLE_STATE;
  const control = createDictationControl(
    (patch) => {
      state = { ...state, ...patch };
    },
    { en: en.start, my: my.start, ...engines },
  );
  controls.push(control);
  return { control, en, my, state: () => state };
}

/** Lets every promise that is ready run. */
export const settle = () => new Promise<void>((resolve) => setImmediate(resolve));
