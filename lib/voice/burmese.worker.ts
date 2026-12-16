import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { decodeIds, tokensById } from "./ctc.ts";
import { voiceErrorCode } from "./errors.ts";
import { fetchBytes } from "./fetchBytes.ts";
import { SAMPLE_RATE } from "./segmenter.ts";
import type { VoiceErrorCode } from "./types.ts";

const MODEL_URL = "/speech/freococo-e5041e6-q4.onnx";
const MODEL_BYTES = 21_924_830;
const VOCAB_URL = "/speech/freococo-e5041e6-vocab.json";
/** The model refuses audio under 0.45 s. */
const MIN_SAMPLES = 0.45 * SAMPLE_RATE;

/** Each request gets one "done" or "failed" reply, in the order the requests came. */
export type WorkerRequest = { type: "load" } | { type: "transcribe"; samples: Float32Array };
export type WorkerReply =
  | { type: "progress"; fraction: number }
  | { type: "done"; text: string }
  | { type: "failed"; code: VoiceErrorCode; detail: string };

let session: ort.InferenceSession;
let tokens: string[];

const reply = (message: WorkerReply) => postMessage(message);

async function load() {
  let reported = 0;
  const onProgress = (fraction: number) => {
    if (fraction - reported < 0.01 && fraction < 1) return;
    reported = fraction;
    reply({ type: "progress", fraction });
  };
  const [model, vocab, wasm] = await Promise.all([
    fetchBytes(MODEL_URL, { size: MODEL_BYTES, onProgress }),
    fetchBytes(VOCAB_URL),
    fetchBytes(wasmUrl),
  ]);
  tokens = tokensById(JSON.parse(new TextDecoder().decode(vocab)));
  // More threads need cross-origin isolation, which the host does not have.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  session = await ort.InferenceSession.create(model);
}

async function transcribe(samples: Float32Array): Promise<string> {
  const audio = new Float32Array(Math.max(samples.length, MIN_SAMPLES));
  audio.set(samples);
  const { ids } = await session.run({ audio: new ort.Tensor("float32", audio, [1, audio.length]) });
  return decodeIds(ids.data as BigInt64Array, tokens);
}

async function answer(request: WorkerRequest) {
  try {
    if (request.type === "load") {
      await load();
      reply({ type: "done", text: "" });
    } else {
      reply({ type: "done", text: await transcribe(request.samples) });
    }
  } catch (error) {
    const fallback = request.type === "load" ? "model-load" : "recognition";
    reply({ type: "failed", code: voiceErrorCode(error, fallback), detail: String(error) });
  }
}

// One at a time: the runtime cannot run the same model twice at once.
let queue = Promise.resolve();
addEventListener("message", ({ data }: MessageEvent<WorkerRequest>) => {
  queue = queue.then(() => answer(data));
});
