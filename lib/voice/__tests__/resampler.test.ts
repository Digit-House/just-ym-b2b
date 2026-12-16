import assert from "node:assert/strict";
import { test } from "node:test";
import { createResampler } from "../resampler.ts";
import { rootMeanSquare } from "../segmenter.ts";

const tone = (hertz: number, rate: number, seconds = 1) =>
  Float32Array.from({ length: rate * seconds }, (_, i) => Math.sin((2 * Math.PI * hertz * i) / rate));
/** The filter needs a few milliseconds to fill. */
const settled = (samples: Float32Array) => samples.subarray(400, samples.length - 400);

for (const rate of [44_100, 48_000]) {
  test(`${rate} Hz: a voice tone keeps its shape and length`, () => {
    const output = createResampler(rate, 16_000)(tone(1_000, rate));
    assert.ok(Math.abs(output.length - 16_000) <= 32, `length ${output.length}`);
    const error = settled(output).map((sample, i) => sample - Math.sin((2 * Math.PI * 1_000 * (i + 400)) / 16_000));
    assert.ok(rootMeanSquare(error) < 0.01, `error ${rootMeanSquare(error)}`);
  });

  test(`${rate} Hz: sound above 8 kHz is removed, not folded back`, () => {
    const input = tone(10_000, rate);
    assert.ok(rootMeanSquare(input) > 0.7);
    const left = rootMeanSquare(settled(createResampler(rate, 16_000)(input)));
    assert.ok(left < 0.007, `left ${left}`);
  });
}

test("chunk size does not change the result", () => {
  const input = tone(700, 44_100, 0.5);
  const whole = createResampler(44_100, 16_000)(input);
  const resample = createResampler(44_100, 16_000);
  const parts: number[] = [];
  for (let i = 0; i < input.length; i += 128) parts.push(...resample(input.subarray(i, i + 128)));
  assert.deepEqual(parts, [...whole]);
});
