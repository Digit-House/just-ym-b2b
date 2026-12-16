import { voiceErrorCode } from "./errors.ts";
import { createSegmenter, rootMeanSquare, SAMPLE_RATE } from "./segmenter.ts";
import type { StartEngine } from "./session.ts";
import type { VoiceErrorCode } from "./types.ts";

const LEVELS_PER_SECOND = 14;
const QUIET_DB = -56;
const LOUD_DB = -12;

export interface Microphone {
  /** Hands over the audio that is still on its way, then closes the microphone. */
  stop(): Promise<void>;
}

interface BurmeseParts {
  loadModel(onProgress: (fraction: number) => void): Promise<void>;
  transcribe(samples: Float32Array): Promise<string>;
  openMicrophone(
    onSamples: (samples: Float32Array) => void,
    onLost: (code: VoiceErrorCode) => void,
    signal: AbortSignal,
  ): Promise<Microphone>;
}

const meterLevel = (rms: number) =>
  Math.min(1, Math.max(0, (20 * Math.log10(Math.max(rms, 1e-6)) - QUIET_DB) / (LOUD_DB - QUIET_DB)));

export const burmeseEngine =
  ({ loadModel, transcribe, openMicrophone }: BurmeseParts): StartEngine =>
  async (events, signal) => {
    await loadModel(events.progress);
    signal.throwIfAborted();

    // Phrases wait for each other, so text is written in the order it was spoken.
    let queue = Promise.resolve();
    const segmenter = createSegmenter((samples) => {
      queue = queue.then(async () => {
        if (signal.aborted) return;
        const text = await transcribe(samples);
        if (!signal.aborted) events.phrase(text);
      });
      queue.catch((error) => events.lost(voiceErrorCode(error)));
    });

    let peak = 0;
    let measured = 0;
    const onSamples = (samples: Float32Array) => {
      if (segmenter.push(samples)) events.speech(samples.length / SAMPLE_RATE);
      peak = Math.max(peak, rootMeanSquare(samples));
      measured += samples.length;
      if (measured < SAMPLE_RATE / LEVELS_PER_SECOND) return;
      events.level(meterLevel(peak));
      peak = 0;
      measured = 0;
    };

    const microphone = await openMicrophone(onSamples, events.lost, signal);
    return {
      async stop() {
        await microphone.stop();
        segmenter.flush();
        await queue;
      },
    };
  };
