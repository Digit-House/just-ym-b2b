import { useEffect, useState } from "react";
import { cancelDictation, stopDictation, switchLang, useDictation } from "@/lib/voice/dictation";
import type { VoiceLang } from "@/lib/voice/types";
import { cn } from "@/lib/utils";
import { startField } from "./VoiceMic";
import { langOfLastRun } from "./activeField";
import type { FieldTarget } from "./targets";

/** Size of the Burmese model file, for the download text. */
const MODEL_MB = 22;

const LANGS: [VoiceLang, string][] = [
  ["en", "English"],
  ["my", "မြန်မာ"],
];

const Elapsed = ({ since }: { since: number | null }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const s = since ? Math.max(0, Math.floor((now - since) / 1000)) : 0;
  return <span className="tabular-nums text-gray-500">{`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}</span>;
};

const Interim = () => {
  const text = useDictation((s) => s.interim);
  return text ? <span className="min-w-0 basis-full break-words text-gray-400">{text}</span> : null;
};

const LangSwitch = ({ current }: { current: VoiceLang | null }) => (
  <div role="group" aria-label="Voice typing language" className="inline-flex overflow-hidden rounded-md border border-gray-300">
    {LANGS.map(([lang, label]) => (
      <button
        key={lang}
        type="button"
        aria-pressed={current === lang}
        onClick={() => void switchLang(lang)}
        className={cn(
          "px-2 py-0.5 text-xs font-medium leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500",
          current === lang ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-100",
        )}
      >
        {label}
      </button>
    ))}
  </div>
);

const LoadingBar = ({ progress }: { progress: number | null }) => (
  <div className="h-1 w-full overflow-hidden rounded-full bg-gray-200" aria-hidden>
    <div
      className={cn("h-full rounded-full bg-indigo-500", progress === null && "w-1/3 animate-pulse")}
      style={progress === null ? undefined : { width: `${Math.round(progress * 100)}%` }}
    />
  </div>
);

const phaseText = (phase: string, lang: VoiceLang | null, progress: number | null) => {
  if (phase === "finishing") return "Writing the last words";
  if (phase === "listening") return "Listening";
  if (lang !== "my") return "Starting the microphone";
  if (progress === null) return "Getting the Burmese voice model ready";
  return `Getting the Burmese voice model ready. ${Math.round(progress * 100)}% of ${MODEL_MB} MB, first time only`;
};

/** The row under the field that listens (or failed). Renders nothing, and takes no space, for any other field. */
export const VoiceStatus = ({
  id,
  fieldLang,
  makeTarget,
}: {
  id: string;
  /** The field's own language: what "Try again" starts with when none was run yet. */
  fieldLang: VoiceLang;
  makeTarget: () => FieldTarget | null;
}) => {
  const phase = useDictation((s) => (s.targetId === id ? s.phase : "idle"));
  const lang = useDictation((s) => (s.targetId === id ? s.lang : null));
  const progress = useDictation((s) => (s.targetId === id ? s.progress : null));
  const startedAt = useDictation((s) => (s.targetId === id ? s.startedAt : null));
  const error = useDictation((s) => (s.error?.targetId === id ? s.error : null));

  const announce = error ? error.message : phase === "idle" ? "" : phaseText(phase, lang, progress);
  return (
    <>
      {/* Absolute (sr-only), so it adds no gap while idle. */}
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
      {error && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <span className="min-w-0 flex-1 basis-48">{error.message}</span>
          <button
            type="button"
            onClick={() => void startField(makeTarget(), langOfLastRun(id, fieldLang))}
            className="rounded px-1 font-semibold underline disabled:hidden"
          >
            Try again
          </button>
          <button type="button" onClick={cancelDictation} className="rounded px-1 underline disabled:hidden">
            Dismiss
          </button>
        </div>
      )}
      {phase !== "idle" && (
        <div className="flex flex-col gap-1.5 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-700">
          {phase === "loading" ? (
            <>
              <span>{announce}</span>
              {lang === "my" && <LoadingBar progress={progress} />}
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-red-500 motion-safe:animate-pulse" aria-hidden />
                {announce}
              </span>
              <Elapsed since={startedAt} />
              <LangSwitch current={lang} />
              <button
                type="button"
                onClick={() => void stopDictation()}
                className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 py-0.5 font-medium leading-6 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Stop <kbd className="rounded bg-gray-100 px-1 text-[10px] text-gray-500">Esc</kbd>
              </button>
              {lang === "en" && <Interim />}
            </div>
          )}
        </div>
      )}
    </>
  );
};
