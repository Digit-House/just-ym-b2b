import { SAMPLE_RATE } from "../segmenter.ts";

/** Repeatable noise in -level..level, so that tests never depend on luck. */
export function noise(seconds: number, level: number): Float32Array {
  let seed = 7;
  return Float32Array.from({ length: Math.round(seconds * SAMPLE_RATE) }, () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return level * (seed / 1_073_741_823.5 - 1);
  });
}

/** Noise that swings between quiet and loud every 0.1 s, like a fan or a machine. */
export const pulsingNoise = (seconds: number): Float32Array =>
  noise(seconds, 0.05).map((sample, i) => (Math.floor(i / (0.1 * SAMPLE_RATE)) % 2 === 0 ? sample : sample / 5));

/** A voice-like tone: syllables of 0.2 s with short dips between them. */
export const speech = (seconds: number): Float32Array =>
  noise(seconds, 0.001).map((background, i) => {
    const syllable = Math.max(0, Math.sin((Math.PI * i) / (0.2 * SAMPLE_RATE))) + 0.02;
    return background + 0.2 * syllable * Math.sin((2 * Math.PI * 220 * i) / SAMPLE_RATE);
  });

export const concat = (...parts: Float32Array[]): Float32Array => {
  const joined = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
};
