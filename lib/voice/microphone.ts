import type { Microphone } from "./burmeseEngine.ts";
import workletUrl from "./captureWorklet.js?url&no-inline";
import { VoiceError } from "./errors.ts";
import { createResampler } from "./resampler.ts";
import { SAMPLE_RATE } from "./segmenter.ts";
import type { VoiceErrorCode } from "./types.ts";

const FIRST_SOUND_TIMEOUT_MS = 5_000;
const FLUSH_TIMEOUT_MS = 500;

async function requestStream(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true },
    });
  } catch (error) {
    const denied = error instanceof DOMException && ["NotAllowedError", "SecurityError"].includes(error.name);
    throw new VoiceError(denied ? "mic-denied" : "mic-missing", String(error));
  }
}

function connect(stream: MediaStream, options?: AudioContextOptions) {
  const context = new AudioContext(options);
  try {
    return { context, source: context.createMediaStreamSource(stream) };
  } catch (error) {
    void context.close();
    throw error;
  }
}

/** Firefox cannot feed a 48 kHz microphone into a 16 kHz context; it gets its own rate and the resampler. */
function connectAtModelRate(stream: MediaStream) {
  try {
    return connect(stream, { sampleRate: SAMPLE_RATE });
  } catch {
    return connect(stream);
  }
}

/** Opens the microphone as 16 kHz mono. Resolves when sound arrives; aborting the signal closes it at once. */
export async function openMicrophone(
  onSamples: (samples: Float32Array) => void,
  onLost: (code: VoiceErrorCode) => void,
  signal: AbortSignal,
): Promise<Microphone> {
  const stream = await requestStream();
  let context: AudioContext | null = null;
  let node: AudioWorkletNode | null = null;

  const close = () => {
    signal.removeEventListener("abort", close);
    for (const track of stream.getTracks()) {
      track.onended = null;
      track.stop();
    }
    if (node) node.port.onmessage = null;
    if (context) {
      context.onstatechange = null;
      void context.close();
      context = null;
    }
  };
  signal.addEventListener("abort", close);

  try {
    signal.throwIfAborted();
    const { context: audio, source } = connectAtModelRate(stream);
    context = audio;
    await audio.audioWorklet.addModule(workletUrl);
    signal.throwIfAborted();

    const capture = new AudioWorkletNode(audio, "voice-capture", { channelCount: 1, channelCountMode: "explicit" });
    node = capture;
    const toModelRate = audio.sampleRate === SAMPLE_RATE ? null : createResampler(audio.sampleRate, SAMPLE_RATE);
    let onFlushed = () => {};
    const firstSound = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new VoiceError("mic-missing", "no sound arrived")), FIRST_SOUND_TIMEOUT_MS);
      capture.port.onmessage = ({ data }: MessageEvent<Float32Array | null>) => {
        if (!data) return onFlushed();
        clearTimeout(timer);
        resolve();
        onSamples(toModelRate ? toModelRate(data) : data);
      };
    });

    source.connect(capture);
    // A node is only processed when it leads to the speakers. This one writes no sound.
    capture.connect(audio.destination);
    void audio.resume();
    await firstSound;
    signal.throwIfAborted();

    for (const track of stream.getTracks()) track.onended = () => onLost("mic-missing");
    audio.onstatechange = () => {
      if (audio.state !== "running") onLost("mic-missing");
    };
    return {
      async stop() {
        await new Promise<void>((resolve) => {
          // An interrupted context does not answer.
          const timer = setTimeout(resolve, FLUSH_TIMEOUT_MS);
          onFlushed = () => {
            clearTimeout(timer);
            resolve();
          };
          capture.port.postMessage("flush");
        });
        close();
      },
    };
  } catch (error) {
    close();
    throw error;
  }
}
