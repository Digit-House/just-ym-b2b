import { stopDictation, useDictation } from "@/lib/voice/dictation";
import type { VoiceLang } from "@/lib/voice/types";
import type { FieldTarget } from "./targets";

const TEXT_FIELD =
  'textarea, select, input:not([type="button"],[type="checkbox"],[type="radio"],[type="submit"],[type="reset"],[type="range"],[type="file"],[type="color"],[type="image"])';

let owner: FieldTarget | null = null;
let lastRun: { id: string; lang: VoiceLang } | null = null;

/** The language the field was last dictated in (it may have been switched), for "Try again". */
export const langOfLastRun = (id: string, fallback: VoiceLang) => (lastRun?.id === id ? lastRun.lang : fallback);

/** Starts dictation in this field: it takes the focus first, so the caret is where the words go. */
export async function startInField(target: FieldTarget | null, start: (t: FieldTarget) => Promise<void>) {
  if (!target) return;
  owner = target;
  target.prepare();
  await start(target);
}

/** True while this field, or any field inside the container, is the one dictated into. */
export const isDictatingIn = (container: Element | null) =>
  !!container && !!owner && useDictation.getState().phase !== "idle" && container.contains(owner.element);

const isTextField = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || el.matches(TEXT_FIELD));

// Esc and a move of the focus to another text field end the dictation; the last phrase is still written.
const onKeyDown = (e: KeyboardEvent) => {
  if (e.key !== "Escape") return;
  // Capture on window: runs before a dialog's own Esc handler, which must stay open.
  e.stopPropagation();
  e.preventDefault();
  void stopDictation();
};
// A tab that hides the field (display:none) leaves it mounted: the words would go into a field nobody sees.
const onClick = () =>
  setTimeout(() => {
    if (owner && useDictation.getState().phase !== "idle" && owner.element.getClientRects().length === 0) void stopDictation();
  }, 0);
const onFocusIn = (e: FocusEvent) => {
  if (owner?.element.contains(e.target as Node) || !isTextField(e.target)) return;
  void stopDictation();
};

useDictation.subscribe((state, prev) => {
  if (state.targetId && state.lang) lastRun = { id: state.targetId, lang: state.lang };
  const was = prev.phase !== "idle";
  const is = state.phase !== "idle";
  if (is === was) return;
  const act = is ? "addEventListener" : "removeEventListener";
  window[act]("keydown", onKeyDown, true);
  document[act]("focusin", onFocusIn, true);
  document[act]("click", onClick, true);
});
