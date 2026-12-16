export const SAMPLE_RATE = 16_000;

const FRAME_SAMPLES = 320;
const frames = (seconds: number) => Math.round((seconds * SAMPLE_RATE) / FRAME_SAMPLES);

const PRE_ROLL = frames(0.3);
const END_SILENCE = frames(0.8);
/** Shorter sounds are clicks, not words. */
const MIN_VOICE = frames(0.12);
const MAX_PHRASE = frames(20);
const CUT_WINDOW = frames(3);
const CUT_SMOOTHING = 2;

const VOICE_THRESHOLD = 0.006;
/** Voice must be this many times louder than the background. */
const VOICE_OVER_NOISE = 3;
const NOISE_BLOCK = frames(0.5);
const NOISE_BLOCKS = 6;

interface Frame {
  samples: Float32Array;
  rms: number;
}

export const rootMeanSquare = (samples: Float32Array): number =>
  samples.length === 0 ? 0 : Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);

/** Speech dips to the background level between syllables, so the quietest frame of the last 3 s is the noise floor. */
function createVoiceThreshold(): (rms: number) => number {
  const minima = new Array<number>(NOISE_BLOCKS).fill(VOICE_THRESHOLD / VOICE_OVER_NOISE);
  let blockMinimum = Infinity;
  let blockFrames = 0;
  return (rms) => {
    blockMinimum = Math.min(blockMinimum, rms);
    const floor = Math.min(blockMinimum, ...minima);
    if (++blockFrames === NOISE_BLOCK) {
      minima.shift();
      minima.push(blockMinimum);
      blockMinimum = Infinity;
      blockFrames = 0;
    }
    return Math.max(VOICE_THRESHOLD, floor * VOICE_OVER_NOISE);
  };
}

function joinFrames(list: Frame[], rest: Float32Array = new Float32Array(0)): Float32Array {
  const joined = new Float32Array(list.reduce((sum, frame) => sum + frame.samples.length, rest.length));
  let offset = 0;
  for (const { samples } of list) {
    joined.set(samples, offset);
    offset += samples.length;
  }
  joined.set(rest, offset);
  return joined;
}

/** Index of the quietest moment in the last few seconds, so a forced cut rarely splits a word. */
function quietestCut(list: Frame[]): number {
  let best = list.length - 1;
  let bestEnergy = Infinity;
  for (let i = list.length - CUT_WINDOW; i < list.length - CUT_SMOOTHING; i++) {
    let energy = 0;
    for (let k = i - CUT_SMOOTHING; k <= i + CUT_SMOOTHING; k++) energy += list[k].rms;
    if (energy < bestEnergy) {
      bestEnergy = energy;
      best = i;
    }
  }
  return best;
}

export interface Segmenter {
  /** Takes 16 kHz mono samples. True while somebody is speaking. */
  push(samples: Float32Array): boolean;
  /** Ends the phrase that is still open. */
  flush(): void;
}

/** Splits live audio into phrases at pauses. */
export function createSegmenter(onPhrase: (samples: Float32Array) => void): Segmenter {
  let thresholdFor = createVoiceThreshold();
  let threshold = VOICE_THRESHOLD;
  let partial = new Float32Array(0);
  let open: Frame[] = [];
  let speaking = false;
  let voiced = 0;
  let silent = 0;

  // Checked again with the newest threshold: a noise that just started looks like voice until the floor catches up.
  const emit = (list: Frame[], rest?: Float32Array) => {
    if (list.filter((frame) => frame.rms > threshold).length >= MIN_VOICE) onPhrase(joinFrames(list, rest));
  };

  const addFrame = (frame: Frame) => {
    threshold = thresholdFor(frame.rms);
    const voice = frame.rms > threshold;
    open.push(frame);

    if (!speaking && !voice) {
      if (open.length > PRE_ROLL) open.shift();
      return;
    }
    speaking = true;
    if (voice) {
      voiced++;
      silent = 0;
    } else {
      silent++;
    }

    if (silent >= END_SILENCE) {
      const tail = open.splice(-PRE_ROLL);
      emit(open);
      open = tail;
      speaking = false;
      voiced = 0;
      silent = 0;
    } else if (open.length >= MAX_PHRASE) {
      emit(open.splice(0, quietestCut(open)));
      voiced = open.filter((item) => item.rms > threshold).length;
    }
  };

  return {
    push(samples) {
      const input = joinFrames([{ samples: partial, rms: 0 }], samples);
      let offset = 0;
      for (; offset + FRAME_SAMPLES <= input.length; offset += FRAME_SAMPLES) {
        const frame = input.slice(offset, offset + FRAME_SAMPLES);
        addFrame({ samples: frame, rms: rootMeanSquare(frame) });
      }
      partial = input.slice(offset);
      return voiced >= MIN_VOICE;
    },
    flush() {
      if (speaking) emit(open, partial);
      thresholdFor = createVoiceThreshold();
      threshold = VOICE_THRESHOLD;
      partial = new Float32Array(0);
      open = [];
      speaking = false;
      voiced = 0;
      silent = 0;
    },
  };
}
