import { VoiceError } from "./errors.ts";
import type { Engine, StartEngine } from "./session.ts";
import type { VoiceErrorCode } from "./types.ts";

/** Chrome ends a session after some seconds of silence; more ends than this with no words means it is failing. */
const MAX_RESTARTS_WITHOUT_WORDS = 5;
const STOP_TIMEOUT_MS = 3_000;

/** The part of the Web Speech API used here; TypeScript's DOM types do not have it. */
export interface SpeechRecognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex: number; results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

/** Errors a restart cannot fix. Others, such as "no-speech", only end the browser's session. */
const FATAL_ERRORS: Record<string, VoiceErrorCode> = {
  "not-allowed": "mic-denied",
  "service-not-allowed": "unsupported",
  "language-not-supported": "unsupported",
  "audio-capture": "mic-missing",
  network: "network",
};

export const englishEngine =
  (createRecognizer: () => SpeechRecognizer): StartEngine =>
  (events, signal) =>
    new Promise<Engine>((resolve, reject) => {
      let recognizer: SpeechRecognizer | undefined;
      let listening = false;
      let ended = false;
      let restarts = 0;
      let onStopped: (() => void) | null = null;

      const fail = (code: VoiceErrorCode) => {
        ended = true;
        if (listening) events.lost(code);
        else reject(new VoiceError(code));
      };

      const engine: Engine = {
        stop: () =>
          new Promise((done) => {
            if (ended || signal.aborted) return done();
            // Some browsers never send "end" after stop().
            const timer = setTimeout(done, STOP_TIMEOUT_MS);
            onStopped = () => {
              clearTimeout(timer);
              done();
            };
            recognizer?.stop();
          }),
      };

      const open = () => {
        let fatal: VoiceErrorCode | undefined;
        recognizer = createRecognizer();
        recognizer.lang = "en-US";
        recognizer.continuous = true;
        recognizer.interimResults = true;
        recognizer.onstart = () => {
          listening = true;
          resolve(engine);
        };
        recognizer.onresult = ({ resultIndex, results }) => {
          restarts = 0;
          let interim = "";
          for (let i = resultIndex; i < results.length; i++) {
            const { transcript } = results[i][0];
            if (results[i].isFinal) events.phrase(transcript);
            else interim += transcript;
          }
          events.interim(interim.trim());
          // The browser only reports words, never plain noise, so no time without text builds up.
          events.speech(0);
        };
        recognizer.onerror = ({ error }) => {
          fatal = FATAL_ERRORS[error];
        };
        recognizer.onend = () => {
          events.interim("");
          if (signal.aborted || onStopped) {
            ended = true;
            onStopped?.();
          } else if (fatal || restarts++ >= MAX_RESTARTS_WITHOUT_WORDS) {
            fail(fatal ?? "recognition");
          } else {
            tryOpen();
          }
        };
        recognizer.start();
      };

      const tryOpen = () => {
        try {
          open();
        } catch {
          fail("recognition");
        }
      };

      signal.addEventListener("abort", () => {
        recognizer?.abort();
        onStopped?.();
        reject(signal.reason);
      });
      tryOpen();
    });
