const ZERO_CROSSINGS = 16;
/** Share of the new band that is kept; the rest is room for the filter to fall off before it folds back. */
const PASS_BAND = 0.92;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));

/** One low-pass filter (windowed sinc) per position an output sample can have between two input samples. */
function buildFilters(inputRate: number, outputRate: number, phases: number) {
  const cutoff = PASS_BAND * Math.min(1, outputRate / inputRate);
  const half = Math.ceil(ZERO_CROSSINGS / cutoff);
  const filters = Array.from({ length: phases }, (_, phase) => {
    const taps = Float32Array.from({ length: half * 2 }, (_, k) => {
      const distance = k - half + 1 - phase / phases;
      const hann = 0.5 + 0.5 * Math.cos((Math.PI * distance) / half);
      return sinc(cutoff * distance) * hann;
    });
    const gain = taps.reduce((sum, tap) => sum + tap, 0);
    return taps.map((tap) => tap / gain);
  });
  return { half, filters };
}

/** Streaming sample-rate converter: feed chunks of any size, get the matching output samples. */
export function createResampler(inputRate: number, outputRate: number): (chunk: Float32Array) => Float32Array {
  const divisor = gcd(inputRate, outputRate);
  const phases = outputRate / divisor;
  const step = inputRate / divisor;
  const { half, filters } = buildFilters(inputRate, outputRate, phases);

  let pending = new Float32Array(half - 1);
  let position = half - 1;
  let phase = 0;

  return (chunk) => {
    const input = new Float32Array(pending.length + chunk.length);
    input.set(pending);
    input.set(chunk, pending.length);

    const output: number[] = [];
    while (position + half < input.length) {
      const first = position - half + 1;
      const taps = filters[phase];
      let sum = 0;
      for (let k = 0; k < taps.length; k++) sum += input[first + k] * taps[k];
      output.push(sum);
      phase += step;
      position += Math.floor(phase / phases);
      phase %= phases;
    }

    const used = Math.min(position - half + 1, input.length);
    pending = input.slice(used);
    position -= used;
    return Float32Array.from(output);
  };
}
