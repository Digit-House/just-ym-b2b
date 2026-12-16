import type { VoiceErrorCode } from "./types.ts";

export const VOICE_ERROR_MESSAGES: Record<VoiceErrorCode, string> = {
  "mic-denied": "Allow the microphone for this site in the browser, then try again.",
  "mic-missing": "No working microphone was found. Connect one, or close other apps that use it, then try again.",
  unsupported: "Voice typing does not work in this browser. Open this page in Chrome, then try again.",
  "model-load": "The Burmese voice model could not start. Reload the page, then try again.",
  network: "The connection failed. Check the internet, then try again.",
  recognition: "Voice typing stopped because of a problem. Try again.",
  "target-gone": "Voice typing stopped because the text field was closed. Open the field, then try again.",
};

export class VoiceError extends Error {
  readonly code: VoiceErrorCode;

  constructor(code: VoiceErrorCode, detail: string = code) {
    super(detail);
    this.name = "VoiceError";
    this.code = code;
  }
}

export const voiceErrorCode = (error: unknown, fallback: VoiceErrorCode = "recognition"): VoiceErrorCode =>
  error instanceof VoiceError ? error.code : fallback;
