export type VoiceLang = "en" | "my";

export type VoicePhase = "idle" | "loading" | "listening" | "finishing";

export interface VoiceTarget {
  id: string;
  /** Text just before the caret. */
  before(): string;
  insert(text: string): void;
  /** False when the field was removed or locked. */
  isAlive(): boolean;
}

export type VoiceErrorCode =
  | "mic-denied"
  | "mic-missing"
  | "unsupported"
  | "model-load"
  | "network"
  | "recognition"
  | "target-gone";

export interface DictationState {
  phase: VoicePhase;
  lang: VoiceLang | null;
  targetId: string | null;
  /** Download of the Burmese model, 0..1. Null when nothing is downloading. */
  progress: number | null;
  /** English only: words heard but not final yet. */
  interim: string;
  /** Microphone meter, 0..1. Stays 0 for English: the browser service gives no level. */
  level: number;
  startedAt: number | null;
  error: { code: VoiceErrorCode; message: string; targetId: string } | null;
}
