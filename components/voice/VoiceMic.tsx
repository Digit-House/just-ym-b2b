import { useEffect } from "react";
import { Mic } from "lucide-react";
import { toast } from "sonner";
import { cancelDictation, startDictation, stopDictation, useDictation } from "@/lib/voice/dictation";
import type { VoiceLang } from "@/lib/voice/types";
import { cn } from "@/lib/utils";
import { startInField } from "./activeField";
import { LANG_NAME } from "./lang";
import type { FieldTarget } from "./targets";

export const startField = (target: FieldTarget | null, lang: VoiceLang) =>
  startInField(target, (t) => startDictation(t, lang));

const PLACE = {
  input: "right-1 top-1/2 -translate-y-1/2",
  area: "bottom-2 right-5",
  // Trash is top-2 right-2 h-8: 8px gap, and room for the level ring (up to 11px) before it.
  row: "right-14 top-2",
};

/** The microphone ring: only this component re-renders on every level change. */
const LevelRing = ({ id }: { id: string }) => {
  const level = useDictation((s) => (s.targetId === id ? Math.round(s.level * 10) / 10 : 0));
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-md bg-red-400/40 transition-transform duration-100 motion-reduce:hidden"
      style={{ transform: `scale(${1 + level * 0.7})` }}
    />
  );
};

export const VoiceMic = ({
  id,
  lang,
  makeTarget,
  placement,
}: {
  id: string;
  lang: VoiceLang;
  makeTarget: () => FieldTarget | null;
  /** Inputs: right side, centred. Textareas and editors: bottom right, clear of the resize grip. List rows: top right, left of the trash button. */
  placement: "input" | "area" | "row";
}) => {
  const active = useDictation((s) => s.targetId === id && s.phase !== "idle");

  // The field goes away while it listens: nothing may be written into another field.
  useEffect(() => {
    const page = location.pathname + location.search;
    return () => {
      const s = useDictation.getState();
      if (s.targetId !== id && s.error?.targetId !== id) return;
      const heard = s.targetId === id && (s.phase === "listening" || s.phase === "finishing");
      cancelDictation();
      // Not when the whole page went away: that is not a surprise.
      if (heard && location.pathname + location.search === page) toast("Voice typing stopped. Your last words were not added.");
    };
  }, [id]);

  const title =
    lang === "en" ? "Voice typing, English. Chrome sends the audio to Google" : "Voice typing, Burmese";
  return (
    <button
      type="button"
      // The field keeps its focus and caret.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => (active ? void stopDictation() : void startField(makeTarget(), lang))}
      aria-label={`Voice typing, ${LANG_NAME[lang]}`}
      aria-pressed={active}
      title={active ? "Stop voice typing (Esc)" : title}
      className={cn(
        "absolute z-10 flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:hidden",
        PLACE[placement],
        active && "bg-red-500 text-white hover:bg-red-600 hover:text-white motion-reduce:ring-2 motion-reduce:ring-red-300",
      )}
    >
      {active && <LevelRing id={id} />}
      <Mic className="relative h-4 w-4" aria-hidden />
    </button>
  );
};
