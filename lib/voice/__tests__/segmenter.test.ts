import assert from "node:assert/strict";
import { test } from "node:test";
import { createSegmenter, SAMPLE_RATE } from "../segmenter.ts";
import { concat, noise, speech } from "./audio.ts";

const seconds = (samples: Float32Array) => samples.length / SAMPLE_RATE;

function segment(audio: Float32Array): Float32Array[] {
  const phrases: Float32Array[] = [];
  const segmenter = createSegmenter((phrase) => phrases.push(phrase));
  for (let i = 0; i < audio.length; i += 512) segmenter.push(audio.subarray(i, i + 512));
  segmenter.flush();
  return phrases;
}

/** Where the phrase starts in the audio, or -1. */
function positionIn(audio: Float32Array, phrase: Float32Array): number {
  for (let start = 0; start + phrase.length <= audio.length; start++) {
    let k = 0;
    while (k < phrase.length && audio[start + k] === phrase[k]) k++;
    if (k === phrase.length) return start;
  }
  return -1;
}

test("1 s of silence splits two phrases, and both keep their first and last sound", () => {
  const audio = concat(noise(1, 0.001), speech(2), noise(1, 0.001), speech(3), noise(1, 0.001));
  const phrases = segment(audio);
  assert.equal(phrases.length, 2);
  const [first, second] = phrases.map((phrase) => positionIn(audio, phrase) / SAMPLE_RATE);
  assert.ok(first >= 0.6 && first <= 1, `first starts at ${first}`);
  assert.ok(first + seconds(phrases[0]) >= 3);
  assert.ok(second >= first + seconds(phrases[0]) && second <= 4, `second starts at ${second}`);
  assert.ok(second + seconds(phrases[1]) >= 7);
});

test("a short pause between words does not split a phrase", () => {
  assert.equal(segment(concat(speech(1), noise(0.5, 0.001), speech(1))).length, 1);
});

test("25 s of speech is cut under 20.5 s and loses no sample", () => {
  const audio = speech(25);
  const phrases = segment(audio);
  assert.ok(phrases.length >= 2);
  for (const phrase of phrases) assert.ok(seconds(phrase) < 20.5, `${seconds(phrase)} s`);
  assert.deepEqual(concat(...phrases), audio);
});

test("the forced cut is made in the quiet gap, not in a word", () => {
  const gapStart = 18;
  const [phrase] = segment(concat(speech(gapStart), noise(0.4, 0.001), speech(6)));
  const cut = seconds(phrase);
  assert.ok(cut > gapStart && cut < gapStart + 0.4, `cut at ${cut}`);
});

test("silence, steady noise and clicks give no phrase", () => {
  assert.equal(segment(speech(1)).length, 1);
  assert.equal(segment(new Float32Array(10 * SAMPLE_RATE)).length, 0);
  assert.equal(segment(noise(10, 0.004)).length, 0);
  assert.equal(segment(noise(10, 0.05)).length, 0);
  assert.equal(segment(concat(noise(1, 0.001), noise(0.04, 0.5), noise(2, 0.001))).length, 0);
});

test("speech is heard over a noisy room", () => {
  const audio = noise(10, 0.02);
  speech(2).forEach((sample, i) => (audio[5 * SAMPLE_RATE + i] += sample));
  const phrases = segment(audio);
  assert.equal(phrases.length, 1);
  assert.ok(seconds(phrases[0]) >= 2 && seconds(phrases[0]) < 4);
});
