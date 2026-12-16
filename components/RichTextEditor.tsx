import React, { useCallback, useEffect, useId, useMemo, useRef } from "react";
import JoditEditor from "jodit-react";
import type { IJodit } from "jodit/esm/types/jodit";
import type { VoiceLang } from "@/lib/voice/types";
import { VoiceMic } from "@/components/voice/VoiceMic";
import { VoiceStatus } from "@/components/voice/VoiceStatus";
import { joditTarget, trackRange } from "@/components/voice/targets";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  maxHeight?: number;
  /** Grow with the content instead of using a fixed height of `maxHeight`. */
  autoHeight?: boolean;
  className?: string;
  /** Not editable, no toolbar. */
  readOnly?: boolean;
  /** Adds a microphone that dictates into the editor in that language. */
  voiceLang?: VoiceLang;
}

const RichTextEditor: React.FC<RichTextEditorProps> = React.memo(
  ({
    value,
    onChange,
    placeholder = "Enter content...",
    minHeight = 200,
    maxHeight = 300,
    autoHeight = false,
    className = "",
    readOnly = false,
    voiceLang,
  }) => {
    const voiceId = useId();
    const editor = useRef<IJodit | null>(null);
    const caret = useRef<Range | null>(null);
    const latestOnChange = useRef(onChange);
    latestOnChange.current = onChange;
    const setEditor = useCallback((ed: IJodit) => {
      editor.current = ed;
    }, []);
    const makeTarget = useCallback(
      () => (editor.current ? joditTarget(voiceId, editor.current, caret, (html) => latestOnChange.current(html)) : null),
      [voiceId],
    );
    const config = useMemo(
      () => ({
        readonly: readOnly,
        toolbar: !readOnly,
        placeholder,
        toolbarAdaptive: false,
        height: autoHeight ? "auto" : maxHeight,
        minHeight,
        showCharsCounter: false,
        showWordsCounter: false,
        showXPathInStatusbar: false,
        askBeforePasteHTML: false,
        askBeforePasteFromWord: false,
        buttons: [
          "source",
          "|",
          "bold",
          "italic",
          "underline",
          "|",
          "font",
          "fontsize",
          "brush",
          "paragraph",
          "|",
          "undo",
          "redo",
          "|",
          "fullsize",
          "selectall",
        ],
        textDirection: "ltr",
        iframe: false,
        useSplitMode: false,
      }),
      [placeholder, minHeight, maxHeight, autoHeight, readOnly]
    );

    // Child effects run first, so the editor of this render is set by now.
    useEffect(
      () => (voiceLang && editor.current ? trackRange(editor.current, (r) => (caret.current = r)) : undefined),
      [voiceLang, config],
    );

    return (
      <>
      <div className={`${voiceLang ? "relative " : ""}border border-gray-300 rounded-md overflow-hidden ${className}`}>
        <JoditEditor
          value={value}
          config={config}
          editorRef={voiceLang ? setEditor : undefined}
          onBlur={(newValue) => {
            if (newValue !== value) {
              onChange(newValue);
            }
          }}
        />
        {voiceLang && !readOnly && <VoiceMic id={voiceId} lang={voiceLang} makeTarget={makeTarget} placement="area" />}
      </div>
      {voiceLang && <VoiceStatus id={voiceId} fieldLang={voiceLang} makeTarget={makeTarget} />}
      </>
    );
  }
);

export default RichTextEditor;
