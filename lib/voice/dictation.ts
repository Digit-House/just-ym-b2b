import { create } from "zustand";
import { burmeseEngine } from "./burmeseEngine.ts";
import { loadModel, transcribe } from "./burmeseModel.ts";
import { englishEngine, type SpeechRecognizer } from "./englishEngine.ts";
import { VoiceError } from "./errors.ts";
import { openMicrophone } from "./microphone.ts";
import { createDictationControl, IDLE_STATE, type StartEngine } from "./session.ts";
import type { DictationState, VoiceLang } from "./types.ts";

type RecognizerClass = new () => SpeechRecognizer;

const recognizerClass = (): RecognizerClass | undefined => {
  const browser = window as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
};

export function isLangSupported(lang: VoiceLang): boolean {
  if (lang === "en") return recognizerClass() !== undefined;
  // mediaDevices is missing on pages that are not served over HTTPS.
  return (
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof AudioWorkletNode === "function" &&
    typeof WebAssembly === "object" &&
    typeof Worker === "function"
  );
}

const ifSupported =
  (lang: VoiceLang, start: StartEngine): StartEngine =>
  async (events, signal) => {
    if (!isLangSupported(lang)) throw new VoiceError("unsupported");
    return start(events, signal);
  };

export const useDictation = create<DictationState>()(() => IDLE_STATE);

const control = createDictationControl(useDictation.setState, {
  en: ifSupported(
    "en",
    englishEngine(() => new (recognizerClass()!)()), // checked by ifSupported
  ),
  my: ifSupported("my", burmeseEngine({ loadModel, transcribe, openMicrophone })),
});

/** One dictation runs at a time in the whole app: starting another one first finishes the old one. */
export const startDictation = control.start;
/** Writes the last phrase, then goes idle. */
export const stopDictation = control.stop;
/** Drops the last phrase. When idle, clears the error. */
export const cancelDictation = control.cancel;
/** Same field, other language. */
export const switchLang = control.switchLang;

window.addEventListener("pagehide", cancelDictation);
