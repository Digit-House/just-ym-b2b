import { flushSync } from "react-dom";
import type { IJodit } from "jodit/esm/types/jodit";
import type { VoiceTarget } from "@/lib/voice/types";

/** A voice target plus what the UI needs around it. */
export interface FieldTarget extends VoiceTarget {
  /** The field's box: focus moving inside it does not stop dictation. */
  element: Element;
  /** Focus the field with the caret at the end, unless it is focused already. */
  prepare(): void;
}

type TextField = HTMLInputElement | HTMLTextAreaElement;

/** Input or textarea. Inserts like typing when focused (Undo works), else without taking the focus. */
export function fieldTarget(id: string, el: TextField): FieldTarget {
  return {
    id,
    element: el,
    before: () => el.value.slice(0, el.selectionStart ?? el.value.length),
    // flushSync: the page has re-rendered with the new text when this returns, so a Save that follows sends it.
    insert: (text) =>
      flushSync(() => {
        if (document.activeElement === el && document.execCommand("insertText", false, text)) return;
        el.setRangeText(text, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, "end");
        // React's onChange listens to this event: without it the form is not dirty.
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }),
    isAlive: () => el.isConnected && !el.matches(":disabled") && !el.readOnly,
    prepare() {
      if (document.activeElement === el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    },
  };
}

/** Remembers the last caret inside the editor, so a phrase lands there after the focus left. */
export function trackRange(ed: IJodit, onRange: (range: Range) => void): () => void {
  // Taken now: when the cleanup runs, a destroyed editor has no document any more.
  const doc = ed.ownerDocument;
  const onSelection = () => {
    const sel = doc.getSelection();
    const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
    if (range && ed.editor.contains(range.commonAncestorContainer)) onRange(range.cloneRange());
  };
  doc.addEventListener("selectionchange", onSelection);
  return () => doc.removeEventListener("selectionchange", onSelection);
}

/**
 * Jodit editor. The phrase goes in as a plain text node (never HTML) at the remembered caret, then
 * `commit` gets the new value at once, because the editor itself only reports a change on blur.
 */
export function joditTarget(
  id: string,
  ed: IJodit,
  saved: { current: Range | null },
  commit: (html: string) => void,
): FieldTarget {
  const root = ed.editor;
  const caret = (): Range => {
    const range = saved.current && root.contains(saved.current.commonAncestorContainer) ? saved.current : null;
    if (range) return range;
    const end = ed.ownerDocument.createRange();
    end.selectNodeContents(root);
    end.collapse(false);
    return end;
  };
  return {
    id,
    element: ed.container,
    before() {
      const head = caret().cloneRange();
      head.collapse(true);
      head.setStartBefore(root.firstChild ?? root);
      return head.toString();
    },
    insert(text) {
      const range = caret();
      range.deleteContents();
      const node = ed.ownerDocument.createTextNode(text);
      // Text straight in the editor root would not round-trip as HTML: wrap it like typing does.
      if (range.startContainer === root) {
        const p = ed.ownerDocument.createElement("p");
        p.append(node);
        range.insertNode(p);
      } else range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      saved.current = range;
      if (root.contains(ed.ownerDocument.activeElement)) {
        const sel = ed.ownerDocument.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      ed.synchronizeValues();
      ed.e.fire("change", ed.value);
      flushSync(() => commit(ed.value));
    },
    isAlive: () => ed.isReady && !ed.isInDestruct && root.isConnected && !ed.o.readonly,
    prepare() {
      if (root.contains(ed.ownerDocument.activeElement)) return;
      ed.s.focus();
      ed.s.setCursorIn(root, false);
      saved.current = ed.s.range.cloneRange();
    },
  };
}
