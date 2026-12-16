import type { WorkerReply, WorkerRequest } from "./burmese.worker.ts";
import { VoiceError } from "./errors.ts";
import type { VoiceErrorCode } from "./types.ts";

/** A 20 s phrase takes about 1 s on a fast computer. */
const PHRASE_TIMEOUT_MS = 15_000;

interface Waiting {
  isPhrase: boolean;
  resolve(text: string): void;
  reject(error: VoiceError): void;
}

// The worker and its model stay for the life of the page, so the next dictation starts at once.
let worker: Worker | null = null;
let loaded: Promise<string> | null = null;
let waiting: Waiting[] = [];
let reportProgress: (fraction: number) => void = () => {};
let phraseTimer: ReturnType<typeof setTimeout> | undefined;

/** The worker answers in order, so the first request in the list is the one it is working on now. */
function timeFirstRequest() {
  clearTimeout(phraseTimer);
  if (!waiting[0]?.isPhrase) return;
  phraseTimer = setTimeout(() => discardWorker("recognition", "no answer in time"), PHRASE_TIMEOUT_MS);
}

/** Throws the worker away, so that the next dictation starts with a fresh one. */
function discardWorker(code: VoiceErrorCode, detail?: string) {
  console.warn("Burmese voice model stopped", code, detail ?? "");
  worker?.terminate();
  worker = null;
  loaded = null;
  const unanswered = waiting;
  waiting = [];
  clearTimeout(phraseTimer);
  for (const { reject } of unanswered) reject(new VoiceError(code, detail));
}

function startWorker(): Worker {
  const started = new Worker(new URL("./burmese.worker.ts", import.meta.url), { type: "module" });
  started.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
    if (data.type === "progress") reportProgress(data.fraction);
    else if (data.type === "failed") discardWorker(data.code, data.detail);
    else {
      waiting.shift()?.resolve(data.text);
      timeFirstRequest();
    }
  };
  started.onerror = (event) => discardWorker("model-load", event.message);
  return started;
}

function ask(request: WorkerRequest, transfer: Transferable[] = []): Promise<string> {
  const active = (worker ??= startWorker());
  return new Promise((resolve, reject) => {
    waiting.push({ isPhrase: request.type === "transcribe", resolve, reject });
    if (waiting.length === 1) timeFirstRequest();
    active.postMessage(request, transfer);
  });
}

/** Downloads and starts the model once; later calls share it. */
export async function loadModel(onProgress: (fraction: number) => void): Promise<void> {
  reportProgress = onProgress;
  await (loaded ??= ask({ type: "load" }));
}

/** Takes one phrase of 16 kHz audio. Its buffer moves to the worker. */
export const transcribe = (samples: Float32Array): Promise<string> =>
  ask({ type: "transcribe", samples }, [samples.buffer]);
