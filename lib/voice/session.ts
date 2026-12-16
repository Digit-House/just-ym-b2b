import { VOICE_ERROR_MESSAGES, VoiceError, voiceErrorCode } from "./errors.ts";
import { joinPhrase } from "./joinPhrase.ts";
import type { DictationState, VoiceErrorCode, VoiceLang, VoiceTarget } from "./types.ts";

const AUTO_STOP_MS = 20_000;
/** Real speech gives text at least every 20 s, when a phrase is cut. More than this without any is noise. */
const MAX_SECONDS_WITHOUT_TEXT = 60;

export interface EngineEvents {
  progress(fraction: number): void;
  phrase(text: string): void;
  interim(text: string): void;
  level(value: number): void;
  /** Somebody seems to speak, for this many seconds since the last call: restarts the auto-stop clock. */
  speech(seconds: number): void;
  /** Listening broke off. What was already heard is still written. */
  lost(code: VoiceErrorCode): void;
}

export interface Engine {
  /** Stops listening. Resolves after the last phrase event; rejects when that phrase could not be recognised. */
  stop(): Promise<void>;
}

/** Resolves when the engine is listening. Aborting the signal releases everything at once, at any time. */
export type StartEngine = (events: EngineEvents, signal: AbortSignal) => Promise<Engine>;

/** The object itself is the session token: a callback of a session that is not current any more does nothing. */
interface Session {
  target: VoiceTarget;
  lang: VoiceLang;
  abort: AbortController;
  engine: Engine | null;
  autoStop: ReturnType<typeof setTimeout> | undefined;
  secondsWithoutText: number;
  finishing: Promise<void> | null;
}

export const IDLE_STATE: DictationState = {
  phase: "idle",
  lang: null,
  targetId: null,
  progress: null,
  interim: "",
  level: 0,
  startedAt: null,
  error: null,
};

const aborted = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));

export function createDictationControl(
  set: (patch: Partial<DictationState>) => void,
  engines: Record<VoiceLang, StartEngine>,
) {
  let current: Session | null = null;
  let request = 0;

  const end = (session: Session, code?: VoiceErrorCode) => {
    if (session !== current) return;
    current = null;
    clearTimeout(session.autoStop);
    session.abort.abort();
    const error = code ? { code, message: VOICE_ERROR_MESSAGES[code], targetId: session.target.id } : null;
    set({ ...IDLE_STATE, error });
  };

  const stopAndFlush = async (session: Session, code?: VoiceErrorCode) => {
    clearTimeout(session.autoStop);
    let problem = code;
    if (session.engine) {
      set({ phase: "finishing", level: 0 });
      try {
        await session.engine.stop();
      } catch (error) {
        problem ??= voiceErrorCode(error);
      }
    }
    end(session, problem);
  };

  const finish = (session: Session, code?: VoiceErrorCode) => (session.finishing ??= stopAndFlush(session, code));

  const restartAutoStop = (session: Session) => {
    clearTimeout(session.autoStop);
    session.autoStop = setTimeout(() => void finish(session), AUTO_STOP_MS);
  };

  const hearSpeech = (session: Session, seconds: number) => {
    session.secondsWithoutText += seconds;
    if (session.secondsWithoutText >= MAX_SECONDS_WITHOUT_TEXT) void finish(session);
    else restartAutoStop(session);
  };

  const write = (session: Session, text: string) => {
    const phrase = text.trim();
    if (!phrase) return;
    session.secondsWithoutText = 0;
    if (!session.target.isAlive()) return end(session, "target-gone");
    session.target.insert(joinPhrase(session.target.before(), phrase));
  };

  const eventsFor = (session: Session): EngineEvents => {
    const isCurrent = () => session === current;
    const isListening = () => isCurrent() && session.engine !== null && !session.finishing;
    return {
      progress: (progress) => isCurrent() && set({ progress }),
      phrase: (text) => isCurrent() && write(session, text),
      interim: (interim) => isCurrent() && set({ interim }),
      level: (level) => isListening() && set({ level }),
      speech: (seconds) => isListening() && hearSpeech(session, seconds),
      lost: (code) => isCurrent() && void finish(session, code),
    };
  };

  const start = async (target: VoiceTarget, lang: VoiceLang): Promise<void> => {
    const id = ++request;
    if (current) await finish(current);
    // A newer start, stop or cancel came while the old session was writing its last phrase.
    if (id !== request) return;

    const session: Session = {
      target,
      lang,
      abort: new AbortController(),
      engine: null,
      autoStop: undefined,
      secondsWithoutText: 0,
      finishing: null,
    };
    current = session;
    set({ ...IDLE_STATE, phase: "loading", lang, targetId: target.id });
    try {
      const { signal } = session.abort;
      // The race ends the wait on abort: a permission prompt nobody answers would hold it for ever.
      const engine = await Promise.race([aborted(signal), engines[lang](eventsFor(session), signal)]);
      if (session !== current) return;
      session.engine = engine;
      set({ phase: "listening", progress: null, startedAt: Date.now() });
      restartAutoStop(session);
    } catch (error) {
      if (session === current && !(error instanceof VoiceError)) console.warn("Voice typing could not start", error);
      end(session, voiceErrorCode(error));
    }
  };

  const stop = async (): Promise<void> => {
    request++;
    if (current) await finish(current);
  };

  /** Drops what is not written yet. When idle, it clears the last error. */
  const cancel = (): void => {
    request++;
    if (current) end(current);
    else set({ error: null });
  };

  const switchLang = async (lang: VoiceLang): Promise<void> => {
    if (current && current.lang !== lang) await start(current.target, lang);
  };

  return { start, stop, cancel, switchLang };
}
