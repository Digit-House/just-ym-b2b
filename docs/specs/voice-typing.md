# Voice Typing

Status: built 2026-12-16, uncommitted, not deployed (src: handoff payload, 2026-12-16).

## Alignment card

| ID | Requirement | Result |
|---|---|---|
| N1 | Never: Burmese audio leaves the computer | pass (recognition runs in a worker; only model files are fetched) |
| N2 | Never: mic on number fields or postal code | pass (diff read) |
| N3 | Never: change to fields without the prop | pass (browser test: same HTML as before) |
| N4 | Never: Save drops words still being recognized | pass (browser test, both edit pages, stub recognizer) |
| R1 | Burmese speech on a `_mm` field gives Burmese text | pass (headless Chrome, recorded clips as microphone); CER in Risks & checks |
| R2 | English speech uses browser SpeechRecognition | pass with a stub; real Google speech not tested |
| R3 | Removing a list row mid-dictation cancels its session | pass (browser test) |

### State matrix (dictation session)

Phases: `idle`, `loading`, `listening`, `finishing` (`lib/voice/types.ts`).

| Event | Result |
|---|---|
| Dictation starts on an opted-in field | Engine chosen by language (see Architecture) |
| Dictation starts on number or postal field | No mic offered |
| Save while dictating | Waits for last words, then saves |
| List row removed while dictating | Session cancels |

## Architecture

- Burmese model: `freococo/myanmar_asr`, the model MBoard uses (src: handoff payload, 2026-12-16).
- Burmese ONNX export: thura2, rev `e5041e6` (src: handoff payload, 2026-12-16).
- Burmese runs in a Web Worker in the browser (src: handoff payload, 2026-12-16).
- Shipped file: `public/speech/freococo-e5041e6-q4.onnx` (22 MB) and `freococo-e5041e6-vocab.json`.
- English: browser `SpeechRecognition` (src: handoff payload, 2026-12-16).
- Code: `lib/voice/{types,session,dictation,burmeseModel,segmenter,englishEngine}.ts`, `components/voice/*` (src: handoff payload, 2026-12-16).
- Language comes from the `_mm` suffix (src: handoff payload, 2026-12-16).
- Shared fields take `voiceLang` and `voice` props; off by default (src: handoff payload, 2026-12-16).

### 4-bit model build

- Step 1: ONNX export under onnxruntime 1.24.2 with graph optimization `ORT_ENABLE_EXTENDED` (src: handoff payload, 2026-12-16).
- Step 2: `MatMulNBitsQuantizer` with bits=4, block_size=32, asymmetric (src: handoff payload, 2026-12-16).
- Output sha256: `9fac7bb5258b3859a219da3076d096ed37d8caf3cc0f2ccd569ab15a45e6156e` (src: handoff payload, 2026-12-16).

## Core Flows

1. User starts dictation on an opted-in field; language picks the engine.
2. Recognized text fills the field.
3. Save and list-row removal during dictation follow the State matrix.

## Edge Cases

- Number fields and postal code have no mic (src: handoff payload, 2026-12-16).
- Model writes no punctuation; Burmese output arrives unpunctuated (src: handoff payload, 2026-12-16).
- English audio goes to Google through Chrome; Burmese audio does not (src: handoff payload, 2026-12-16).
- `/speech/*` is cached one year, so browsers keep an old model under the same name (src: handoff payload, 2026-12-16).
- List keys are indexes, so row removal cancels the session (src: handoff payload, 2026-12-16).

## Risks & checks

Format: risk → check run → result.

- Burmese 4-bit accuracy loss → CER on 10 FLEURS Burmese clips (152 s) → 14.3% 4-bit (22 MB) vs 13.4% full (78 MB) (src: handoff payload, 2026-12-16). Pass threshold not in handoff (unverified).
- Stale model cached under old name → no check run → unverified.
- Save drops final words → browser test on both edit pages → pass.
- Row removal leaves a stale session → browser test → pass.
- English audio assumed local → Chrome behavior stated in handoff, not tested → see Edge Cases.

## Decisions

- 4-bit over full model: costs 0.9 CER points (14.3% vs 13.4%) for 56 MB less download (src: handoff payload, 2026-12-16).
- English uses browser SpeechRecognition (user decision 2026-12-16): free, no download; the Burmese model knows no English.
- Voice off by default; fields opt in through props (src: handoff payload, 2026-12-16).
- Model file names are versioned; a new model needs a new file name (src: handoff payload, 2026-12-16).

## Autonomous UX Polish

- None recorded in handoff (unverified).
