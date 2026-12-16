# Voice Typing

## Rules

- Burmese audio stays in the browser; English audio goes to Google via Chrome (#audio-routing-by-language)
- Burmese model writes no punctuation; expect unpunctuated text (#model-output-has-no-punctuation)
- Files under /speech/* are cached one year; new models need new file names (#speech-files-are-versioned)
- Chose the 4-bit Burmese model over the full model for size (#4-bit-burmese-model-over-full-model)

## Audio routing by language

_Architecture_

Burmese runs in a Web Worker with freococo/myanmar_asr (ONNX export thura2, rev e5041e6); audio never leaves the computer. English uses browser SpeechRecognition, and Chrome sends its audio to Google, so do not call voice typing fully local. Spec: docs/specs/voice-typing.md#architecture.

## Model output has no punctuation

_Architecture_

The Burmese model writes no punctuation, so dictated Burmese text arrives without commas or full stops. Spec: docs/specs/voice-typing.md#edge-cases.

## Speech files are versioned

_Convention_

/speech/* is served with a one-year cache (src: handoff payload, 2026-12-16). Replacing a model under the same file name leaves browsers on the old file. Give every new model a new file name. Spec: docs/specs/voice-typing.md#decisions.

## 4-bit Burmese model over full model

_Decision_

Chose the 4-bit file (22 MB) over the full model (78 MB). Cost: character error rate 14.3% vs 13.4% on 10 FLEURS Burmese clips (src: handoff payload, 2026-12-16). Export recipe and sha256: docs/specs/voice-typing.md#architecture.
